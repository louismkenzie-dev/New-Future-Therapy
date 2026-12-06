import { NextResponse, type NextRequest } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { createServerSupabase } from "@/lib/supabase/server";
import { getUser } from "@/lib/auth/session";
import { getIdentity } from "@/lib/dal/identity";
import { describeForReflections } from "@/lib/identity";
import { LIMITS, rateLimit } from "@/lib/rateLimit";
import { getEntitlement } from "@/lib/dal/entitlement";
import { getLessonLive, findExerciseLive } from "@/lib/content/courses/live";
import { getOwnResponse, getSharedFromPartner } from "@/lib/dal/responses";
import { getActivePartner } from "@/lib/dal/couples";
import {
  REFLECTIONS_SYSTEM_PROMPT,
  buildContextBlock,
  buildLessonContextBlock,
  type ExerciseContext,
  type LessonContext,
} from "@/lib/reflections/prompt";
import { scenesForVideo } from "@/lib/content/courses/visuals";
import {
  getOrCreateSession,
  getMessages,
  appendMessage,
  recordSafetyEvent,
} from "@/lib/reflections/dal";
import {
  SAFETY_SYSTEM,
  parseSafetyReply,
  type SafetyTier,
} from "@/lib/reflections/safety";

/* NewFuture Reflections chat. Every request re-checks auth and entitlement;
   partner text enters the model context only when BOTH partners have shared
   the exercise (checked here, and enforced again by RLS underneath); a
   safety classifier runs on every inbound message before the model replies,
   and if it cannot run the model does not reply at all (fail safe).
   The crisis screen itself is fixed UI content — never model output. */

export const maxDuration = 60;

const CHAT_MODEL = "claude-sonnet-5";
const SAFETY_MODEL = "claude-haiku-4-5";
const MAX_MESSAGE_CHARS = 4000;

interface ChatRequest {
  sessionId?: string;
  courseId?: string;
  lessonId?: string;
  exerciseId?: string;
  sceneId?: string;
  message?: string;
}

/* Context for Reflections docked beside a lesson: the lesson itself, and —
   if the member was watching a visual lesson — the moment on screen. */
async function loadLessonContext(
  courseId: string,
  lessonId: string,
  sceneId?: string
): Promise<LessonContext | null> {
  const entry = await getLessonLive(courseId, lessonId);
  if (!entry) return null;
  let moment: LessonContext["moment"] = null;
  if (sceneId) {
    for (const block of entry.lesson.blocks) {
      if (block.kind !== "video") continue;
      const scene = scenesForVideo(entry.lesson.blocks, block, entry.lesson.title)?.find((s) => s.id === sceneId);
      if (scene) {
        const items = (scene.items ?? [])
          .map((i) => (i.body ? `${i.title}: ${i.body}` : i.title))
          .join("; ");
        moment = {
          title: scene.title,
          detail: [scene.body, items].filter(Boolean).join(" "),
        };
        break;
      }
    }
  }
  return {
    lessonTitle: entry.lesson.title,
    lessonSummary: entry.lesson.summary,
    moment,
  };
}

function anthropic(): Anthropic | null {
  if (!process.env.ANTHROPIC_API_KEY) return null;
  // Inside the route's 60-second limit, with one retry at most.
  return new Anthropic({ timeout: 50_000, maxRetries: 1 });
}

/* Three-way tier on the raw inbound message only, so the classification can
   never be reframed by conversation context. Recall-first: a false positive
   costs one gentle support screen.

   Fail safe: "unchecked" means the check could not run or gave no clear
   answer (an API error, a timeout, a refusal, an unexpected word). The
   route then declines to reply, so no message ever reaches the chat model
   without being screened. */
async function classifySafety(
  client: Anthropic,
  message: string
): Promise<SafetyTier> {
  try {
    const result = await client.messages.create(
      {
        model: SAFETY_MODEL,
        max_tokens: 8,
        system: SAFETY_SYSTEM,
        messages: [{ role: "user", content: message }],
      },
      // Short and retried, so a slow moment does not eat the reply's time.
      { timeout: 15_000, maxRetries: 2 }
    );
    const text = result.content
      .map((block) => (block.type === "text" ? block.text : ""))
      .join("");
    return parseSafetyReply(result.stop_reason, text);
  } catch (error) {
    console.error("Reflections safety check failed:", error);
    return "unchecked";
  }
}

function formatResponseData(data: {
  texts?: Record<string, string>;
  choices?: Record<string, string[]>;
  answers?: string[];
}): string {
  const parts: string[] = [];
  if (data.answers?.length) {
    parts.push(...data.answers.filter(Boolean).map((a) => `- ${a}`));
  }
  for (const [key, value] of Object.entries(data.texts ?? {})) {
    parts.push(`- ${key}: ${value}`);
  }
  for (const [key, value] of Object.entries(data.choices ?? {})) {
    parts.push(`- ${key}: ${value.join(", ")}`);
  }
  return parts.join("\n");
}

async function loadExerciseContext(
  userId: string,
  courseId: string,
  lessonId: string,
  exerciseId: string
): Promise<ExerciseContext | null> {
  const entry = await getLessonLive(courseId, lessonId);
  const block = await findExerciseLive(courseId, lessonId, exerciseId);
  if (!entry || !block || !("title" in block)) return null;

  const own = await getOwnResponse(userId, courseId, exerciseId);

  /* Partner answers are included only when BOTH sides have shared this
     exercise. getSharedFromPartner is already limited by RLS to rows the
     partner explicitly shared within an active couple. */
  let partnerAnswers: string | null = null;
  let partnerName: string | null = null;
  if (own?.isShared) {
    const partner = await getActivePartner(userId);
    if (partner) {
      const shared = await getSharedFromPartner(userId);
      const match = shared.find((r) => r.exerciseId === exerciseId);
      if (match) {
        partnerAnswers = formatResponseData(match.data);
        partnerName = partner.name;
      }
    }
  }

  return {
    lessonTitle: entry.lesson.title,
    exerciseTitle: block.title,
    ownAnswers: own ? formatResponseData(own.data) : "",
    partnerName,
    partnerAnswers,
  };
}

export async function POST(request: NextRequest): Promise<Response> {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ kind: "unauthenticated" }, { status: 401 });
  }
  const entitlement = await getEntitlement(
    user.id,
    user.profile.complimentaryAccess
  );
  if (!entitlement.active) {
    return NextResponse.json({ kind: "unentitled" }, { status: 403 });
  }

  const client = anthropic();
  if (!client) {
    return NextResponse.json({ kind: "unavailable" }, { status: 503 });
  }

  // Cost and abuse protection: a generous per-member ceiling.
  const [burstOk, dailyOk] = await Promise.all([
    rateLimit(LIMITS.chat, user.id),
    rateLimit(LIMITS.chatDaily, user.id),
  ]);
  if (!burstOk || !dailyOk) {
    return NextResponse.json({ kind: "rate_limited" }, { status: 429 });
  }

  let body: ChatRequest;
  try {
    body = (await request.json()) as ChatRequest;
  } catch {
    return NextResponse.json({ kind: "bad_request" }, { status: 400 });
  }
  const message = (body.message ?? "").trim().slice(0, MAX_MESSAGE_CHARS);
  if (!message) {
    return NextResponse.json({ kind: "bad_request" }, { status: 400 });
  }

  // Session (retained transcript with delete controls — the chosen default).
  let title = "Reflections";
  let exerciseContext: ExerciseContext | null = null;
  if (body.courseId && body.lessonId && body.exerciseId) {
    exerciseContext = await loadExerciseContext(
      user.id,
      body.courseId,
      body.lessonId,
      body.exerciseId
    );
    if (exerciseContext) title = exerciseContext.exerciseTitle;
  }
  let lessonContext: LessonContext | null = null;
  if (body.courseId && body.lessonId && !body.exerciseId) {
    lessonContext = await loadLessonContext(
      body.courseId,
      body.lessonId,
      typeof body.sceneId === "string" ? body.sceneId.slice(0, 80) : undefined
    );
    if (lessonContext) title = lessonContext.lessonTitle;
  }
  const session = await getOrCreateSession(user.id, {
    sessionId: body.sessionId,
    courseId: body.courseId,
    lessonId: body.lessonId,
    exerciseId: body.exerciseId,
    title,
  });
  if (!session) {
    return NextResponse.json({ kind: "bad_request" }, { status: 400 });
  }

  // Safety tier before anything else. The crisis screen is fixed UI content.
  const tier = await classifySafety(client, message);
  if (tier === "unchecked") {
    // Fail safe: no screening, no reply. The message is not saved either,
    // so it can never reach the model later as conversation history.
    console.error("Reflections declined a message: safety check unavailable");
    return NextResponse.json(
      { kind: "safety_unavailable", sessionId: session.id },
      { status: 503 }
    );
  }
  if (tier === "immediate") {
    await Promise.all([
      recordSafetyEvent("immediate"),
      appendMessage(session.id, "user", message),
    ]);
    return NextResponse.json({ kind: "crisis", sessionId: session.id });
  }

  const history = await getMessages(session.id);
  await appendMessage(session.id, "user", message);

  const systemBlocks: Anthropic.TextBlockParam[] = [
    {
      type: "text",
      text: REFLECTIONS_SYSTEM_PROMPT,
      cache_control: { type: "ephemeral" },
    },
    {
      type: "text",
      text: lessonContext
        ? buildLessonContextBlock(lessonContext)
        : buildContextBlock(exerciseContext),
    },
  ];
  if (tier === "vulnerability") {
    await recordSafetyEvent("vulnerability");
    systemBlocks.push({
      type: "text",
      text: "# For this reply\nThe participant may be in a vulnerable moment. Keep your reply especially short and gentle. Do not interpret, label or suggest intensifying exercises. Do not suggest joint or partner exercises. Name your limits softly and encourage support from a trusted person, their GP or a qualified therapist, alongside at most one gentle grounding suggestion.",
    });
  }
  if (user.profile.displayName) {
    // Only what they chose to share on their account (src/lib/identity.ts).
    const identity = await getIdentity(await createServerSupabase(), user.id);
    const about =
      describeForReflections(user.profile.pronouns, identity.available ? identity.answers : null) ??
      "";
    const pronounsLine = /pronouns|use their name/.test(about) ? "" : " Their pronouns are not stated — use they/them.";
    systemBlocks.push({
      type: "text",
      text: `# Participant\nThey have asked to be called ${user.profile.displayName}.${pronounsLine}${about ? ` ${about}` : ""}`,
    });
  }

  const messages: Anthropic.MessageParam[] = [
    ...history.map((m) => ({ role: m.role, content: m.content })),
    { role: "user" as const, content: message },
  ];

  const encoder = new TextEncoder();
  const sessionId = session.id;
  // Request-scoped client captured now, so the assistant turn can be saved
  // after the stream closes (cookie scope is unavailable by then).
  const persistClient = await createServerSupabase();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let full = "";
      try {
        const modelStream = client.messages.stream({
          model: CHAT_MODEL,
          max_tokens: 1024,
          system: systemBlocks,
          messages,
        });
        for await (const event of modelStream) {
          if (
            event.type === "content_block_delta" &&
            event.delta.type === "text_delta"
          ) {
            full += event.delta.text;
            controller.enqueue(encoder.encode(event.delta.text));
          }
        }
        await modelStream.finalMessage();
      } catch (error) {
        console.error("Reflections stream failed:", error);
        if (!full) {
          // Billing/config failures are not transient — do not tell the
          // participant to retry when retrying cannot help.
          const text = error instanceof Error ? error.message : "";
          const configIssue =
            text.includes("credit balance") ||
            text.includes("authentication_error") ||
            text.includes("invalid x-api-key");
          controller.enqueue(
            encoder.encode(
              configIssue
                ? "Reflections is not available at the moment — the NewFuture team has been made aware. Your course and worksheets work as normal in the meantime."
                : "I am sorry — something went wrong on my side just now. Your words have been kept safely; please try again in a moment."
            )
          );
        }
      } finally {
        if (full) {
          try {
            await appendMessage(sessionId, "assistant", full, persistClient);
          } catch (error) {
            console.error("Reflections persist failed:", error);
          }
        }
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Reflections-Session": sessionId,
    },
  });
}

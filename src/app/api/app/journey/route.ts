import { runAsMember } from "@/lib/supabase/server";
import { getAppAccess, getAppMember, json, UNAUTHORISED } from "@/lib/app/auth";
import { isJourneyTopic, JOURNEY_MAX_CHARS, journeyTopicLabel, type JourneyCopy } from "@/lib/content/journey";
import { getJourneyCopy } from "@/lib/journey/copy";
import {
  appendToEntry,
  cleanEntryText,
  cleanPrompt,
  createEntry,
  deleteEntry,
  listEntries,
  listLessonJournals,
  updateEntry,
  type JourneyEntry,
} from "@/lib/journey/dal";
import type { AppJourney, AppJourneyEntry, AppJourneyRequest, AppJourneyResult } from "@/lib/app/types";

export const dynamic = "force-dynamic";

/* Our Journey for the app: the member's own journal entries, and their
   lesson journal answers. Runs as the member, so row level security limits
   it to their own rows. Reflections on an entry happens on the iPhone and
   never comes here; only words the member chooses to add are saved.

   Saving answers with plain Response.json: entries are the member's own
   writing and never pass through the app's sentence-case title rewriting. */

function reply(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

const toApp = (e: JourneyEntry, copy: JourneyCopy): AppJourneyEntry => ({
  id: e.id,
  topic: e.topic,
  topicLabel: journeyTopicLabel(copy, e.topic),
  prompt: e.prompt,
  text: e.text,
  createdAt: e.createdAt,
});

async function access(request: Request) {
  const member = await getAppMember(request);
  if (!member) return { member: null, response: UNAUTHORISED() };
  const { entitlement, needsAgreement } = await getAppAccess(member);
  if (!entitlement.active || needsAgreement) return { member: null, response: reply({ error: "no-access" }, 403) };
  return { member, response: null };
}

export async function GET(request: Request) {
  const { member, response } = await access(request);
  if (!member) return response;
  return runAsMember(member.supabase, async () => {
    const [journey, lessonJournals, copy] = await Promise.all([
      listEntries(member.id),
      listLessonJournals(member.id),
      getJourneyCopy(),
    ]);
    const body: AppJourney = {
      ready: journey.ok,
      topics: copy.topics,
      entries: journey.entries.map((e) => toApp(e, copy)),
      lessonJournals,
      maxChars: JOURNEY_MAX_CHARS,
      copy: {
        eyebrow: copy.eyebrow,
        pageTitle: copy.pageTitle,
        lede: copy.lede,
        newEyebrow: copy.newEyebrow,
        saveButton: copy.saveButton,
        entriesHeading: copy.entriesHeading,
        lessonsHeading: copy.lessonsHeading,
      },
    };
    // json() sentence-cases lesson titles only; entry text has no title key.
    return json(body);
  });
}

export async function POST(request: Request) {
  const { member, response } = await access(request);
  if (!member) return response;
  let input: Partial<AppJourneyRequest> & Record<string, unknown>;
  try {
    input = await request.json();
  } catch {
    return reply({ error: "bad-request" }, 400);
  }

  return runAsMember(member.supabase, async () => {
    const id = typeof input.id === "string" ? input.id : "";
    const text = cleanEntryText(input.text);
    const copy = await getJourneyCopy();
    let result: AppJourneyResult;
    switch (input.action) {
      case "create": {
        if (!text) return reply({ error: "empty", message: "Write a little before saving." }, 400);
        const entry = await createEntry(member.id, {
          topic: isJourneyTopic(input.topic) ? input.topic : "free",
          prompt: cleanPrompt(input.prompt),
          text,
        });
        if (!entry) return reply({ error: "failed", message: "Something went wrong saving. Please try again." }, 500);
        result = { entry: toApp(entry, copy), message: copy.savedMessage };
        break;
      }
      case "update":
      case "append": {
        if (!id || !text) return reply({ error: "empty", message: "There is nothing to save yet." }, 400);
        const entry =
          input.action === "update" ? await updateEntry(member.id, id, text) : await appendToEntry(member.id, id, text);
        if (!entry) return reply({ error: "failed", message: "Something went wrong saving. Please try again." }, 500);
        result = { entry: toApp(entry, copy), message: input.action === "append" ? "Added to your entry." : "Saved." };
        break;
      }
      case "delete": {
        if (!id || !(await deleteEntry(member.id, id))) {
          return reply({ error: "failed", message: "Something went wrong. Please try again." }, 500);
        }
        result = { message: "Entry deleted." };
        break;
      }
      default:
        return reply({ error: "bad-request" }, 400);
    }
    return reply(result);
  });
}

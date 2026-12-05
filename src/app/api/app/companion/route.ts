import { courses, flattenLessons, moduleLabel } from "@/lib/content/courses";
import { findExerciseLive, loadCourse } from "@/lib/content/courses/live";
import {
  CALM,
  CARD_HOW_TO,
  CARD_INTRO,
  CARD_SOURCES,
  PLAN_SOURCE,
  PRIVATE_MODULE_NUMBERS,
} from "@/lib/content/app/companion";
import { canOpenModule } from "@/lib/dal/entitlement";
import { getOwnResponse } from "@/lib/dal/responses";
import { runAsMember } from "@/lib/supabase/server";
import { getAppAccess, getAppMember, json, UNAUTHORISED } from "@/lib/app/auth";
import type { AppCardDeck, AppCompanion } from "@/lib/app/types";

export const dynamic = "force-dynamic";

/* Conversation cards and the calm-down tool for the app, in Laura and
   Esther's words (src/lib/content/app/companion.ts). Cards come only from
   modules the member can open. The calm-down tool is for everyone with
   access, and carries the member's own Regulation and Reconnection Plan
   when they have saved one. */
export async function GET(request: Request) {
  const member = await getAppMember(request);
  if (!member) return UNAUTHORISED();
  const { entitlement, needsAgreement } = await getAppAccess(member);
  if (!entitlement.active || needsAgreement) return json({ error: "no-access" }, 403);

  const course = (await loadCourse(courses[0].id)) ?? courses[0];
  const flat = flattenLessons(course);
  const where = new Map(flat.map((f) => [f.lesson.id, f]));
  const source = (lessonId: string) => {
    const found = where.get(lessonId);
    return found ? `${moduleLabel(found.module)}, ${found.lesson.title}` : "";
  };

  const decks = new Map<string, AppCardDeck>();
  for (const entry of CARD_SOURCES) {
    const found = where.get(entry.lessonId);
    if (!found || !canOpenModule(entitlement, found.module)) continue;
    const deck = decks.get(found.module.id) ?? {
      moduleId: found.module.id,
      label: moduleLabel(found.module),
      title: found.module.title,
      private: PRIVATE_MODULE_NUMBERS.includes(found.module.number),
      cards: [],
    };
    entry.prompts.forEach((prompt, i) =>
      deck.cards.push({ id: `${entry.lessonId}#${i}`, prompt, source: source(entry.lessonId), lessonId: entry.lessonId })
    );
    decks.set(found.module.id, deck);
  }

  // The member's own plan, grouped by the worksheet's sections.
  let plan: AppCompanion["plan"] = null;
  const planLesson = where.get(PLAN_SOURCE.lessonId);
  if (planLesson && canOpenModule(entitlement, planLesson.module)) {
    const [block, saved] = await Promise.all([
      findExerciseLive(course.id, PLAN_SOURCE.lessonId, PLAN_SOURCE.exerciseId),
      runAsMember(member.supabase, () => getOwnResponse(member.id, course.id, PLAN_SOURCE.exerciseId)),
    ]);
    if (block?.kind === "worksheet" && saved) {
      const sections: NonNullable<AppCompanion["plan"]>["sections"] = [];
      for (const field of block.fields) {
        if (field.section || sections.length === 0) sections.push({ title: field.section ?? block.title, items: [] });
        const answer =
          saved.data.texts?.[field.id]?.trim() || (saved.data.choices?.[field.id] ?? []).join(", ");
        if (answer) sections[sections.length - 1].items.push({ label: field.label, answer });
      }
      const filled = sections.filter((s) => s.items.length);
      if (filled.length) plan = { lessonId: PLAN_SOURCE.lessonId, title: block.title, sections: filled };
    }
  }

  const body: AppCompanion = {
    cards: { intro: CARD_INTRO, howTo: CARD_HOW_TO, decks: [...decks.values()] },
    calm: {
      pause: { title: CALM.pause.title, body: CALM.pause.body, source: source(CALM.pause.lessonId) },
      ladder: { question: CALM.ladder.question, states: CALM.ladder.states, source: source(CALM.ladder.lessonId) },
      breathing: {
        title: CALM.breathing.title,
        steps: CALM.breathing.steps,
        inSeconds: CALM.breathing.inSeconds,
        outSeconds: CALM.breathing.outSeconds,
        breaths: CALM.breathing.breaths,
        gentler: CALM.breathing.gentler,
        source: source(CALM.breathing.lessonId),
      },
      notice: { title: CALM.notice.title, intro: CALM.notice.intro, items: CALM.notice.items, source: source(CALM.notice.lessonId) },
      returning: { title: CALM.returning.title, body: CALM.returning.body, source: source(CALM.returning.lessonId) },
      support: CALM.support,
    },
    plan,
  };
  return json(body);
}

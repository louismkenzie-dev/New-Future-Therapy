import "server-only";
import { supabaseAdmin } from "@/lib/supabase";
import { moduleLabel, type Course } from "@/lib/content/courses";
import type { Feedback } from "@/lib/testers";

/* The figures at the top of the team's Testers page. They use only what the
   forms and the programme already save: no tracking and no cookies. */

export interface ModuleSummary {
  id: string;
  name: string;
  responses: number;
  useful: number | null;
  clear: number | null;
  finished: number;
}

function average(values: (string | undefined)[]): number | null {
  const numbers = values.map(Number).filter((n) => n >= 1 && n <= 5);
  return numbers.length ? numbers.reduce((a, b) => a + b, 0) / numbers.length : null;
}

/* Lessons finished by people with complimentary access, leaving out the
   team's own accounts. */
async function testerProgress(courseId: string): Promise<{ testers: number; done: Map<string, Set<string>> }> {
  const admin = supabaseAdmin();
  const done = new Map<string, Set<string>>();
  const [profiles, team] = await Promise.all([
    admin.from("profiles").select("id").eq("complimentary_access", true).is("deactivated_at", null),
    admin.from("team_members").select("user_id"),
  ]);
  if (profiles.error || team.error) {
    console.error("Tester progress unavailable:", profiles.error ?? team.error);
    return { testers: 0, done };
  }
  const teamIds = new Set(team.data.map((t) => t.user_id as string));
  const ids = profiles.data.map((p) => p.id as string).filter((id) => !teamIds.has(id));
  if (ids.length === 0) return { testers: 0, done };

  // The database returns at most 1,000 rows at a time.
  for (let from = 0; ; from += 1000) {
    const { data, error } = await admin
      .from("lesson_progress")
      .select("user_id, lesson_id")
      .eq("course_id", courseId)
      .eq("status", "completed")
      .in("user_id", ids)
      .order("id")
      .range(from, from + 999);
    if (error) {
      console.error("Tester progress unavailable:", error);
      break;
    }
    for (const row of data) {
      const lessons = done.get(row.user_id) ?? new Set<string>();
      done.set(row.user_id, lessons.add(row.lesson_id));
    }
    if (data.length < 1000) break;
  }
  return { testers: ids.length, done };
}

export async function summariseModules(
  course: Course,
  feedback: Feedback[]
): Promise<{ testers: number; modules: ModuleSummary[] }> {
  const { testers, done } = await testerProgress(course.id);
  const modules = course.modules.map((m) => {
    const sent = feedback.filter((f) => f.form === "module" && f.moduleId === m.id);
    return {
      id: m.id,
      name: `${moduleLabel(m)}: ${m.title}`,
      responses: sent.length,
      useful: average(sent.map((f) => f.answers.useful)),
      clear: average(sent.map((f) => f.answers.clear)),
      finished: m.lessons.length
        ? [...done.values()].filter((lessons) => m.lessons.every((l) => lessons.has(l.id))).length
        : 0,
    };
  });
  return { testers, modules };
}

/** Site feedback counted by topic, most common first. */
export function countTopics(feedback: Feedback[]): { topic: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const f of feedback) {
    if (f.form === "general" && f.answers.topic) counts.set(f.answers.topic, (counts.get(f.answers.topic) ?? 0) + 1);
  }
  return [...counts].map(([topic, count]) => ({ topic, count })).sort((a, b) => b.count - a.count);
}

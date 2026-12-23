"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { isAdmin } from "@/lib/adminAuth";
import { getTeamMember } from "@/lib/teamAuth";
import { JOURNEY_ORIGINAL_COPY, mergeJourneyCopy, readJourneyCopy } from "@/lib/content/journey";
import { getJourneyCopyForEditing, saveJourneyCopy } from "@/lib/journey/copy";

/* Admin, Journal: change the wording of the members' journal, or put an
   earlier version back. Saving is live for members straight away. */

const ADMIN_PATH = "/admin/journey";

export interface JourneyCopyFormState {
  status: "idle" | "success" | "error";
  message?: string;
  /** The version now open in the editor, after a save. */
  version?: string;
}

async function guard(): Promise<string> {
  if (!(await isAdmin())) redirect("/admin/login");
  return (await getTeamMember())?.name || "the team";
}

function revalidateJourney(): void {
  revalidatePath(ADMIN_PATH);
  revalidatePath("/learn/journey");
}

export async function saveJourneyWording(
  prev: JourneyCopyFormState,
  formData: FormData
): Promise<JourneyCopyFormState> {
  const by = await guard();
  const fail = (message: string): JourneyCopyFormState => ({ status: "error", message, version: prev.version });

  let input: unknown;
  try {
    input = JSON.parse(formData.get("copy")?.toString() ?? "");
  } catch {
    return fail("Something went wrong. Please refresh the page and try again.");
  }
  const result = readJourneyCopy(input);
  if ("problem" in result) return fail(result.problem);

  let version: string | null;
  try {
    version = await saveJourneyCopy(result.copy, by, formData.get("version")?.toString() ?? "");
  } catch (error) {
    console.error("Our journey: could not save the wording", error);
    return fail("Your changes could not be saved. They are still on this page, so please try again.");
  }
  if (version === null) {
    return fail(
      "Someone else changed the journal wording while you had this page open. Copy anything you want to keep, then refresh the page to see their version."
    );
  }
  revalidateJourney();
  return { status: "success", message: "Saved. Members see the new wording the next time they open the journal.", version };
}

/** Puts back an earlier version, or the original wording. The wording it
   replaces is kept in the history too. */
export async function restoreJourneyWording(formData: FormData): Promise<void> {
  const by = await guard();
  const which = formData.get("replacedAt")?.toString() ?? "";
  const { version, history } = await getJourneyCopyForEditing();
  const earlier = history.find((v) => v.replacedAt === which);
  if (which !== "original" && !earlier) redirect(ADMIN_PATH);
  const saved = await saveJourneyCopy(earlier ? mergeJourneyCopy(earlier.changes) : JOURNEY_ORIGINAL_COPY, by, version);
  revalidateJourney();
  redirect(saved ? `${ADMIN_PATH}?restored=${encodeURIComponent(saved)}` : ADMIN_PATH);
}

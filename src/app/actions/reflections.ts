"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { deleteSession, deleteAllSessions } from "@/lib/reflections/dal";

/* Participant delete controls for retained Reflections transcripts (the
   website conversations from before Reflections moved into the app).
   Deletion is a hard delete of the encrypted rows. */

export async function deleteReflectionsSession(
  formData: FormData
): Promise<void> {
  const user = await requireUser("/learn/journey");
  const sessionId = formData.get("sessionId")?.toString() ?? "";
  if (sessionId) await deleteSession(user.id, sessionId);
  revalidatePath("/learn/journey");
  redirect("/learn/journey");
}

export async function deleteAllReflectionsSessions(): Promise<void> {
  const user = await requireUser("/learn/journey");
  await deleteAllSessions(user.id);
  revalidatePath("/learn/journey");
}

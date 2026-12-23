"use server";

import { revalidatePath } from "next/cache";
import { requireEntitlement } from "@/lib/dal/entitlement";
import { isJourneyTopic } from "@/lib/content/journey";
import { getJourneyCopy } from "@/lib/journey/copy";
import {
  cleanEntryText,
  cleanPrompt,
  createEntry,
  deleteEntry,
  updateEntry,
} from "@/lib/journey/dal";

/* Our Journey entries on the website: write, edit and delete. Everything
   runs as the member (row level security), and the text is encrypted in
   src/lib/journey/dal.ts before it is saved. */

const PATH = "/learn/journey";

export interface JourneyFormState {
  status: "idle" | "success" | "error";
  message?: string;
  /** Changes on every successful save, so the form can clear itself. */
  savedAt?: number;
}

export async function saveJourneyEntry(
  _prev: JourneyFormState,
  formData: FormData
): Promise<JourneyFormState> {
  const { user } = await requireEntitlement(PATH);
  const text = cleanEntryText(formData.get("text"));
  if (!text) return { status: "error", message: "Write a little before saving." };
  const topicValue = formData.get("topic")?.toString();
  const topic = isJourneyTopic(topicValue) ? topicValue : "free";
  const entry = await createEntry(user.id, { topic, prompt: cleanPrompt(formData.get("prompt")), text });
  if (!entry) return { status: "error", message: "Something went wrong saving. Please try again." };
  revalidatePath(PATH);
  return { status: "success", message: (await getJourneyCopy()).savedMessage, savedAt: Date.now() };
}

export async function editJourneyEntry(
  _prev: JourneyFormState,
  formData: FormData
): Promise<JourneyFormState> {
  const { user } = await requireEntitlement(PATH);
  const id = formData.get("id")?.toString() ?? "";
  const text = cleanEntryText(formData.get("text"));
  if (!id || !text) return { status: "error", message: "An entry cannot be empty. You can delete it instead." };
  const entry = await updateEntry(user.id, id, text);
  if (!entry) return { status: "error", message: "Something went wrong saving. Please try again." };
  revalidatePath(PATH);
  return { status: "success", message: "Saved.", savedAt: Date.now() };
}

export async function removeJourneyEntry(formData: FormData): Promise<void> {
  const { user } = await requireEntitlement(PATH);
  const id = formData.get("id")?.toString() ?? "";
  if (id) await deleteEntry(user.id, id);
  revalidatePath(PATH);
}

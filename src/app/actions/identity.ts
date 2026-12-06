"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/session";
import { createServerSupabase } from "@/lib/supabase/server";
import { cleanIdentity } from "@/lib/identity";
import { removeIdentity, saveIdentity } from "@/lib/dal/identity";
import type { AuthFormState } from "@/app/actions/auth";

/* Gender and sexual orientation on the account page. Written with the
   member's own client, so row-level security keeps the row theirs. */

export async function updateIdentity(_prev: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const user = await requireUser("/account");
  const supabase = await createServerSupabase();

  if (formData.get("intent") === "remove") {
    const result = await removeIdentity(supabase, user.id);
    revalidatePath("/account");
    return { status: result.ok ? "success" : "error", message: result.message };
  }

  const answers = cleanIdentity({
    gender: formData.get("gender"),
    genderDescription: formData.get("genderDescription"),
    orientation: formData.get("orientation"),
    orientationDescription: formData.get("orientationDescription"),
  });
  if (!answers) {
    return { status: "error", message: "Please choose from the list, or describe it in your own words." };
  }
  const result = await saveIdentity(supabase, user.id, answers, formData.get("consent") === "yes");
  revalidatePath("/account");
  return { status: result.ok ? "success" : "error", message: result.message };
}

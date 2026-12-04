"use server";

import { MAX, clean } from "@/lib/limits";
import { LIMITS, TOO_MANY, rateLimit, rateLimitByIp } from "@/lib/rateLimit";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/session";
import { acceptInviteFor, createInviteFor, unlinkFor } from "@/lib/couples/linking";

export interface InviteFormState {
  status: "idle" | "success" | "error";
  message?: string;
  inviteUrl?: string;
}

/* Creates (or refreshes) the partner invite. The raw token exists only in
   the returned link: the database stores its hash. The rules themselves
   live in lib/couples/linking.ts, shared with the app. */
export async function createPartnerInvite(
  _prev: InviteFormState,
  formData: FormData
): Promise<InviteFormState> {
  void formData;
  const user = await requireUser("/account");
  if (!(await rateLimit(LIMITS.invite, user.id))) {
    return { status: "error", message: TOO_MANY };
  }
  const result = await createInviteFor(user.id, user.profile.complimentaryAccess);
  if (result.status === "success") revalidatePath("/account");
  return result;
}

export async function acceptInvite(
  _prev: InviteFormState,
  formData: FormData
): Promise<InviteFormState> {
  const token = clean(formData.get("token"), MAX.shortText);
  const user = await requireUser(`/invite/${encodeURIComponent(token)}`);
  if (!(await rateLimitByIp(LIMITS.inviteAccept))) {
    return { status: "error", message: TOO_MANY };
  }
  const result = await acceptInviteFor(user.id, token);
  if (result.status === "error") return result;

  revalidatePath("/account");
  revalidatePath("/learn/shared");
  redirect("/learn?linked=1");
}

/* Either member may unlink at any time; owners may also cancel a pending
   invite. Unlinking ends all shared visibility immediately (RLS requires an
   active couple). */
export async function unlinkCouple(): Promise<void> {
  const user = await requireUser("/account");
  await unlinkFor(user.id);
  revalidatePath("/account");
  revalidatePath("/learn/shared");
}

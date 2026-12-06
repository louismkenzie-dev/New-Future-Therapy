import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getEntitlement, type Entitlement } from "@/lib/dal/entitlement";
import { hasAcceptedAgreement } from "@/lib/dal/agreement";
import { sentenceCaseTitles } from "./sentenceCase";

/* Sign-in for the iOS app. The app signs in to Supabase itself and sends the
   member's access token as "Authorization: Bearer ...". Nothing here reads
   cookies. The token is checked with Supabase on every request, and the
   client returned is scoped to that member, so row level security applies
   exactly as it does on the website. */

export interface AppMember {
  id: string;
  email: string;
  displayName: string;
  complimentaryAccess: boolean;
  /** Queries run as this member (RLS enforced). */
  supabase: SupabaseClient;
}

export async function getAppMember(request: Request): Promise<AppMember | null> {
  const header = request.headers.get("authorization") ?? "";
  const token = header.toLowerCase().startsWith("bearer ") ? header.slice(7).trim() : "";
  if (!token) return null;

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: { autoRefreshToken: false, persistSession: false },
      global: { headers: { Authorization: `Bearer ${token}` } },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser(token);
  if (!user) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, display_name, complimentary_access, deactivated_at")
    .eq("id", user.id)
    .maybeSingle();
  if (!profile || profile.deactivated_at) return null;

  return {
    id: user.id,
    email: user.email ?? "",
    displayName: profile.display_name as string,
    complimentaryAccess: Boolean(profile.complimentary_access),
    supabase,
  };
}

export interface AppAccess {
  entitlement: Entitlement;
  /** Access is paid for (or complimentary) but the Couples Participation
     Agreement has not been accepted yet. */
  needsAgreement: boolean;
}

export async function getAppAccess(member: AppMember): Promise<AppAccess> {
  const [entitlement, agreed] = await Promise.all([
    getEntitlement(member.id, member.complimentaryAccess),
    hasAcceptedAgreement(member.id),
  ]);
  return { entitlement, needsAgreement: entitlement.active && !agreed };
}

export function json(body: unknown, status = 200): Response {
  return Response.json(sentenceCaseTitles(body), {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

export const UNAUTHORISED = () => json({ error: "signed-out" }, 401);

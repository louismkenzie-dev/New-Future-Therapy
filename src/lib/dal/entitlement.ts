import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { supabaseAdmin } from "@/lib/supabase";
import { requireUser, type SessionUser } from "@/lib/auth/session";
import { isActiveStatus } from "@/lib/dal/subscriptions";
import { hasAcceptedAgreement } from "@/lib/dal/agreement";
import { PROGRAMME_PATH } from "@/lib/billing/programme";

export interface Entitlement {
  active: boolean;
  plan: "individual" | "couples" | null;
  source: "own" | "partner" | "complimentary" | "purchase" | null;
  /** Which modules are open: every one, or the ids bought (one-off
     purchases). The Introduction is open whenever `active` is true. */
  modules: "all" | string[];
  canInvitePartner: boolean;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  status: string | null;
}

const NONE: Entitlement = {
  active: false,
  plan: null,
  source: null,
  modules: [],
  canInvitePartner: false,
  currentPeriodEnd: null,
  cancelAtPeriodEnd: false,
  status: null,
};

export const getEntitlement = cache(
  async (userId: string, complimentary = false): Promise<Entitlement> => {
    const admin = supabaseAdmin();

    // Own subscription first — it also drives the partner-invite ability.
    const { data: ownSubs } = await admin
      .from("subscriptions")
      .select("plan, status, current_period_end, cancel_at_period_end")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    const own = (ownSubs ?? []).find((s) => isActiveStatus(s.status));
    if (own) {
      return {
        active: true,
        plan: own.plan,
        source: "own",
        modules: "all",
        canInvitePartner: own.plan === "couples",
        currentPeriodEnd: own.current_period_end,
        cancelAtPeriodEnd: own.cancel_at_period_end,
        status: own.status,
      };
    }

    if (complimentary) {
      return {
        ...NONE,
        active: true,
        source: "complimentary",
        modules: "all",
      };
    }

    // Covered by an active partner's couples plan?
    const { data: couple } = await admin
      .from("couples")
      .select("owner_id, partner_id")
      .or(`owner_id.eq.${userId},partner_id.eq.${userId}`)
      .eq("status", "active")
      .maybeSingle();

    if (couple) {
      const partnerId =
        couple.owner_id === userId ? couple.partner_id : couple.owner_id;
      if (partnerId) {
        const { data: partnerSubs } = await admin
          .from("subscriptions")
          .select("status, current_period_end, cancel_at_period_end")
          .eq("user_id", partnerId)
          .eq("plan", "couples");

        const covering = (partnerSubs ?? []).find((s) =>
          isActiveStatus(s.status)
        );
        if (covering) {
          return {
            active: true,
            plan: "couples",
            source: "partner",
            modules: "all",
            canInvitePartner: false,
            currentPeriodEnd: covering.current_period_end,
            cancelAtPeriodEnd: covering.cancel_at_period_end,
            status: covering.status,
          };
        }
      }
    }

    // One-off purchases: the member's own, or their linked partner's (the
    // programme is for couples, so one purchase covers both of them).
    const buyers = [userId];
    if (couple) {
      const partnerId = couple.owner_id === userId ? couple.partner_id : couple.owner_id;
      if (partnerId) buyers.push(partnerId);
    }
    const purchases = await getPurchases(buyers);
    if (purchases.length) {
      const ownPurchase = purchases.some((p) => p.userId === userId);
      return {
        ...NONE,
        active: true,
        plan: "couples",
        source: "purchase",
        modules: purchases.some((p) => p.scope === "programme")
          ? "all"
          : [...new Set(purchases.map((p) => p.moduleId).filter((id): id is string => Boolean(id)))],
        canInvitePartner: ownPurchase,
      };
    }

    return NONE;
  }
);

export interface Purchase {
  userId: string;
  courseId: string;
  scope: "programme" | "module";
  moduleId: string | null;
}

/* Paid, unrefunded one-off purchases by any of these members. Empty if the
   purchases table has not been created yet. */
async function getPurchases(userIds: string[]): Promise<Purchase[]> {
  const { data, error } = await supabaseAdmin()
    .from("programme_purchases")
    .select("user_id, course_id, scope, module_id")
    .in("user_id", userIds)
    .is("refunded_at", null);
  if (error) {
    if (error.code !== "42P01" && error.code !== "PGRST205") console.error("Purchases unavailable:", error);
    return [];
  }
  return (data ?? []).map((row) => ({
    userId: row.user_id as string,
    courseId: row.course_id as string,
    scope: row.scope === "programme" ? "programme" : "module",
    moduleId: (row.module_id as string | null) ?? null,
  }));
}

/** Whether a member can open a module. The Introduction comes with any
   access at all. */
export function canOpenModule(
  entitlement: Pick<Entitlement, "active" | "modules">,
  module: { id: string; number: number }
): boolean {
  if (!entitlement.active) return false;
  if (module.number === 0 || entitlement.modules === "all") return true;
  return entitlement.modules.includes(module.id);
}

/* Auth + entitlement gate for member pages and actions. */
export async function requireEntitlement(
  next?: string
): Promise<{ user: SessionUser; entitlement: Entitlement }> {
  const user = await requireUser(next);
  // Independent lookups: run them together rather than one after another.
  const [entitlement, agreed] = await Promise.all([
    getEntitlement(user.id, user.profile.complimentaryAccess),
    hasAcceptedAgreement(user.id),
  ]);
  if (!entitlement.active) {
    redirect(`${PROGRAMME_PATH}#options`);
  }
  // Every member accepts the Couples Participation Agreement before entering.
  if (!agreed) {
    redirect(`/learn/agreement${next ? `?next=${encodeURIComponent(next)}` : ""}`);
  }
  return { user, entitlement };
}

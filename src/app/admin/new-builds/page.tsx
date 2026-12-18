import { redirect } from "next/navigation";
import {
  ArrowRight,
  CalendarClock,
  CircleCheck,
  ExternalLink,
  FileText,
  Landmark,
  LogOut,
} from "lucide-react";
import { isAdmin } from "@/lib/adminAuth";
import { getTeamMember } from "@/lib/teamAuth";
import {
  getBuildOffers,
  getBuildOrders,
  NULLSHIFT_SITE,
  nullshiftConfigured,
  type BuildOrder,
} from "@/lib/nullshift";
import { logout } from "@/app/actions/admin";
import AdminTabs from "@/components/admin/AdminTabs";
import BuyBuild from "@/components/admin/newBuilds/BuyBuild";
import OrderActions from "@/components/admin/newBuilds/OrderActions";

/* New Builds: the NullShift proposal for Businesses 3 and 4, live in the
   admin, and buying it straight from here. Prices, payment options and order
   status all come from NullShift's client API, so what is shown here is what
   NullShift will charge. */

export const dynamic = "force-dynamic";

const gbp = (n: number) =>
  "£" + n.toLocaleString("en-GB", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const dateGB = (iso: string | null) =>
  iso
    ? new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })
    : "";

const STATUS: Record<BuildOrder["status"], { label: string; tone: string }> = {
  pending: { label: "Starting", tone: "bg-cream text-muted border-grey-light" },
  awaiting_transfer: { label: "Awaiting bank transfer", tone: "bg-cream text-charcoal border-sage-light" },
  awaiting_mandate: { label: "Direct debit not finished", tone: "bg-cream text-charcoal border-sage-light" },
  active: { label: "Paying monthly", tone: "bg-sage-pale text-sage-dark border-sage-light" },
  paid: { label: "Paid", tone: "bg-sage-dark text-cream border-sage-dark" },
  cancelled: { label: "Cancelled", tone: "bg-cream text-muted border-grey-light" },
  failed: { label: "Not completed", tone: "bg-cream text-muted border-grey-light" },
};

const card = "bg-white rounded-2xl border border-grey-light shadow-sm";
const eyebrow = "font-body text-xs text-sage-dark uppercase tracking-[0.25em]";

export default async function NewBuildsPage({
  searchParams,
}: {
  searchParams: Promise<{ dd?: string }>;
}) {
  if (!(await isAdmin())) redirect("/admin/login");
  const { dd } = await searchParams;
  const member = await getTeamMember();
  const connected = nullshiftConfigured();
  const [offersRes, ordersRes] = connected
    ? await Promise.all([getBuildOffers(), getBuildOrders()])
    : [null, null];
  const offers = offersRes?.ok ? offersRes.data.offers : [];
  const orders = ordersRes?.ok ? ordersRes.data.orders : [];
  const apiError = (offersRes && !offersRes.ok && offersRes.error) || (ordersRes && !ordersRes.ok && ordersRes.error) || null;
  const liveOrderFor = (offerId: string) =>
    orders.find((o) => o.offerId === offerId && !["cancelled", "failed"].includes(o.status));
  const anyLive = orders.some((o) => !["cancelled", "failed"].includes(o.status));

  return (
    <section className="min-h-[80vh] bg-cream px-6 py-16">
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-wrap items-end justify-between gap-6 mb-10">
          <div>
            <p className={`${eyebrow} mb-3`}>Admin dashboard</p>
            <h1 className="font-heading text-4xl md:text-5xl font-light text-charcoal">New builds</h1>
            <p className="font-body text-base text-muted mt-3 max-w-2xl leading-relaxed">
              The next stage of NewFuture, built with NullShift. Read the proposal, choose what to
              build and how to pay, and follow every payment here.
            </p>
          </div>
          <form action={logout}>
            <button
              type="submit"
              className="inline-flex items-center gap-2 min-h-[44px] font-body text-sm border border-sage text-sage-dark px-6 py-3 rounded-full hover:bg-sage-pale transition-colors duration-200"
            >
              <LogOut size={15} />
              Sign out
            </button>
          </form>
        </div>

        <AdminTabs />

        {dd === "done" && (
          <div role="status" className="mb-8 rounded-xl border border-sage-light bg-sage-pale px-6 py-5 font-body text-sm text-charcoal">
            Thank you. Your Direct Debit is set up with GoCardless. The first payment is collected in
            a few working days and each one after that a month apart. You can follow them below.
          </div>
        )}
        {dd === "exit" && (
          <div role="status" className="mb-8 rounded-xl border border-grey-light bg-white px-6 py-5 font-body text-sm text-charcoal">
            The Direct Debit was not finished, so nothing will be collected. You can pick it up again
            from your order below whenever you are ready, or withdraw it and choose another way to pay.
          </div>
        )}
        {!connected && (
          <div className="mb-8 rounded-xl border border-grey-light bg-white px-6 py-5 font-body text-sm text-muted">
            Buying is not switched on yet: the NullShift connection key has not been added. You can
            still read the full proposal below.
          </div>
        )}
        {apiError && (
          <div role="alert" className="mb-8 rounded-xl border border-grey-light bg-white px-6 py-5 font-body text-sm text-muted">
            {apiError}
          </div>
        )}
        {connected && !member && (
          <div className="mb-8 rounded-xl border border-grey-light bg-white px-6 py-5 font-body text-sm text-muted">
            To buy, please sign in with your own team account rather than the shared password, so
            NullShift knows who agreed.
          </div>
        )}

        {/* Orders */}
        {orders.length > 0 && (
          <div className="mb-12">
            <p className={`${eyebrow} mb-5`}>Your orders</p>
            <div className="flex flex-col gap-5">
              {orders.map((o) => (
                <OrderCard key={o.id} order={o} />
              ))}
            </div>
          </div>
        )}

        {/* The proposal */}
        <div className={`${card} p-8 mb-12`}>
          <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
            <div className="flex items-start gap-4">
              <span className="w-12 h-12 rounded-full bg-sage-pale border border-sage-light flex items-center justify-center shrink-0">
                <FileText size={20} strokeWidth={1.5} className="text-sage-dark" />
              </span>
              <div>
                <p className={eyebrow}>Build proposal · December 2026</p>
                <h2 className="font-heading text-3xl font-light text-charcoal mt-1">
                  Businesses 3 and 4
                </h2>
                <p className="font-body text-sm text-muted mt-1">
                  NewFuture counselling referral service and NewFuture Wellbeing, prepared by NullShift.
                </p>
              </div>
            </div>
            <a
              href="/admin/new-builds/proposal"
              target="_blank"
              rel="noopener"
              className="inline-flex items-center gap-2 min-h-[44px] font-body text-sm border border-sage text-sage-dark px-6 py-3 rounded-full hover:bg-sage-pale transition-colors duration-200"
            >
              Open full proposal
              <ExternalLink size={15} />
            </a>
          </div>
          <iframe
            src="/admin/new-builds/proposal"
            title="NullShift build proposal for Businesses 3 and 4"
            className="w-full h-[720px] rounded-xl border border-grey-light bg-cream"
          />
        </div>

        {/* What to buy */}
        <p className={`${eyebrow} mb-2`}>Choose your build</p>
        <h2 className="font-heading text-3xl font-light text-charcoal mb-2">Ready when you are</h2>
        <p className="font-body text-base text-muted mb-8 max-w-3xl leading-relaxed">
          Fixed prices for the scope in the proposal, discounted for the NullShift Max plan. Pay in
          full by bank transfer, or spread it over 4 or 12 monthly payments by Direct Debit. No VAT
          is added. There is no pressure: nothing is ordered until you press the button.
        </p>
        {connected && offers.length === 0 && !apiError && (
          <p className="font-body text-sm text-muted">No builds are on offer right now.</p>
        )}
        <div className="grid grid-cols-1 gap-6">
          {offers.map((offer, i) => {
            const live = liveOrderFor(offer.id);
            const recommended = i === 0;
            return (
              <div
                key={offer.id}
                className={`${card} p-8 ${recommended ? "border-sage-light" : ""}`}
              >
                <div className="w-8 h-[2px] bg-sage mb-5" />
                <div className="flex flex-wrap items-start justify-between gap-6">
                  <div className="max-w-xl">
                    {recommended && (
                      <span className="inline-block mb-3 rounded-full bg-sage-pale border border-sage-light px-3 py-1 font-body text-xs text-sage-dark uppercase tracking-[0.15em]">
                        Recommended
                      </span>
                    )}
                    <h3 className="font-heading text-2xl font-light text-charcoal">{offer.title}</h3>
                    <p className="font-body text-sm text-muted mt-2 leading-relaxed">{offer.summary}</p>
                    {offer.weeks && (
                      <p className="font-body text-sm text-charcoal mt-3">
                        {offer.weeks} weeks to launch from the week we start.
                      </p>
                    )}
                  </div>
                  <div className="text-right">
                    {offer.standardPrice && (
                      <span className="block font-body text-sm text-grey-mid line-through">
                        {gbp(offer.standardPrice)}
                      </span>
                    )}
                    <span className="block font-heading text-5xl font-light text-sage-dark leading-none">
                      {gbp(offer.price)}
                    </span>
                    {offer.priceNote && (
                      <span className="block font-body text-xs text-muted uppercase tracking-widest mt-2">
                        {offer.priceNote}
                      </span>
                    )}
                  </div>
                </div>
                {live ? (
                  <p className="mt-6 border-t border-grey-light pt-6 font-body text-sm text-sage-dark flex items-center gap-2">
                    <CircleCheck size={16} />
                    Ordered on {dateGB(live.createdAt)}. See your orders above.
                  </p>
                ) : (
                  <BuyBuild offer={offer} disabled={!member || anyLive} />
                )}
                {!live && anyLive && (
                  <p className="mt-3 font-body text-xs text-muted">
                    One build is already ordered. To change it, withdraw it first or contact NullShift.
                  </p>
                )}
              </div>
            );
          })}
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-grey-light bg-sage-pale px-6 py-5">
          <p className="font-body text-sm text-muted max-w-xl">
            Payments go to NullShift Development Ltd. Invoices and receipts are also in your NullShift
            client portal, and NullShift is notified the moment you order.
          </p>
          <div className="flex flex-wrap gap-3">
            <a
              href={`${NULLSHIFT_SITE}/portal/payments`}
              target="_blank"
              rel="noopener"
              className="inline-flex items-center gap-2 min-h-[44px] font-body text-sm bg-sage-dark text-cream px-6 py-3 rounded-full hover:bg-charcoal transition-colors duration-300"
            >
              NullShift portal
              <ArrowRight size={15} />
            </a>
            <a
              href={NULLSHIFT_SITE}
              target="_blank"
              rel="noopener"
              className="inline-flex items-center gap-2 min-h-[44px] font-body text-sm border border-sage text-sage-dark px-6 py-3 rounded-full hover:bg-white transition-colors duration-200"
            >
              nullshift.co.uk
              <ExternalLink size={15} />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

function OrderCard({ order }: { order: BuildOrder }) {
  const s = STATUS[order.status] ?? STATUS.pending;
  const how =
    order.paymentOption === "full"
      ? "Paid in full by bank transfer"
      : `${order.instalmentCount} monthly payments by Direct Debit`;
  const dd = order.directDebit;
  const taken = dd?.payments.filter((p) => ["confirmed", "paid_out"].includes(p.status)).length ?? 0;
  return (
    <div className={`${card} p-8`}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h3 className="font-heading text-2xl font-light text-charcoal">{order.offerTitle}</h3>
          <p className="font-body text-sm text-muted mt-1">
            {how} · {gbp(order.total)} · ordered {dateGB(order.createdAt)}
            {order.placedBy ? ` by ${order.placedBy}` : ""}
          </p>
        </div>
        <span className={`inline-flex items-center rounded-full border px-4 py-1.5 font-body text-xs uppercase tracking-[0.15em] ${s.tone}`}>
          {s.label}
        </span>
      </div>

      {order.bankTransfer && order.status !== "cancelled" && (
        <div className="mt-6 rounded-xl bg-sage-pale border border-sage-light/50 p-6">
          <p className="flex items-center gap-2 font-body text-sm font-medium text-charcoal mb-4">
            <Landmark size={16} className="text-sage-dark" />
            {order.status === "paid"
              ? `Payment received ${dateGB(order.paidAt)}. Thank you.`
              : "Please pay by bank transfer using this reference"}
          </p>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 font-body text-sm">
            {[
              ["Reference", order.bankTransfer.reference],
              ["Amount", gbp(order.bankTransfer.amount)],
              ["Account name", order.bankTransfer.accountName],
              ["Sort code", order.bankTransfer.sortCode],
              ["Account number", order.bankTransfer.accountNumber],
              ["Due by", dateGB(order.bankTransfer.dueAt)],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="text-xs text-muted uppercase tracking-widest">{k}</dt>
                <dd className={`text-charcoal mt-0.5 ${k === "Reference" ? "font-medium tracking-wide" : ""}`}>{v}</dd>
              </div>
            ))}
          </dl>
          {order.status !== "paid" && (
            <p className="font-body text-xs text-muted mt-4">
              Please use the reference exactly so the payment is matched to this order. It is marked
              paid here automatically once it arrives, usually the same day.
            </p>
          )}
        </div>
      )}

      {dd && order.status !== "awaiting_mandate" && order.status !== "cancelled" && order.status !== "failed" && (
        <div className="mt-6 rounded-xl bg-sage-pale border border-sage-light/50 p-6">
          <p className="flex items-center gap-2 font-body text-sm font-medium text-charcoal mb-4">
            <CalendarClock size={16} className="text-sage-dark" />
            {taken} of {order.instalmentCount} payments collected · {gbp(dd.collected)} paid,{" "}
            {gbp(dd.remaining)} to go
          </p>
          <div className="flex gap-1.5" aria-hidden="true">
            {Array.from({ length: order.instalmentCount }, (_, i) => (
              <span
                key={i}
                className={`h-2 flex-1 rounded-full ${i < taken ? "bg-sage-dark" : "bg-white border border-sage-light"}`}
              />
            ))}
          </div>
          {dd.payments.length > 0 && (
            <ul className="mt-4 divide-y divide-sage-light/60 font-body text-sm">
              {dd.payments.map((p, i) => (
                <li key={i} className="py-2 flex justify-between gap-4">
                  <span className="text-charcoal">{p.chargeDate ? dateGB(p.chargeDate) : "Scheduled"}</span>
                  <span className="text-muted">
                    {gbp(p.amount)} ·{" "}
                    {["confirmed", "paid_out"].includes(p.status)
                      ? "Collected"
                      : ["failed", "charged_back", "cancelled", "late_failure_settled"].includes(p.status)
                        ? "Not collected"
                        : "Scheduled"}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <p className="font-body text-xs text-muted mt-4">
            {order.instalments.length > 1 &&
              `${gbp(order.instalments[0])} a month${
                order.instalments[order.instalments.length - 1] !== order.instalments[0]
                  ? `, last payment ${gbp(order.instalments[order.instalments.length - 1])}`
                  : ""
              }. `}
            GoCardless emails a notice before each collection and stops after the last one.
          </p>
        </div>
      )}

      {order.status === "awaiting_mandate" && (
        <>
          <p className="mt-5 font-body text-sm text-muted">
            The Direct Debit was started but not finished, so nothing will be collected yet.
          </p>
          <OrderActions orderId={order.id} />
        </>
      )}
    </div>
  );
}

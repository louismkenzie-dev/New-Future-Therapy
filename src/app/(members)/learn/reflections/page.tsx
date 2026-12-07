import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, Trash2 } from "lucide-react";
import PageHeader from "@/components/PageHeader";
import { requireEntitlement } from "@/lib/dal/entitlement";
import { listSessions, getMessages } from "@/lib/reflections/dal";
import { deleteReflectionsSession } from "@/app/actions/reflections";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Earlier Conversation",
  robots: { index: false },
};

/* NewFuture Reflections moved into the app on 7 Dec 2026 (it runs on
   Apple's on-device model, on Our Journey entries). Conversations members
   had on the website before then stay readable here, and deletable, from
   the Our Journey page. Everything else goes to Our Journey. */
export default async function EarlierConversationPage({
  searchParams,
}: {
  searchParams: Promise<{ session?: string }>;
}) {
  const { user } = await requireEntitlement("/learn/journey");
  const { session: sessionId } = await searchParams;
  const session = sessionId ? (await listSessions(user.id)).find((s) => s.id === sessionId) : undefined;
  if (!session) redirect("/learn/journey");
  const messages = await getMessages(session.id, 200);

  return (
    <>
      <PageHeader eyebrow="Earlier Conversation" title={session.title} />
      <section className="py-16 px-6 bg-cream">
        <div className="max-w-3xl mx-auto">
          <Link
            href="/learn/journey"
            className="inline-flex items-center gap-2 min-h-[44px] mb-6 font-body text-sm text-sage-dark hover:text-charcoal transition-colors duration-200"
          >
            <ArrowLeft size={16} />
            Back to Our Journey
          </Link>
          <div className="bg-white rounded-2xl border border-grey-light shadow-sm p-6 space-y-4">
            {messages.map((m, i) => (
              <div key={i} className={m.role === "user" ? "flex justify-end" : "flex"}>
                <div
                  className={`max-w-[85%] font-body text-sm leading-relaxed whitespace-pre-wrap rounded-2xl px-4 py-3 ${
                    m.role === "user" ? "bg-sage-dark text-cream" : "bg-cream border border-grey-light text-charcoal"
                  }`}
                >
                  {m.content}
                </div>
              </div>
            ))}
          </div>
          <form action={deleteReflectionsSession} className="mt-6">
            <input type="hidden" name="sessionId" value={session.id} />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 min-h-[44px] font-body text-sm text-muted hover:text-red-600 transition-colors duration-200"
            >
              <Trash2 size={14} />
              Delete this conversation permanently
            </button>
          </form>
          <p className="font-body text-xs text-muted mt-4 leading-relaxed">
            This conversation is encrypted and private to you. No therapist or member of the NewFuture team reads
            it. All Reflections data is deleted 30 days after your programme access ends.
          </p>
        </div>
      </section>
    </>
  );
}

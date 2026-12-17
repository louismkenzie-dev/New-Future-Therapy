import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Mail, PenLine } from "lucide-react";
import { isAdmin } from "@/lib/adminAuth";
import { getTeamMember } from "@/lib/teamAuth";
import { getFeatureDrop, markRead } from "@/lib/featureDrops/data";
import { UUID, liveDate } from "@/lib/featureDrops/model";
import AdminPageHeading from "@/components/admin/AdminPageHeading";
import UpdateBody from "@/components/admin/updates/UpdateBody";

export const dynamic = "force-dynamic";

const dateTime = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/London" }).format(new Date(iso));

export default async function FeatureDropPost({ params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) redirect("/admin/login");
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const [post, me] = await Promise.all([getFeatureDrop(id), getTeamMember()]);
  if (!post) notFound();
  // Opening a post marks it read for this person (before the tabs count it).
  if (me) await markRead(me.id, [post.id]);

  return (
    <section className="min-h-[80vh] bg-cream px-6 py-16">
      <div className="max-w-4xl mx-auto">
        <AdminPageHeading title="Feature Drop" />

        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <Link
            href="/admin/updates"
            className="inline-flex items-center gap-2 min-h-[44px] font-body text-sm text-sage-dark hover:text-charcoal transition-colors duration-200"
          >
            <ArrowLeft size={15} />
            All Updates
          </Link>
          <Link
            href={`/admin/updates/${post.id}/edit`}
            className="inline-flex items-center gap-2 min-h-[44px] font-body text-sm border border-sage text-sage-dark px-5 py-2.5 rounded-full hover:bg-sage-pale transition-colors duration-200"
          >
            <PenLine size={15} />
            Edit
          </Link>
        </div>

        <article className="bg-white rounded-2xl border border-grey-light shadow-sm px-6 py-10 md:px-14 md:py-14">
          <header className="text-center mb-10">
            <p className="font-body text-xs text-sage-dark uppercase tracking-[0.25em] mb-4">
              {post.area ?? "Update"} · Live {liveDate(post.went_live_on, "long")}
            </p>
            <h2 className="font-heading text-4xl md:text-5xl font-light text-charcoal leading-tight mb-5">{post.title}</h2>
            <p className="font-body text-lg text-muted leading-relaxed max-w-2xl mx-auto">{post.summary}</p>
            <div className="w-8 h-0.5 bg-sage mx-auto mt-8" aria-hidden="true" />
          </header>

          <div className="max-w-3xl mx-auto">
            <UpdateBody post={post} />
          </div>

          <footer className="max-w-3xl mx-auto mt-12 pt-6 border-t border-grey-light flex flex-wrap items-center justify-between gap-3 font-body text-sm text-muted">
            <span>Posted by {post.author_name} on {dateTime(post.created_at)}</span>
            {post.emailed_at ? (
              <span className="inline-flex items-center gap-1.5">
                <Mail size={14} aria-hidden="true" /> Team emailed {dateTime(post.emailed_at)}
              </span>
            ) : null}
          </footer>
        </article>
      </div>
    </section>
  );
}

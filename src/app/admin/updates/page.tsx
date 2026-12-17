import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, CheckCheck, Plus, Sparkles, Video, Image as ImageIcon } from "lucide-react";
import { isAdmin } from "@/lib/adminAuth";
import { getTeamMember } from "@/lib/teamAuth";
import { listFeatureDrops, readIdsFor } from "@/lib/featureDrops/data";
import { firstName, groupByMonth, liveDate, monthCountLine } from "@/lib/featureDrops/model";
import { markAllFeatureDropsRead } from "@/app/actions/featureDrops";
import AdminPageHeading from "@/components/admin/AdminPageHeading";

export const dynamic = "force-dynamic";

/* Feature Drop: every change to the site, course and app, month by month,
   so the team can see what is new and come back to it later. */
export default async function FeatureDropPage() {
  if (!(await isAdmin())) redirect("/admin/login");
  const me = await getTeamMember();
  const [posts, readIds] = await Promise.all([listFeatureDrops(), readIdsFor(me?.id)]);
  const read = me ? readIds : new Set(posts.map((p) => p.id));
  const months = groupByMonth(posts, read);
  const unread = posts.filter((p) => !read.has(p.id)).length;

  return (
    <section className="min-h-[80vh] bg-cream px-6 py-16">
      <div className="max-w-4xl mx-auto">
        <AdminPageHeading title="Feature Drop" />

        <div className="flex flex-wrap items-center justify-between gap-4 mb-12">
          <p className="font-body text-base text-muted max-w-xl">
            Everything new on the website, the course and the app, with the day it went live and how to use it.
            {posts.length ? (
              <>
                {" "}
                <span className="text-charcoal">
                  {posts.length} update{posts.length === 1 ? "" : "s"}
                  {unread ? `, ${unread} new to you` : ""}.
                </span>
              </>
            ) : null}
          </p>
          <div className="flex flex-wrap gap-3">
            {unread ? (
              <form action={markAllFeatureDropsRead}>
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 min-h-[44px] font-body text-sm border border-grey-light bg-white text-muted px-5 py-3 rounded-full hover:border-sage-light hover:text-charcoal transition-colors duration-200"
                >
                  <CheckCheck size={15} />
                  Mark All as Read
                </button>
              </form>
            ) : null}
            <Link
              href="/admin/updates/new"
              className="inline-flex items-center gap-2 min-h-[44px] font-body text-sm bg-sage-dark text-cream px-6 py-3 rounded-full hover:bg-charcoal transition-colors duration-200"
            >
              <Plus size={15} />
              Post an Update
            </Link>
          </div>
        </div>

        {posts.length === 0 ? (
          <div className="bg-white rounded-2xl border border-grey-light p-16 text-center">
            <Sparkles size={40} strokeWidth={1.25} className="text-sage mx-auto mb-5" />
            <h2 className="font-heading text-2xl font-light text-charcoal mb-2">Nothing posted yet</h2>
            <p className="font-body text-base text-muted">
              When something new goes live, post it here and the team will get an email about it.
            </p>
          </div>
        ) : (
          <div className="space-y-14">
            {months.map((month) => (
              <section key={month.key} aria-labelledby={`m-${month.key}`}>
                <div className="flex items-baseline justify-between gap-4 border-b border-grey-light pb-3 mb-6">
                  <h2 id={`m-${month.key}`} className="font-heading text-3xl font-light text-charcoal">
                    {month.label}
                  </h2>
                  <p className="font-body text-xs text-sage-dark uppercase tracking-widest">
                    {monthCountLine(month.posts.length, month.unread)}
                  </p>
                </div>
                <div className="space-y-5">
                  {month.posts.map((post) => {
                    const isNew = !read.has(post.id);
                    return (
                      <Link
                        key={post.id}
                        href={`/admin/updates/${post.id}`}
                        className={`group block rounded-2xl border shadow-sm p-7 transition-all duration-500 hover:-translate-y-1 hover:shadow-xl ${
                          isNew ? "bg-white border-sage-light" : "bg-white border-grey-light hover:border-sage-light"
                        }`}
                      >
                        <div className="flex flex-wrap items-center gap-2 mb-3">
                          {isNew ? (
                            <span className="inline-flex items-center font-body text-xs font-medium uppercase tracking-widest bg-sage-dark text-cream px-3 py-1 rounded-full">
                              New
                            </span>
                          ) : null}
                          {post.area ? (
                            <span className="inline-flex items-center font-body text-xs text-sage-dark bg-sage-pale border border-sage-light/60 px-3 py-1 rounded-full">
                              {post.area}
                            </span>
                          ) : null}
                          <span className="font-body text-xs text-muted uppercase tracking-widest">
                            {liveDate(post.went_live_on)} · {firstName(post.author_name)}
                          </span>
                        </div>
                        <h3 className="font-heading text-2xl font-normal text-charcoal mb-2">{post.title}</h3>
                        <p className="font-body text-base text-muted leading-relaxed">{post.summary}</p>
                        <div className="flex flex-wrap items-center gap-5 mt-5 font-body text-sm text-sage-dark">
                          {post.video_path ? (
                            <span className="inline-flex items-center gap-1.5">
                              <Video size={15} aria-hidden="true" /> Walkthrough video
                            </span>
                          ) : null}
                          {post.images.length ? (
                            <span className="inline-flex items-center gap-1.5">
                              <ImageIcon size={15} aria-hidden="true" /> {post.images.length} screenshot
                              {post.images.length === 1 ? "" : "s"}
                            </span>
                          ) : null}
                          <span className="inline-flex items-center gap-1.5 ml-auto">
                            Read the update
                            <ArrowRight size={15} className="transition-transform duration-300 group-hover:translate-x-1" />
                          </span>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

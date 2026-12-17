import { notFound, redirect } from "next/navigation";
import { isAdmin } from "@/lib/adminAuth";
import { getFeatureDrop } from "@/lib/featureDrops/data";
import { UUID, londonToday } from "@/lib/featureDrops/model";
import AdminPageHeading from "@/components/admin/AdminPageHeading";
import UpdateForm from "@/components/admin/updates/UpdateForm";

export const dynamic = "force-dynamic";

export default async function EditFeatureDropPage({ params }: { params: Promise<{ id: string }> }) {
  if (!(await isAdmin())) redirect("/admin/login");
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const post = await getFeatureDrop(id);
  if (!post) notFound();
  return (
    <section className="min-h-[80vh] bg-cream px-6 py-16">
      <div className="max-w-4xl mx-auto">
        <AdminPageHeading title="Edit Update" />
        <UpdateForm post={post} newId={post.id} today={londonToday()} />
      </div>
    </section>
  );
}

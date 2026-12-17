import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/adminAuth";
import { londonToday } from "@/lib/featureDrops/model";
import AdminPageHeading from "@/components/admin/AdminPageHeading";
import UpdateForm from "@/components/admin/updates/UpdateForm";

export const dynamic = "force-dynamic";

export default async function NewFeatureDropPage() {
  if (!(await isAdmin())) redirect("/admin/login");
  return (
    <section className="min-h-[80vh] bg-cream px-6 py-16">
      <div className="max-w-4xl mx-auto">
        <AdminPageHeading title="Post an Update" />
        <UpdateForm post={null} newId={randomUUID()} today={londonToday()} />
      </div>
    </section>
  );
}

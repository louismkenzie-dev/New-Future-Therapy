import AdminTabsNav from "@/components/admin/AdminTabsNav";
import { unreadFeatureDrops } from "@/lib/featureDrops/data";

/* The team area's section tabs, with a count on Feature Drop when the
   signed-in team member has updates they have not opened yet. */
export default async function AdminTabs() {
  const { count } = await unreadFeatureDrops();
  return <AdminTabsNav badges={count ? { "/admin/updates": count } : {}} />;
}

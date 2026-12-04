import { redirect } from "next/navigation";
import { PROGRAMME_PATH } from "@/lib/billing/programme";

/* The old course sales page (subscriptions) has been replaced by the
   Couples Relationship Programme page, where people buy the full programme
   or a single module. Subscriptions may return later as an option. */
export default function CourseSalesPage() {
  redirect(PROGRAMME_PATH);
}

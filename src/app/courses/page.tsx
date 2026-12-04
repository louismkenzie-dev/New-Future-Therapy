import { redirect } from "next/navigation";
import { PROGRAMME_PATH } from "@/lib/billing/programme";

/* The programme has its own page now. */
export default function CoursesPage() {
  redirect(PROGRAMME_PATH);
}

import { readFile } from "node:fs/promises";
import path from "node:path";
import { isAdmin } from "@/lib/adminAuth";

/* The Nullshift build proposal for Businesses 3 and 4, exactly as sent,
   shown inside the New Builds page. Team only: never in public/. */
export const dynamic = "force-dynamic";

export async function GET() {
  if (!(await isAdmin())) return new Response("Not found", { status: 404 });
  const html = await readFile(
    path.join(process.cwd(), "src/content/new-builds/proposal-businesses-3-and-4.html"),
    "utf8",
  );
  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}

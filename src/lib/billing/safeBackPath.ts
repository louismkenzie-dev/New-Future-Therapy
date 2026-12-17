/** Only same-site paths, so a crafted link cannot send a buyer elsewhere. */
export function safeBackPath(back: string | undefined | null): string {
  if (!back || !back.startsWith("/") || back.startsWith("//") || back.includes("\\")) {
    return "/couples-relationship-programme";
  }
  return back;
}

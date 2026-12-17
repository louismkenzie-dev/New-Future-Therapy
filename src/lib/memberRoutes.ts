/* Routes that make up the programme's "app": the member area and sign-in.
   Used to switch off site chrome (footer, brand intro, smooth scrolling)
   and to pin the viewport so the course feels like an app on a phone. */
export const MEMBER_PREFIXES = [
  "/learn",
  "/account",
  "/login",
  "/signup",
  "/forgot-password",
  "/reset-password",
  "/invite",
  "/welcome",
  "/auth",
  "/admin",
  "/app-view",
];

/* The app shell proper — where the footer goes and the viewport is pinned. */
export const APP_PREFIXES = ["/learn", "/account", "/admin/course/preview"];

function matches(path: string, prefixes: string[]): boolean {
  return prefixes.some((p) => path === p || path.startsWith(`${p}/`));
}

export function isMemberRoute(path: string): boolean {
  return matches(path, MEMBER_PREFIXES);
}

export function isAppRoute(path: string): boolean {
  return matches(path, APP_PREFIXES);
}

/* Pages the iOS app opens in its in-app browser (Privacy policy, Terms,
   Cookie policy). They show without the site menu, footer or cookie
   banner, so nothing there leads to buying (App Store guideline 3.1.1). */
export const APP_VIEW_PREFIX = "/app-view";

export function isAppViewRoute(path: string): boolean {
  return path === APP_VIEW_PREFIX || path.startsWith(`${APP_VIEW_PREFIX}/`);
}

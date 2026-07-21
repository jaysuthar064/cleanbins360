// Single source for the public site address.
//
// Falls back to the myshopify address, so everything keeps working exactly as it
// does today. On launch day, set SITE_ORIGIN in Vercel to https://cleanbins360.com
// and every link (emails, logins, dashboard, portal) follows — no code change.
export const SITE_ORIGIN = (process.env.SITE_ORIGIN || "https://clean-bins-360.myshopify.com").replace(/\/+$/, "");

// siteUrl("/pages/account") -> "https://…/pages/account"
export function siteUrl(path) {
  if (!path) return SITE_ORIGIN;
  return SITE_ORIGIN + (path.charAt(0) === "/" ? path : "/" + path);
}

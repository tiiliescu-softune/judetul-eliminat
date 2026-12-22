/** Public address of the site, used in share links and preview images. */
export function siteUrl(): string {
  const explicit = process.env.SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL; // set automatically on Vercel
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}

/**
 * The game's Facebook page. Override with FACEBOOK_PAGE_URL; set it to "" to hide the link.
 */
export function facebookPageUrl(): string | null {
  const v = process.env.FACEBOOK_PAGE_URL;
  if (v !== undefined) return v.trim() || null;
  return "https://www.facebook.com/ultimuljudet/";
}

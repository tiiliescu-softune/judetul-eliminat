/** Public address of the site, used in share links and preview images. */
export function siteUrl(): string {
  const explicit = process.env.SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/$/, "");
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL; // set automatically on Vercel
  if (vercel) return `https://${vercel}`;
  return "http://localhost:3000";
}

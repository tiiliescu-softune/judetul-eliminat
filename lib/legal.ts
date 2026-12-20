/** Who runs the site, shown on the legal pages. Set these in Vercel (Settings → Environment Variables). */
export function operatorName(): string | null {
  return process.env.OPERATOR_NAME?.trim() || null;
}
export function contactEmail(): string | null {
  const e = process.env.CONTACT_EMAIL?.trim();
  return e && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? e : null;
}
export const LEGAL_UPDATED = "20 decembrie 2026";

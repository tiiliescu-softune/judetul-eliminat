import { SLUR_PATTERNS, SLUR_RAW, SWEAR_PATTERNS } from "./moderation-words";

export type ModerationResult =
  | { ok: true; text: string; masked: boolean }
  | { ok: false; reason: "slur" | "personal" };

const LEET: Record<string, string> = { "0": "o", "1": "i", "3": "e", "4": "a", "5": "s", "7": "t", "@": "a", $: "s" };

/** Normalise one word for matching: lowercase, no diacritics, leet undone, repeated letters collapsed. */
export function normalizeWord(word: string): string {
  return word
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[013457@$]/g, (c) => LEET[c] ?? c)
    .replace(/[^a-z]/g, "")
    .replace(/(.)\1+/g, "$1");
}

// Words, including digits and the @/$ tricks (e.g. "p00la", "$hit").
const WORD = /[\p{L}\p{N}@$]+/gu;

const mask = (w: string) => w[0] + "*".repeat(Math.max(1, [...w].length - 1));

const EMAIL = /[^\s@]+@[^\s@]+\.[a-z]{2,}/i;
// Romanian phone numbers: 07xx xxx xxx, +40 7xx…, 02x/03x landlines, with spaces, dots or dashes.
const PHONE = /(?:\+?\s*4\s*0|\b0)(?:[\s.\-()]*\d){9}\b/;
// CNP: 13 digits in a row (personal ID number).
const CNP = /\b[1-9]\d{12}\b/;

/** Personal data that must never be published. */
export function hasPersonalData(text: string): boolean {
  return EMAIL.test(text) || PHONE.test(text) || CNP.test(text);
}

/** Filter a comment: reject slurs and personal data, mask swear words. */
export function moderateComment(text: string): ModerationResult {
  if (hasPersonalData(text)) return { ok: false, reason: "personal" };
  const lower = text.toLowerCase();
  if (SLUR_RAW.some((r) => r.test(lower))) return { ok: false, reason: "slur" };

  let masked = false;
  for (const m of text.matchAll(WORD)) {
    if (SLUR_PATTERNS.some((r) => r.test(normalizeWord(m[0])))) return { ok: false, reason: "slur" };
  }
  const out = text.replace(WORD, (w) => {
    const n = normalizeWord(w);
    if (n && SWEAR_PATTERNS.some((r) => r.test(n))) {
      masked = true;
      return mask(w);
    }
    return w;
  });
  return { ok: true, text: out, masked };
}

/** Mask swear words for display (used on comments saved before the filter existed). */
export function maskForDisplay(text: string): string {
  const r = moderateComment(text);
  return r.ok ? r.text : text.replace(WORD, (w) => (SWEAR_PATTERNS.some((p) => p.test(normalizeWord(w))) ? mask(w) : w));
}

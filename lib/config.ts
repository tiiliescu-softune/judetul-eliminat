/** Round length in hours. 24 = daily, 168 = weekly. Any positive number works (e.g. 0.05 for testing). */
export const ROUND_HOURS = Math.max(0.01, Number(process.env.ROUND_HOURS || 24));
export const ROUND_MS = Math.round(ROUND_HOURS * 3600 * 1000);

/** Optional ISO date for when round 1 starts. Rounds are aligned to this, e.g. "2027-01-05T18:00:00+02:00". */
export const FIRST_ROUND_START = process.env.FIRST_ROUND_START || null;

export const COMMENT_MAX = 280;

export function tagline() {
  if (ROUND_HOURS === 24) return "Un județ pe zi.";
  if (ROUND_HOURS === 168) return "Un județ pe săptămână.";
  return "Un județ pe rundă.";
}

/** Loose cap: max votes per IP address per round (households, offices and mobile networks share IPs). */
export const VOTES_PER_IP = Math.max(1, Number(process.env.VOTES_PER_IP || 8));

/** Max laughs per IP address on a single comment. */
export const LAUGHS_PER_IP = Math.max(1, Number(process.env.LAUGHS_PER_IP || 15));

/** How many comments each voter can 😆 per round (taking a laugh back frees it up again). */
export const LAUGHS_PER_ROUND = Math.max(1, Number(process.env.LAUGHS_PER_ROUND || 3));

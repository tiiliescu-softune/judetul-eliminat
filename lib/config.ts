export const COMMENT_MAX = 280;


/** Loose cap: max votes per IP address per round (households, offices and mobile networks share IPs). */
export const VOTES_PER_IP = Math.max(1, Number(process.env.VOTES_PER_IP || 8));

/** Max laughs per IP address on a single comment. */
export const LAUGHS_PER_IP = Math.max(1, Number(process.env.LAUGHS_PER_IP || 15));

/** How many comments each voter can 😆 per round (taking a laugh back frees it up again). */
export const LAUGHS_PER_ROUND = Math.max(1, Number(process.env.LAUGHS_PER_ROUND || 3));

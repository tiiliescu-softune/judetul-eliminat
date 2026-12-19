import { createHash, createHmac, randomBytes, timingSafeEqual } from "crypto";
import { cookies, headers } from "next/headers";

/**
 * Who is voting, without accounts.
 *
 * - voterHash: from a random ID kept in a signed, httpOnly cookie. This is the
 *   identity used for "one vote per round" and "one laugh per comment".
 *   A copy of the same signed token is also kept in localStorage and sent as the
 *   x-voter-token header, because in-app browsers (Messenger, Instagram, …) often
 *   lose cookies between visits.
 * - ipHash:    salted hash of the network (full IPv4 address, or the /64 prefix for
 *   IPv6, since phones rotate their IPv6 address constantly). Only used as a loose
 *   cap (VOTES_PER_IP), so people sharing a network can still all vote.
 * Neither the token nor the raw IP is stored in the database.
 */

export const COOKIE = "je_voter";
const MAX_AGE = 60 * 60 * 24 * 365 * 2; // 2 years

function secret() {
  const s = process.env.APP_SECRET || process.env.IP_HASH_SALT;
  if (!s) throw new Error("APP_SECRET is not set");
  return s;
}

const hmac = (data: string) => createHmac("sha256", secret()).update(data).digest("base64url");

function verify(raw: string | undefined): string | null {
  if (!raw) return null;
  const [id, sig] = raw.split(".");
  if (!id || !sig || !/^[A-Za-z0-9_-]{22,64}$/.test(id)) return null;
  const expected = Buffer.from(hmac("id:" + id));
  const given = Buffer.from(sig);
  return expected.length === given.length && timingSafeEqual(expected, given) ? id : null;
}

const voterHashOf = (id: string) => hmac("voter:" + id);

export function clientIp(h: Headers): string {
  const xff = h.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  return h.get("x-real-ip") || h.get("cf-connecting-ip") || "0.0.0.0";
}

export const TOKEN_HEADER = "x-voter-token";

/** IPv4 as is; IPv6 reduced to its /64 network (one household or one phone connection). */
export function networkOf(ip: string): string {
  const v4 = ip.match(/^(?:::ffff:)?(\d{1,3}(?:\.\d{1,3}){3})$/i);
  if (v4) return v4[1];
  if (!ip.includes(":")) return ip;
  const [head, tail = ""] = ip.split("%")[0].split("::");
  const a = head ? head.split(":") : [];
  const b = tail ? tail.split(":") : [];
  const full = ip.includes("::") ? [...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill("0"), ...b] : a;
  return full.slice(0, 4).map((x) => (parseInt(x || "0", 16) || 0).toString(16)).join(":") + "::/64";
}

export function ipHashOf(h: Headers) {
  return createHash("sha256").update(secret() + "|ip|" + networkOf(clientIp(h))).digest("hex");
}

const tokenFor = (id: string) => `${id}.${hmac("id:" + id)}`;

export type Identity = { voterHash: string | null; ipHash: string; ip: string };

/** For pages: read-only. voterHash is null for a browser that has never voted or laughed. */
export async function readIdentity(): Promise<Identity> {
  const [jar, h] = await Promise.all([cookies(), headers()]);
  const id = verify(jar.get(COOKIE)?.value);
  return { voterHash: id ? voterHashOf(id) : null, ipHash: ipHashOf(h), ip: clientIp(h) };
}

function setCookie(jar: Awaited<ReturnType<typeof cookies>>, id: string) {
  jar.set(COOKIE, tokenFor(id), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

/**
 * For route handlers that write. Identity comes from the localStorage copy (header) if present,
 * else the cookie, else a new one is issued. The cookie is (re)set to match, and the token is
 * returned so the client can keep its backup copy.
 */
export async function ensureIdentity(): Promise<Identity & { voterHash: string; token: string }> {
  const [jar, h] = await Promise.all([cookies(), headers()]);
  const fromHeader = verify(h.get(TOKEN_HEADER) ?? undefined);
  const fromCookie = verify(jar.get(COOKIE)?.value);
  const id = fromHeader ?? fromCookie ?? randomBytes(18).toString("base64url");
  if (id !== fromCookie) setCookie(jar, id);
  return { voterHash: voterHashOf(id), ipHash: ipHashOf(h), ip: clientIp(h), token: tokenFor(id) };
}

/** Restores the cookie from the localStorage backup. Returns false if the token is invalid. */
export async function restoreIdentity(token: unknown): Promise<boolean> {
  const id = verify(typeof token === "string" ? token : undefined);
  if (!id) return false;
  const jar = await cookies();
  if (verify(jar.get(COOKIE)?.value) !== id) setCookie(jar, id);
  return true;
}

/** Whether this request carries a valid voter cookie (used to decide if a restore is needed). */
export async function hasVoterCookie(): Promise<boolean> {
  return !!verify((await cookies()).get(COOKIE)?.value);
}

/**
 * Best guess of the visitor's county from their network, using the geolocation headers
 * that Vercel (or Cloudflare, with "visitor location headers" on) adds to each request.
 * Accurate for home broadband; mobile data often shows up as București. Only a suggestion.
 */
export async function guessCountyFromNetwork(validCodes: Set<string>): Promise<string | null> {
  const h = await headers();
  const country = h.get("x-vercel-ip-country") || h.get("cf-ipcountry");
  const region = h.get("x-vercel-ip-country-region") || h.get("cf-region-code");
  if (country?.toUpperCase() !== "RO" || !region) return null;
  const code = region.toUpperCase().replace(/^RO-/, "");
  return validCodes.has(code) ? code : null;
}

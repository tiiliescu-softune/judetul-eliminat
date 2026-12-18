import { createHash, createHmac, randomBytes, timingSafeEqual } from "crypto";
import { cookies, headers } from "next/headers";

/**
 * Who is voting, without accounts.
 *
 * - voterHash: from a random ID kept in a signed, httpOnly cookie. This is the
 *   identity used for "one vote per round" and "one laugh per comment".
 * - ipHash:    salted hash of the IP. Only used as a loose cap (VOTES_PER_IP),
 *   so people sharing a network can still all vote.
 * Neither the cookie value nor the raw IP is stored in the database.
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

export function ipHashOf(h: Headers) {
  return createHash("sha256").update(secret() + "|ip|" + clientIp(h)).digest("hex");
}

export type Identity = { voterHash: string | null; ipHash: string; ip: string };

/** For pages: read-only. voterHash is null for a browser that has never voted or laughed. */
export async function readIdentity(): Promise<Identity> {
  const [jar, h] = await Promise.all([cookies(), headers()]);
  const id = verify(jar.get(COOKIE)?.value);
  return { voterHash: id ? voterHashOf(id) : null, ipHash: ipHashOf(h), ip: clientIp(h) };
}

/** For route handlers that write: issues the cookie if the browser doesn't have a valid one yet. */
export async function ensureIdentity(): Promise<Identity & { voterHash: string }> {
  const [jar, h] = await Promise.all([cookies(), headers()]);
  let id = verify(jar.get(COOKIE)?.value);
  if (!id) {
    id = randomBytes(18).toString("base64url");
    jar.set(COOKIE, `${id}.${hmac("id:" + id)}`, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: MAX_AGE,
    });
  }
  return { voterHash: voterHashOf(id), ipHash: ipHashOf(h), ip: clientIp(h) };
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

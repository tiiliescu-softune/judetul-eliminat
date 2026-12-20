import { timingSafeEqual } from "crypto";

/** True if the request carries `Authorization: Bearer <ADMIN_TOKEN>`. */
export function isAdmin(req: Request): boolean {
  const token = process.env.ADMIN_TOKEN;
  const given = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!token || token.length < 12 || !given) return false;
  const a = Buffer.from(token);
  const b = Buffer.from(given);
  return a.length === b.length && timingSafeEqual(a, b);
}

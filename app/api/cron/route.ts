import { currentRound } from "@/lib/game";
import { json, handleError } from "@/lib/http";

export const dynamic = "force-dynamic";

/**
 * Optional: closes expired rounds even when nobody visits the site.
 * Rounds also close automatically on the next visit, so this is just a nicety.
 * On Vercel, vercel.json schedules this; it sends `Authorization: Bearer $CRON_SECRET`.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) {
    return json({ error: "unauthorized" }, 401);
  }
  try {
    const r = await currentRound();
    return json({ ok: true, round: r?.number ?? null });
  } catch (e) {
    return handleError(e);
  }
}

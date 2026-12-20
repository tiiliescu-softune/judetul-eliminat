import { gameOverview, resetGame, setRoundEnd, updateSettings } from "@/lib/admin-game";
import { isAdmin } from "@/lib/admin";
import { json, handleError } from "@/lib/http";

export const dynamic = "force-dynamic";

/** GET — settings, current round and totals. Needs Authorization: Bearer ADMIN_TOKEN. */
export async function GET(req: Request) {
  if (!isAdmin(req)) return json({ error: "Parolă de administrare greșită." }, 401);
  try {
    return json(await gameOverview());
  } catch (e) {
    return handleError(e);
  }
}

/** POST { action: "settings" | "round-end" | "reset", ... }. Needs Authorization: Bearer ADMIN_TOKEN. */
export async function POST(req: Request) {
  if (!isAdmin(req)) return json({ error: "Parolă de administrare greșită." }, 401);
  try {
    const body = await req.json().catch(() => ({}));
    if (body.action === "settings") return json({ ok: true, ...(await updateSettings(body)) });
    if (body.action === "round-end") {
      await setRoundEnd(body.endsAt);
      return json({ ok: true });
    }
    if (body.action === "reset") {
      await resetGame(body.confirm, body.alsoVoters);
      return json({ ok: true });
    }
    return json({ error: "Acțiune necunoscută." }, 400);
  } catch (e) {
    return handleError(e);
  }
}

import { openReports } from "@/lib/game";
import { isAdmin } from "@/lib/admin";
import { json, handleError } from "@/lib/http";

export const dynamic = "force-dynamic";

/** GET — comments with open reports (moderation page). Needs Authorization: Bearer ADMIN_TOKEN. */
export async function GET(req: Request) {
  if (!isAdmin(req)) return json({ error: "Parolă de administrare greșită." }, 401);
  try {
    return json({ items: await openReports() });
  } catch (e) {
    return handleError(e);
  }
}

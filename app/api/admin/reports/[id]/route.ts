import { moderate } from "@/lib/game";
import { isAdmin } from "@/lib/admin";
import { json, handleError } from "@/lib/http";

export const dynamic = "force-dynamic";

/** POST { action: "hide" | "dismiss" | "restore" } for comment [id]. Needs Authorization: Bearer ADMIN_TOKEN. */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!isAdmin(req)) return json({ error: "Parolă de administrare greșită." }, 401);
  try {
    const { id } = await ctx.params;
    const { action } = await req.json().catch(() => ({}));
    if (!["hide", "dismiss", "restore"].includes(action)) return json({ error: "Acțiune invalidă." }, 400);
    await moderate(id, action);
    return json({ ok: true });
  } catch (e) {
    return handleError(e);
  }
}

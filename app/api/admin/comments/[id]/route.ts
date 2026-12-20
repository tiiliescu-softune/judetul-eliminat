import { hideComment } from "@/lib/game";
import { json, handleError } from "@/lib/http";
import { isAdmin } from "@/lib/admin";

export const dynamic = "force-dynamic";

/** Hide an abusive comment:  curl -X DELETE -H "Authorization: Bearer $ADMIN_TOKEN" https://site/api/admin/comments/123 */
export async function DELETE(req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!isAdmin(req)) return json({ error: "unauthorized" }, 401);
  try {
    const { id } = await ctx.params;
    if (!/^\d+$/.test(id)) return json({ error: "bad id" }, 400);
    await hideComment(id);
    return json({ ok: true });
  } catch (e) {
    return handleError(e);
  }
}

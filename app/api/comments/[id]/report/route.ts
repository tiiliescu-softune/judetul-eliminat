import { reportComment, GameError } from "@/lib/game";
import { ensureIdentity } from "@/lib/identity";
import { json, handleError, assertSameOrigin } from "@/lib/http";

export const dynamic = "force-dynamic";

/** POST { reason, details } — report a comment as illegal or against the rules. */
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(req);
    const { id } = await ctx.params;
    const body = await req.json().catch(() => {
      throw new GameError("Cerere invalidă.");
    });
    const who = await ensureIdentity();
    const res = await reportComment({ commentId: id, voterHash: who.voterHash, reason: body.reason, details: body.details });
    return json({ ...res, voterToken: who.token });
  } catch (e) {
    return handleError(e);
  }
}

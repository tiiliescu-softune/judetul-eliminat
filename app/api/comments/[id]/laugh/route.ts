import { toggleLaugh } from "@/lib/game";
import { ensureIdentity } from "@/lib/identity";
import { json, handleError, assertSameOrigin } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  try {
    assertSameOrigin(req);
    const { id } = await ctx.params;
    const who = await ensureIdentity();
    try {
      return json({ ...(await toggleLaugh(id, who.voterHash, who.ipHash)), voterToken: who.token });
    } catch (e) {
      return handleError(e);
    }
  } catch (e) {
    return handleError(e);
  }
}

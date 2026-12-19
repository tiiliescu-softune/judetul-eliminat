import { castVote, GameError } from "@/lib/game";
import { ensureIdentity } from "@/lib/identity";
import { verifyTurnstile } from "@/lib/turnstile";
import { json, handleError, assertSameOrigin } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const body = await req.json().catch(() => {
      throw new GameError("Cerere invalidă.");
    });
    const who = await ensureIdentity();
    await verifyTurnstile(body.turnstileToken, who.ip);
    const res = await castVote({
      target: body.target,
      home: body.home,
      comment: body.comment,
      voterHash: who.voterHash,
      ipHash: who.ipHash,
    });
    return json({ ok: true, ...res, voterToken: who.token });
  } catch (e) {
    return handleError(e);
  }
}

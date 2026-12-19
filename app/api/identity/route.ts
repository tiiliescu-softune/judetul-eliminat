import { restoreIdentity } from "@/lib/identity";
import { json, handleError, assertSameOrigin } from "@/lib/http";

export const dynamic = "force-dynamic";

/** POST { token }: puts the voter cookie back from the browser's localStorage copy. */
export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    const body = await req.json().catch(() => ({}));
    return json({ ok: await restoreIdentity(body.token) });
  } catch (e) {
    return handleError(e);
  }
}

import { gameState } from "@/lib/state";
import { readIdentity } from "@/lib/identity";
import { json, handleError } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    return json(await gameState((await readIdentity()).voterHash));
  } catch (e) {
    return handleError(e);
  }
}

import { currentRound, listComments } from "@/lib/game";
import { readIdentity } from "@/lib/identity";
import { json, handleError } from "@/lib/http";

export const dynamic = "force-dynamic";

// GET /api/comments?county=BV&sort=funny|new&scope=round|all&offset=0
export async function GET(req: Request) {
  try {
    const q = new URL(req.url).searchParams;
    const round = q.get("scope") === "all" ? null : await currentRound();
    const res = await listComments({
      roundId: round ? round.id : null,
      county: q.get("county"),
      sort: q.get("sort") === "new" ? "new" : "funny",
      offset: Number(q.get("offset") || 0),
      limit: Number(q.get("limit") || 20),
      voterHash: (await readIdentity()).voterHash,
    });
    return json(res);
  } catch (e) {
    return handleError(e);
  }
}

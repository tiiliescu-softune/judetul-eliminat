import { currentRound, eliminators, lastClosedRound, liveSummary, roundResults } from "@/lib/game";
import { json, handleError } from "@/lib/http";

export const dynamic = "force-dynamic";

/**
 * Current round: only totals and voters per home county (who voted for what stays secret until it ends).
 * Previous round: full results.
 */
export async function GET() {
  try {
    const round = await currentRound();
    const prev = await lastClosedRound();
    return json({
      round: round?.number ?? null,
      endsAt: round?.ends_at ?? null,
      live: round ? await liveSummary(round.id) : null,
      previous: prev
        ? {
            round: prev.number,
            eliminated: prev.eliminated_county,
            eliminatedBy: (await eliminators())[prev.number] ?? [],
            results: await roundResults(prev.id),
          }
        : null,
    });
  } catch (e) {
    return handleError(e);
  }
}

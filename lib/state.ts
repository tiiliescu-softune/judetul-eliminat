import { sql } from "./db";
import { getSettings } from "./settings";
import { nicknameFor } from "./nickname";
import { currentRound, eliminatedCounties, myHome, myVote, type Eliminated, type MyVote } from "./game";
import { COUNTIES } from "./counties";

export type GameState = {
  round: { id: number; number: number; startsAt: string; endsAt: string } | null;
  eliminated: { code: string; round: number; at: string; votes: number }[];
  myVote: MyVote | null;
  myHome: string | null;
  myNick: string | null; // null until this browser has a voter ID
  votesThisRound: number;
  daily: boolean;
  roundHours: number;
  firstRoundHours: number;
  gameOver: boolean;
  survivor: string | null;
  serverNow: string;
};

export async function gameState(voterHash: string | null): Promise<GameState> {
  const round = await currentRound();
  const eliminated: Eliminated[] = await eliminatedCounties();
  const gone = new Set(eliminated.map((e) => e.code));
  const remaining = COUNTIES.filter((c) => !gone.has(c.code));
  return {
    round: round && {
      id: round.id,
      number: round.number,
      startsAt: round.starts_at.toISOString(),
      endsAt: round.ends_at.toISOString(),
    },
    eliminated: eliminated.map((e) => ({ ...e, at: new Date(e.at).toISOString() })),
    myVote: round ? await myVote(round.id, voterHash) : null,
    myHome: await myHome(voterHash),
    myNick: voterHash ? nicknameFor(voterHash) : null,
    votesThisRound: round
      ? (await sql<{ n: number }[]>`select count(*)::int as n from votes where round_id = ${round.id}`)[0].n
      : 0,
    daily: (await getSettings()).roundHours === 24,
    roundHours: (await getSettings()).roundHours,
    firstRoundHours: (await getSettings()).firstRoundHours,
    gameOver: !round,
    survivor: !round && remaining.length === 1 ? remaining[0].code : null,
    serverNow: new Date().toISOString(),
  };
}

import { sql } from "./db";
import { GameError, currentRound, type Round } from "./game";
import { facebookConfigured } from "./facebook";
import { countyName } from "./counties";
import { getSettings, saveSettings, clearSettingsCache, type GameSettings } from "./settings";

const LOCK = 717171; // same lock that opens/closes rounds, so admin changes never race it

export async function gameOverview() {
  const settings = await getSettings();
  const round = await currentRound();
  const [counts] = await sql<{ rounds: number; votes: number; comments: number; voters: number; eliminated: number }[]>`
    select (select count(*)::int from rounds) as rounds,
           (select count(*)::int from votes) as votes,
           (select count(*)::int from comments) as comments,
           (select count(*)::int from voters) as voters,
           (select count(*)::int from rounds where eliminated_county is not null) as eliminated`;
  const roundVotes = round
    ? (await sql<{ n: number }[]>`select count(*)::int as n from votes where round_id = ${round.id}`)[0].n
    : 0;
  const fbRounds = await sql<{ number: number; county: string | null; postId: string | null; error: string | null; attempts: number }[]>`
    select number, eliminated_county as county, fb_post_id as "postId", fb_error as error, fb_attempts as attempts
    from rounds where closed_at is not null order by number desc limit 5`;
  return {
    settings,
    facebook: { configured: facebookConfigured(), rounds: fbRounds.map((r) => ({ ...r, county: r.county && countyName(r.county) })) },
    round: round && { number: round.number, startsAt: round.starts_at, endsAt: round.ends_at, votes: roundVotes },
    counts,
    serverNow: new Date(),
  };
}

function hours(v: unknown, label: string) {
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0.01 || n > 24 * 60) throw new GameError(`${label}: între 0,01 și 1440 de ore.`);
  return Math.round(n * 100) / 100;
}

/**
 * Saves the settings. They apply to rounds opened from now on. If the game is still in an
 * untouched round 1 (no votes yet), round 1 is re-timed right away so the change shows immediately.
 */
export async function updateSettings(input: Record<string, unknown>) {
  const next: GameSettings = {
    roundHours: hours(input.roundHours, "Durata unei runde"),
    firstRoundHours: hours(input.firstRoundHours, "Durata primei runde"),
    firstRoundStart: null,
  };
  if (input.firstRoundStart) {
    const d = new Date(String(input.firstRoundStart));
    if (isNaN(d.getTime())) throw new GameError("Data de început nu e validă.");
    next.firstRoundStart = d.toISOString();
  }
  let retimed = false;
  await sql.begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(${LOCK})`;
    await saveSettings(tx, next);
    const rounds = await tx<(Round & { votes: number })[]>`
      select r.*, (select count(*)::int from votes v where v.round_id = r.id) as votes from rounds r`;
    if (rounds.length === 1 && rounds[0].number === 1 && !rounds[0].closed_at && rounds[0].votes === 0) {
      const start = next.firstRoundStart ? new Date(next.firstRoundStart) : rounds[0].starts_at;
      const end = new Date(start.getTime() + next.firstRoundHours * 3600 * 1000);
      await tx`update rounds set starts_at = ${start}, ends_at = ${end} where id = ${rounds[0].id}`;
      retimed = true;
    }
  });
  clearSettingsCache();
  return { retimed };
}

/** Moves the end of the open round (extend it, or end it early). */
export async function setRoundEnd(endsAt: unknown) {
  const end = new Date(String(endsAt ?? ""));
  if (isNaN(end.getTime())) throw new GameError("Ora de final nu e validă.");
  await sql.begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(${LOCK})`;
    const [open] = await tx<Round[]>`select * from rounds where closed_at is null order by number desc limit 1`;
    if (!open) throw new GameError("Nu există nicio rundă deschisă.");
    if (end.getTime() <= open.starts_at.getTime()) throw new GameError("Runda nu se poate termina înainte să înceapă.");
    await tx`update rounds set ends_at = ${end} where id = ${open.id}`;
  });
}

/** Deletes the whole game. The next visit starts round 1 using the saved settings. */
export async function resetGame(confirm: unknown, alsoVoters: unknown) {
  if (confirm !== "RESET") throw new GameError('Scrie RESET ca să confirmi.');
  await sql.begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(${LOCK})`;
    await tx`truncate reports, laughs, comments, votes, rounds restart identity cascade`;
    if (alsoVoters === true) await tx`truncate voters`;
  });
}

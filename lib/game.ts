import type postgres from "postgres";
import { sql } from "./db";
import { schedulePendingRoundPosts } from "./facebook";
import { COMMENT_MAX, LAUGHS_PER_IP, LAUGHS_PER_ROUND, VOTES_PER_IP } from "./config";
import { getSettings } from "./settings";
import { COUNTIES, COUNTY_BY_CODE } from "./counties";
import { nicknameFor } from "./nickname";
import { maskForDisplay, moderateComment } from "./moderation";

export type Round = {
  id: number;
  number: number;
  starts_at: Date;
  ends_at: Date;
  closed_at: Date | null;
  eliminated_county: string | null;
  total_votes: number | null;
  tie_counties: string[] | null;
  tie_break: "laughs" | "first" | null;
  tie_votes: number | null;
  tie_laughs: number | null;
};

/** Error with a message that is safe to show to the user (Romanian). */
export class GameError extends Error {
  constructor(message: string, public status = 400) {
    super(message);
  }
}

type Tx = postgres.TransactionSql | postgres.Sql;

// ---------------------------------------------------------------------------
// Rounds
// ---------------------------------------------------------------------------

/**
 * Returns the open round, closing expired rounds and opening new ones as needed.
 * Rounds are closed lazily on the first request after they expire (plus an
 * optional cron hitting /api/cron), so no background worker is required.
 * Returns null when the game is over (only one county left).
 */
export async function currentRound(): Promise<Round | null> {
  const [open] = await sql<Round[]>`
    select * from rounds where closed_at is null order by number desc limit 1`;
  if (open && open.ends_at.getTime() > Date.now()) return open;
  const next = await advance();
  schedulePendingRoundPosts(); // a round may have just closed → post it on Facebook (after the response)
  return next;
}

async function advance(): Promise<Round | null> {
  return sql.begin(async (tx) => {
    // Only one request at a time may close/open rounds.
    await tx`select pg_advisory_xact_lock(717171)`;

    const [open] = await tx<Round[]>`
      select * from rounds where closed_at is null order by number desc limit 1`;

    if (!open) {
      const [last] = await tx<Round[]>`select * from rounds order by number desc limit 1`;
      if (!last) {
        const { firstRoundStart } = await getSettings(tx);
        const start = firstRoundStart ? new Date(firstRoundStart) : new Date();
        return openRound(tx, 1, start, true);
      }
      if ((await eliminatedCount(tx)) >= COUNTIES.length - 1) return null; // game over
      return openRound(tx, last.number + 1, last.ends_at);
    }

    if (open.ends_at.getTime() > Date.now()) return open; // another request already advanced

    // Close the expired round. Most votes is eliminated. Ties are broken by:
    //   1. the county whose single best comment (this round, not hidden) got the most 😆;
    //   2. then the county that reached the top vote count first.
    const ranking = await tx<{ code: string; votes: number; best: number }[]>`
      select v.target_county as code, count(*)::int as votes,
        coalesce((select max(c.laughs) from comments c
                  where c.round_id = ${open.id} and c.target_county = v.target_county and not c.hidden), 0)::int as best
      from votes v where v.round_id = ${open.id}
      group by v.target_county
      order by votes desc, best desc, max(v.created_at) asc`;
    const winner = ranking[0];
    const tied = winner ? ranking.filter((r) => r.votes === winner.votes) : [];
    const isTie = tied.length > 1;
    const tieBreak = !isTie ? null : tied.filter((r) => r.best === winner.best).length === 1 ? "laughs" : "first";
    const total = ranking.reduce((s, r) => s + r.votes, 0);
    await tx`
      update rounds set closed_at = now(),
        eliminated_county = ${winner?.code ?? null},
        total_votes = ${total},
        tie_counties = ${isTie ? tied.map((r) => r.code) : null},
        tie_break = ${tieBreak},
        tie_votes = ${isTie ? winner.votes : null},
        tie_laughs = ${isTie ? winner.best : null}
      where id = ${open.id}`;
    // Data minimisation: IP hashes were only needed for the per-IP cap while the round was open.
    await tx`update votes set ip_hash = 'purged' where round_id = ${open.id}`;
    await tx`
      update laughs l set ip_hash = 'purged' from comments c
      where l.comment_id = c.id and c.round_id = ${open.id}`;

    if ((await eliminatedCount(tx)) >= COUNTIES.length - 1) return null; // game over
    return openRound(tx, open.number + 1, open.ends_at);
  });
}

async function eliminatedCount(tx: Tx) {
  const [{ n }] = await tx<{ n: number }[]>`
    select count(*)::int as n from rounds where eliminated_county is not null`;
  return n;
}

/** Length of a round in ms: round 1 can be longer than the others (see /admin → Joc). */
export async function roundLengthMs(tx: postgres.TransactionSql, number: number) {
  const s = await getSettings(tx);
  return Math.round((number === 1 ? s.firstRoundHours : s.roundHours) * 3600 * 1000);
}

async function openRound(tx: postgres.TransactionSql, number: number, from: Date, allowFuture = false) {
  const length = await roundLengthMs(tx, number);
  let start = from.getTime();
  const now = Date.now();
  // If the site sat idle for several periods, skip ahead but stay on the same schedule.
  if (start + length <= now) start += Math.floor((now - start) / length) * length;
  if (!allowFuture && start > now) start = now;
  const [r] = await tx<Round[]>`
    insert into rounds (number, starts_at, ends_at)
    values (${number}, ${new Date(start)}, ${new Date(start + length)})
    returning *`;
  return r;
}

export type Eliminated = { code: string; round: number; at: Date; votes: number };

export async function eliminatedCounties(): Promise<Eliminated[]> {
  return sql<Eliminated[]>`
    select r.eliminated_county as code, r.number as round, r.closed_at as at,
      (select count(*)::int from votes v where v.round_id = r.id and v.target_county = r.eliminated_county) as votes
    from rounds r where r.eliminated_county is not null
    order by r.number desc`;
}

// ---------------------------------------------------------------------------
// Voting
// ---------------------------------------------------------------------------

export type MyVote = { target: string; home: string; commentId: string | null };

export async function myVote(roundId: number, voterHash: string | null): Promise<MyVote | null> {
  if (!voterHash) return null;
  const [v] = await sql<MyVote[]>`
    select v.target_county as target, v.home_county as home, c.id::text as "commentId"
    from votes v left join comments c on c.vote_id = v.id
    where v.round_id = ${roundId} and v.voter_hash = ${voterHash}`;
  return v ?? null;
}

/** Home county this browser declared on its first vote (fixed afterwards). */
export async function myHome(voterHash: string | null): Promise<string | null> {
  if (!voterHash) return null;
  const [v] = await sql<{ home: string }[]>`select home_county as home from voters where voter_hash = ${voterHash}`;
  return v?.home ?? null;
}

/** Validates and filters a comment: rejects links, slurs and personal data; masks swear words. */
export function cleanComment(raw: unknown): { body: string; masked: boolean } {
  if (raw == null) return { body: "", masked: false };
  if (typeof raw !== "string") throw new GameError("Comentariu invalid.");
  const body = raw.replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, "").replace(/\s+/g, " ").trim();
  if (body.length > COMMENT_MAX) throw new GameError(`Comentariul poate avea cel mult ${COMMENT_MAX} de caractere.`);
  if (/(https?:\/\/|www\.)/i.test(body)) throw new GameError("Linkurile nu sunt permise în comentarii.");
  if (!body) return { body: "", masked: false };
  const m = moderateComment(body);
  if (!m.ok && m.reason === "personal") {
    throw new GameError("Comentariile nu pot conține numere de telefon, adrese de email sau CNP-uri.");
  }
  if (!m.ok) {
    throw new GameError("Comentariul conține un cuvânt jignitor la adresa unui grup de oameni. Reformulează, te rog.");
  }
  return { body: m.text, masked: m.masked };
}

export async function castVote(input: {
  target: unknown;
  home: unknown;
  comment: unknown;
  voterHash: string;
  ipHash: string;
}): Promise<{ round: number; home: string; nick: string; masked: boolean }> {
  const target = String(input.target || "");
  if (!COUNTY_BY_CODE[target]) throw new GameError("Alege un județ valid.");
  const { body, masked } = cleanComment(input.comment);

  // The home county is chosen once per browser and then stays fixed.
  const savedHome = await myHome(input.voterHash);
  const home = savedHome ?? String(input.home || "");
  if (!COUNTY_BY_CODE[home]) throw new GameError("Alege județul tău de domiciliu.");

  const round = await currentRound();
  if (!round) throw new GameError("Jocul s-a încheiat. Mulțumim că ai votat!", 409);
  if (round.starts_at.getTime() > Date.now()) throw new GameError("Runda nu a început încă.", 409);

  const eliminated = new Set((await eliminatedCounties()).map((e) => e.code));
  if (eliminated.has(target)) throw new GameError(`${COUNTY_BY_CODE[target].name} a fost deja eliminat.`);

  await sql.begin(async (tx) => {
    // Serialize votes from the same IP so the cap can't be raced.
    await tx`select pg_advisory_xact_lock(hashtext(${round.id + ":" + input.ipHash}))`;

    const [already] = await tx`
      select 1 from votes where round_id = ${round.id} and voter_hash = ${input.voterHash}`;
    if (already) throw new GameError("Ai votat deja în această rundă. Revino la runda următoare!", 409);

    const [{ n }] = await tx<{ n: number }[]>`
      select count(*)::int as n from votes where round_id = ${round.id} and ip_hash = ${input.ipHash}`;
    if (n >= VOTES_PER_IP) {
      throw new GameError("Din rețeaua ta s-au strâns deja prea multe voturi în runda asta. Revino la runda următoare!", 429);
    }

    await tx`
      insert into voters (voter_hash, home_county) values (${input.voterHash}, ${home})
      on conflict (voter_hash) do nothing`;

    // Insert only while the round is still open, so a late vote can't land in a closed round.
    const [vote] = await tx<{ id: string }[]>`
      insert into votes (round_id, target_county, home_county, voter_hash, ip_hash)
      select ${round.id}, ${target}, ${home}, ${input.voterHash}, ${input.ipHash}
      where exists (select 1 from rounds where id = ${round.id} and closed_at is null and ends_at > now())
      on conflict (round_id, voter_hash) do nothing
      returning id::text`;
    if (!vote) throw new GameError("Runda tocmai s-a încheiat. Reîncarcă pagina și votează în runda nouă.", 409);
    if (body) {
      await tx`
        insert into comments (vote_id, round_id, target_county, body)
        values (${vote.id}, ${round.id}, ${target}, ${body})`;
    }
  });
  return { round: round.number, home, nick: nicknameFor(input.voterHash), masked };
}

// ---------------------------------------------------------------------------
// Comments
// ---------------------------------------------------------------------------

export type CommentRow = {
  id: string;
  body: string;
  laughs: number;
  created_at: Date;
  target: string;
  home: string;
  round: number;
  laughed: boolean;
  mine: boolean;
  canLaugh: boolean; // the viewer voted in this comment's round
  nick: string; // author's nickname, e.g. "Ursu 417"
};

export async function listComments(opts: {
  roundId: number | null; // null = all rounds
  county?: string | null;
  sort: "funny" | "new";
  limit?: number;
  offset?: number;
  voterHash: string | null;
}): Promise<{ items: CommentRow[]; total: number }> {
  const viewer = opts.voterHash ?? "";
  const limit = Math.min(Math.max(opts.limit ?? 20, 1), 50);
  const offset = Math.max(opts.offset ?? 0, 0);
  const county = opts.county && COUNTY_BY_CODE[opts.county] ? opts.county : null;
  const where = sql`
    where not c.hidden
    ${opts.roundId != null ? sql`and c.round_id = ${opts.roundId}` : sql``}
    ${county ? sql`and c.target_county = ${county}` : sql``}`;
  const order = opts.sort === "new" ? sql`c.id desc` : sql`c.laughs desc, c.id desc`;

  const rows = await sql<(Omit<CommentRow, "nick"> & { author: string })[]>`
    select c.id::text as id, c.body, c.laughs, c.created_at, c.target_county as target,
      v.home_county as home, r.number as round, v.voter_hash as author,
      exists (select 1 from laughs l where l.comment_id = c.id and l.voter_hash = ${viewer}) as laughed,
      (v.voter_hash = ${viewer}) as mine,
      exists (select 1 from votes mv where mv.round_id = c.round_id and mv.voter_hash = ${viewer}) as "canLaugh"
    from comments c
    join votes v on v.id = c.vote_id
    join rounds r on r.id = c.round_id
    ${where}
    order by ${order}
    limit ${limit} offset ${offset}`;
  const [{ total }] = await sql<{ total: number }[]>`
    select count(*)::int as total from comments c ${where}`;
  // Replace the author's voter hash with their nickname: the hash never leaves the server.
  // Masking on display too covers comments saved before the filter existed.
  const items: CommentRow[] = rows.map(({ author, ...c }) => ({ ...c, body: maskForDisplay(c.body), nick: nicknameFor(author) }));
  return { items, total };
}

/** How many laughs this voter has left for the comments of one round. */
export async function laughsLeft(roundId: number, voterHash: string | null, tx: Tx = sql): Promise<number> {
  if (!voterHash) return LAUGHS_PER_ROUND;
  const [{ used }] = await tx<{ used: number }[]>`
    select count(*)::int as used from laughs l join comments c on c.id = l.comment_id
    where c.round_id = ${roundId} and l.voter_hash = ${voterHash}`;
  return Math.max(0, LAUGHS_PER_ROUND - used);
}

/**
 * Toggle a laugh. One per browser per comment, LAUGHS_PER_ROUND per browser per round
 * (taking one back frees it), a loose per-IP cap, and never on your own comment.
 */
export async function toggleLaugh(commentId: string, voterHash: string, ipHash: string) {
  if (!/^\d+$/.test(commentId)) throw new GameError("Comentariu inexistent.", 404);
  return sql.begin(async (tx) => {
    // One laugh request per voter at a time, so the per-round budget can't be raced.
    await tx`select pg_advisory_xact_lock(hashtext(${"laugh:" + voterHash}))`;
    const [c] = await tx<{ id: string; owner: string; round_id: number; round: number }[]>`
      select c.id::text, v.voter_hash as owner, c.round_id, r.number as round
      from comments c join votes v on v.id = c.vote_id join rounds r on r.id = c.round_id
      where c.id = ${commentId} and not c.hidden for update of c`;
    if (!c) throw new GameError("Comentariu inexistent.", 404);
    if (c.owner === voterHash) throw new GameError("Nu poți râde la propriul comentariu. 😄", 403);

    // Only people who voted in a round can rate that round's comments.
    const [voted] = await tx`
      select 1 from votes where round_id = ${c.round_id} and voter_hash = ${voterHash}`;
    if (!voted) throw new GameError(`Votează și tu în runda ${c.round} ca să poți râde la comentarii. 🗳️`, 403);

    const removed = await tx`
      delete from laughs where comment_id = ${commentId} and voter_hash = ${voterHash} returning 1`;
    if (removed.length === 0) {
      const [{ n }] = await tx<{ n: number }[]>`
        select count(*)::int as n from laughs where comment_id = ${commentId} and ip_hash = ${ipHash}`;
      if (n >= LAUGHS_PER_IP) throw new GameError("Prea multe râsete din rețeaua ta la acest comentariu.", 429);
      if ((await laughsLeft(c.round_id, voterHash, tx)) <= 0) {
        throw new GameError(
          `Ai folosit toate cele ${LAUGHS_PER_ROUND} râsete din runda ${c.round}. Retrage unul ca să râzi la alt comentariu.`,
          403
        );
      }
      await tx`insert into laughs (comment_id, voter_hash, ip_hash) values (${commentId}, ${voterHash}, ${ipHash})`;
    }
    const [row] = await tx<{ laughs: number }[]>`
      update comments set laughs = greatest(0, laughs + ${removed.length ? -1 : 1})
      where id = ${commentId} returning laughs`;
    return {
      laughs: row.laughs,
      laughed: removed.length === 0,
      round: c.round,
      left: await laughsLeft(c.round_id, voterHash, tx),
    };
  });
}

export async function hideComment(commentId: string) {
  await sql`update comments set hidden = true, hidden_reason = 'ascuns de moderator' where id = ${commentId}`;
}

// ---------------------------------------------------------------------------
// Results
// ---------------------------------------------------------------------------

export type Results = {
  total: number;
  byTarget: { code: string; votes: number }[];
  byHome: { home: string; voters: number; targets: { code: string; votes: number }[] }[];
};

export async function roundResults(roundId: number): Promise<Results> {
  const [byTarget, pairs] = await Promise.all([
    sql<{ code: string; votes: number }[]>`
      select target_county as code, count(*)::int as votes from votes
      where round_id = ${roundId} group by target_county order by votes desc, code`,
    sql<{ home: string; code: string; votes: number }[]>`
      select home_county as home, target_county as code, count(*)::int as votes from votes
      where round_id = ${roundId} group by home_county, target_county`,
  ]);

  const homes = new Map<string, { home: string; voters: number; targets: { code: string; votes: number }[] }>();
  for (const p of pairs) {
    const h = homes.get(p.home) ?? { home: p.home, voters: 0, targets: [] };
    h.voters += p.votes;
    h.targets.push({ code: p.code, votes: p.votes });
    homes.set(p.home, h);
  }
  const byHome = [...homes.values()]
    .map((h) => ({ ...h, targets: h.targets.sort((a, b) => b.votes - a.votes) }))
    .sort((a, b) => b.voters - a.voters);

  return {
    total: byTarget.reduce((s, r) => s + r.votes, 0),
    byTarget: [...byTarget],
    byHome,
  };
}

/**
 * What may be shown while a round is still open: how many people voted and from where,
 * but never which counties they voted for. Targets are revealed when the round closes.
 */
export type LiveSummary = {
  total: number;
  byHome: { home: string; voters: number }[];
};

export async function liveSummary(roundId: number): Promise<LiveSummary> {
  const byHome = await sql<{ home: string; voters: number }[]>`
    select home_county as home, count(*)::int as voters from votes
    where round_id = ${roundId} group by home_county order by voters desc, home`;
  return { total: byHome.reduce((s, h) => s + h.voters, 0), byHome: [...byHome] };
}

/** The most recently finished round (null before round 1 has ended). */
export async function lastClosedRound(): Promise<Round | null> {
  const [r] = await sql<Round[]>`
    select * from rounds where closed_at is not null order by number desc limit 1`;
  return r ?? null;
}

/**
 * For every finished round that eliminated a county: which home counties cast the most votes
 * against it. Only closed rounds are included, so nothing leaks while a round is open.
 */
export async function eliminators(): Promise<Record<number, { home: string; votes: number }[]>> {
  const rows = await sql<{ round: number; home: string; votes: number }[]>`
    select r.number as round, v.home_county as home, count(*)::int as votes
    from rounds r
    join votes v on v.round_id = r.id and v.target_county = r.eliminated_county
    where r.eliminated_county is not null and r.closed_at is not null
    group by r.number, v.home_county`;
  const out: Record<number, { home: string; votes: number }[]> = {};
  for (const r of rows) (out[r.round] ??= []).push({ home: r.home, votes: r.votes });
  for (const list of Object.values(out)) list.sort((a, b) => b.votes - a.votes || a.home.localeCompare(b.home));
  return out;
}

/** Top comment (most laughs) for each eliminated county, from the round that eliminated it. */
export async function bestEliminationComments(): Promise<Record<string, { body: string; nick: string }>> {
  const rows = await sql<{ code: string; body: string; author: string }[]>`
    select distinct on (r.id) r.eliminated_county as code, c.body, v.voter_hash as author
    from rounds r
    join comments c on c.round_id = r.id and c.target_county = r.eliminated_county
    join votes v on v.id = c.vote_id
    where r.eliminated_county is not null and not c.hidden
    order by r.id, c.laughs desc, c.id`;
  return Object.fromEntries(rows.map((r) => [r.code, { body: maskForDisplay(r.body), nick: nicknameFor(r.author) }]));
}

// ---------------------------------------------------------------------------
// Reports and moderation (EU Digital Services Act: "notice and action")
// ---------------------------------------------------------------------------

export const REPORT_REASONS: Record<string, string> = {
  insulte: "Insulte sau hărțuire",
  ura: "Ură sau discriminare față de un grup de oameni",
  amenintari: "Amenințări sau violență",
  date: "Date personale despre cineva",
  spam: "Spam sau reclamă",
  altceva: "Altceva ilegal sau nepotrivit",
};

/** Reports from different voters that hide a comment automatically until a moderator looks at it. */
const REPORTS_TO_HIDE = Math.max(2, Number(process.env.REPORTS_TO_HIDE || 5));

export async function reportComment(input: { commentId: string; voterHash: string; reason: unknown; details: unknown }) {
  if (!/^\d+$/.test(input.commentId)) throw new GameError("Comentariu inexistent.", 404);
  const reason = String(input.reason || "");
  if (!REPORT_REASONS[reason]) throw new GameError("Alege motivul raportării.");
  const details = typeof input.details === "string" ? input.details.replace(/\s+/g, " ").trim().slice(0, 500) : "";

  return sql.begin(async (tx) => {
    const [c] = await tx<{ owner: string; hidden: boolean }[]>`
      select v.voter_hash as owner, c.hidden from comments c join votes v on v.id = c.vote_id
      where c.id = ${input.commentId} for update of c`;
    if (!c) throw new GameError("Comentariu inexistent.", 404);
    if (c.owner === input.voterHash) throw new GameError("Nu îți poți raporta propriul comentariu.", 403);

    const [{ recent }] = await tx<{ recent: number }[]>`
      select count(*)::int as recent from reports
      where voter_hash = ${input.voterHash} and created_at > now() - interval '1 day'`;
    if (recent >= 20) throw new GameError("Ai trimis multe raportări azi. Încearcă mâine.", 429);

    const added = await tx`
      insert into reports (comment_id, voter_hash, reason, details)
      values (${input.commentId}, ${input.voterHash}, ${reason}, ${details})
      on conflict (comment_id, voter_hash) do nothing returning 1`;
    if (added.length === 0) throw new GameError("Ai raportat deja acest comentariu. Mulțumim!", 409);

    const [{ n }] = await tx<{ n: number }[]>`
      select count(*)::int as n from reports where comment_id = ${input.commentId} and status <> 'dismissed'`;
    let autoHidden = false;
    if (!c.hidden && n >= REPORTS_TO_HIDE) {
      await tx`
        update comments set hidden = true, hidden_reason = ${`ascuns automat după ${n} raportări`}
        where id = ${input.commentId}`;
      autoHidden = true;
    }
    return { ok: true, autoHidden };
  });
}

export type ReportedComment = {
  id: string;
  body: string;
  nick: string;
  target: string;
  round: number;
  hidden: boolean;
  hiddenReason: string | null;
  reports: number;
  reasons: string[];
  details: string[];
  lastReport: Date;
};

/** Comments with open reports, most reported first (for the moderation page). */
export async function openReports(): Promise<ReportedComment[]> {
  const rows = await sql<(Omit<ReportedComment, "nick"> & { author: string })[]>`
    select c.id::text as id, c.body, c.target_county as target, r.number as round, c.hidden,
      c.hidden_reason as "hiddenReason", v.voter_hash as author,
      count(rp.*)::int as reports,
      array_agg(distinct rp.reason) as reasons,
      array_remove(array_agg(rp.details), '') as details,
      max(rp.created_at) as "lastReport"
    from reports rp
    join comments c on c.id = rp.comment_id
    join votes v on v.id = c.vote_id
    join rounds r on r.id = c.round_id
    where rp.status = 'open'
    group by c.id, r.number, v.voter_hash
    order by reports desc, "lastReport" desc
    limit 200`;
  return rows.map(({ author, ...r }) => ({ ...r, nick: nicknameFor(author) }));
}

/** Moderator decision on a reported comment. */
export async function moderate(commentId: string, action: "hide" | "dismiss" | "restore") {
  if (!/^\d+$/.test(commentId)) throw new GameError("Comentariu inexistent.", 404);
  await sql.begin(async (tx) => {
    if (action === "hide") {
      await tx`update comments set hidden = true, hidden_reason = 'ascuns de moderator' where id = ${commentId}`;
      await tx`update reports set status = 'actioned' where comment_id = ${commentId} and status = 'open'`;
    } else {
      // dismiss: reports were unfounded; restore: also un-hide an auto-hidden comment
      await tx`update comments set hidden = false, hidden_reason = null where id = ${commentId}`;
      await tx`update reports set status = 'dismissed' where comment_id = ${commentId} and status = 'open'`;
    }
  });
}

import { after } from "next/server";
import { sql } from "./db";
import { COUNTIES, countyName, countySlug } from "./counties";
import { maskForDisplay } from "./moderation";
import { nicknameFor } from "./nickname";
import { siteUrl } from "./site";
import { plural } from "./format";

/**
 * Automatic Facebook posts when a round ends.
 *
 * Needs two environment variables (see README → "Postări automate pe Facebook"):
 *   FACEBOOK_PAGE_ID     – the numeric id of the page
 *   FACEBOOK_PAGE_TOKEN  – a long-lived Page access token with pages_manage_posts
 * Without them nothing is posted.
 */
// FACEBOOK_GRAPH_BASE only exists for local testing against a fake server.
const GRAPH = `${process.env.FACEBOOK_GRAPH_BASE || "https://graph.facebook.com"}/${process.env.FACEBOOK_GRAPH_VERSION || "v23.0"}`;
const MAX_ATTEMPTS = 3;
/** Only rounds that closed recently are posted automatically (so old rounds never get posted by surprise). */
const AUTO_WINDOW_HOURS = 12;

export function facebookConfigured() {
  return Boolean(process.env.FACEBOOK_PAGE_ID?.trim() && process.env.FACEBOOK_PAGE_TOKEN?.trim());
}

type ClosedRound = {
  id: number;
  number: number;
  eliminated_county: string | null;
  total_votes: number | null;
  tie_counties: string[] | null;
  tie_break: "laughs" | "first" | null;
  tie_votes: number | null;
  tie_laughs: number | null;
};

/** Builds the text and link of the post for a closed round. Returns null for a round nobody voted in. */
export async function roundPost(roundId: number): Promise<{ message: string; link: string } | null> {
  const [r] = await sql<ClosedRound[]>`
    select id, number, eliminated_county, total_votes, tie_counties, tie_break, tie_votes, tie_laughs
    from rounds where id = ${roundId} and closed_at is not null`;
  if (!r || !r.eliminated_county) return null;

  const code = r.eliminated_county;
  const name = countyName(code);
  const [{ votes }] = await sql<{ votes: number }[]>`
    select count(*)::int as votes from votes where round_id = ${r.id} and target_county = ${code}`;
  const [{ out }] = await sql<{ out: number }[]>`
    select count(*)::int as out from rounds where eliminated_county is not null and number <= ${r.number}`;
  const left = COUNTIES.length - out;
  const [best] = await sql<{ body: string; author: string; laughs: number }[]>`
    select c.body, v.voter_hash as author, c.laughs
    from comments c join votes v on v.id = c.vote_id
    where c.round_id = ${r.id} and c.target_county = ${code} and not c.hidden and c.laughs > 0
    order by c.laughs desc, c.id limit 1`;

  const site = siteUrl();
  const lines: string[] = [];
  lines.push(`🚫 Runda ${r.number} s-a încheiat: ${name} iese din joc!`);
  const total = r.total_votes ?? votes;
  lines.push(votes === total ? `${plural(votes, "vot", "voturi")}, toate pentru ${name}.` : `${votes} din ${plural(total, "vot", "voturi")}.`);
  if (r.tie_counties && r.tie_counties.length > 1) {
    const others = r.tie_counties.filter((c) => c !== code).map(countyName).join(", ");
    lines.push(
      r.tie_break === "laughs"
        ? `⚖️ Egalitate cu ${others}. A decis motivul mai amuzant (${r.tie_laughs ?? 0} 😆).`
        : `⚖️ Egalitate cu ${others}. A ieșit cine a ajuns primul la ${plural(r.tie_votes ?? votes, "vot", "voturi")}.`,
    );
  }
  if (best) {
    lines.push("");
    lines.push(`😆 Cel mai amuzant motiv: „${maskForDisplay(best.body)}” – ${nicknameFor(best.author)}`);
  }
  lines.push("");
  if (left <= 1) {
    const remaining = await sql<{ code: string }[]>`select eliminated_county as code from rounds where eliminated_county is not null`;
    const gone = new Set(remaining.map((x) => x.code));
    const winner = COUNTIES.find((c) => !gone.has(c.code));
    lines.push(`🏆 Jocul s-a terminat! Ultimul județ rămas: ${winner ? winner.name : "?"}. Felicitări!`);
  } else {
    lines.push(`Mai rămân ${plural(left, "județ", "județe")}. Runda ${r.number + 1} a început: tu pe cine scoți?`);
    lines.push(`👉 ${site.replace(/^https?:\/\//, "")}`);
  }
  return { message: lines.join("\n"), link: `${site}/judet/${countySlug(code)}` };
}

async function publish(message: string, link: string): Promise<string> {
  const res = await fetch(`${GRAPH}/${process.env.FACEBOOK_PAGE_ID!.trim()}/feed`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ message, link, access_token: process.env.FACEBOOK_PAGE_TOKEN!.trim() }),
    signal: AbortSignal.timeout(15_000),
  });
  const data = (await res.json().catch(() => ({}))) as { id?: string; error?: { message?: string; code?: number } };
  if (!res.ok || !data.id) {
    throw new Error(data.error?.message ? `${data.error.message} (cod ${data.error.code ?? res.status})` : `HTTP ${res.status}`);
  }
  return data.id;
}

/** Posts one round. Claims it first so two requests can never post the same round twice. */
async function postRound(roundId: number, force: boolean): Promise<{ ok: boolean; error?: string; postId?: string }> {
  const [claimed] = force
    ? await sql<{ id: number }[]>`
        update rounds set fb_attempts = 1, fb_error = null, fb_claimed_at = now()
        where id = ${roundId} and fb_post_id is null
          and (fb_claimed_at is null or fb_claimed_at < now() - interval '2 minutes')
        returning id`
    : await sql<{ id: number }[]>`
        update rounds set fb_attempts = fb_attempts + 1, fb_claimed_at = now()
        where id = ${roundId} and fb_post_id is null and fb_attempts < ${MAX_ATTEMPTS}
          and (fb_claimed_at is null or fb_claimed_at < now() - interval '2 minutes')
        returning id`;
  if (!claimed) return { ok: false, error: "Runda e deja postată sau se postează chiar acum." };
  try {
    const post = await roundPost(roundId);
    if (!post) {
      await sql`update rounds set fb_error = 'Nimic de postat (nimeni n-a votat).', fb_claimed_at = null where id = ${roundId}`;
      return { ok: false, error: "Nimic de postat: nimeni n-a votat în runda asta." };
    }
    const postId = await publish(post.message, post.link);
    await sql`update rounds set fb_post_id = ${postId}, fb_posted_at = now(), fb_error = null, fb_claimed_at = null where id = ${roundId}`;
    return { ok: true, postId };
  } catch (e) {
    const error = e instanceof Error ? e.message : String(e);
    console.error("[facebook] posting round failed:", error);
    await sql`update rounds set fb_error = ${error.slice(0, 500)}, fb_claimed_at = null where id = ${roundId}`;
    return { ok: false, error };
  }
}

/** Posts every recently closed round that hasn't been posted yet. Safe to call often. */
export async function publishPendingRoundPosts() {
  if (!facebookConfigured()) return;
  const pending = await sql<{ id: number }[]>`
    select id from rounds
    where closed_at is not null and eliminated_county is not null and fb_post_id is null
      and fb_attempts < ${MAX_ATTEMPTS}
      and closed_at > now() - make_interval(hours => ${AUTO_WINDOW_HOURS})
    order by number limit 3`;
  for (const p of pending) await postRound(p.id, false);
}

/** Admin: post (or re-try) a specific round now, whatever its age. */
export async function postRoundNow(roundNumber: number) {
  if (!facebookConfigured()) return { ok: false, error: "Lipsesc FACEBOOK_PAGE_ID și FACEBOOK_PAGE_TOKEN în Vercel." };
  const [r] = await sql<{ id: number }[]>`select id from rounds where number = ${roundNumber} and closed_at is not null`;
  if (!r) return { ok: false, error: "Runda nu există sau nu s-a încheiat încă." };
  return postRound(r.id, true);
}

/** Runs the posting after the response is sent, so visitors never wait for Facebook. */
export function schedulePendingRoundPosts() {
  if (!facebookConfigured()) return;
  const run = () => publishPendingRoundPosts().catch((e) => console.error("[facebook]", e));
  try {
    after(run);
  } catch {
    void run(); // outside a request (scripts): just run it
  }
}

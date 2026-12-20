import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import RomaniaMap from "@/components/RomaniaMap";
import ShareButtons from "@/components/ShareButtons";
import { Bulb } from "@/components/Icons";
import { bestEliminationComments, currentRound, eliminatedCounties, eliminators, listComments } from "@/lib/game";
import { codeFromSlug, COUNTIES, COUNTIES_SORTED, COUNTY_BY_CODE, countyName, countySlug } from "@/lib/counties";
import { num, pct, plural } from "@/lib/format";
import { siteUrl } from "@/lib/site";

export const dynamic = "force-dynamic";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const code = codeFromSlug((await params).slug);
  if (!code) return {};
  const name = countyName(code);
  const out = (await eliminatedCounties()).find((e) => e.code === code);
  const title = out ? `${name} a fost eliminat – Ultimul Județ` : `Salvați ${name}! – Ultimul Județ`;
  const description = out
    ? `${name} a ieșit din joc în runda ${out.round}. Vezi cine l-a eliminat și cele mai amuzante motive.`
    : `${name} e încă pe hartă. Votează în fiecare zi ce județ iese din joc. Ultimul rămas câștigă.`;
  return {
    title,
    description,
    alternates: { canonical: `${siteUrl()}/judet/${countySlug(code)}` },
    openGraph: { title, description, locale: "ro_RO", url: `${siteUrl()}/judet/${countySlug(code)}` },
  };
}

export default async function CountyPage({ params }: { params: Params }) {
  const { slug } = await params;
  const code = codeFromSlug(slug);
  if (!code) notFound();
  const county = COUNTY_BY_CODE[code];

  const [round, eliminated, byWho, best] = await Promise.all([
    currentRound(),
    eliminatedCounties(),
    eliminators(),
    bestEliminationComments(),
  ]);
  const gone = new Set(eliminated.map((e) => e.code));
  const out = eliminated.find((e) => e.code === code) ?? null;
  const remaining = COUNTIES.length - gone.size;
  const winner = !out && remaining === 1;
  const comments = round && !out ? (await listComments({ roundId: round.id, county: code, sort: "funny", limit: 1, voterHash: null })).total : 0;
  const who = out ? byWho[out.round] ?? [] : [];
  const whoTotal = who.reduce((s, w) => s + w.votes, 0);
  const path = `/judet/${countySlug(code)}`;

  return (
    <>
      <Header round={round?.number ?? null} gameOver={!round} />
      <div className="county-grid">
        <section className="card county-card">
          <span className={"status-pill " + (out ? "out" : "in")}>
            {out ? `Eliminat în runda ${out.round}` : winner ? "🏆 Câștigător" : "Încă în joc"}
          </span>
          <h1 className="county-name">{county.name}</h1>
          <p className="county-tag">{county.tagline}</p>

          {out ? (
            <>
              <p className="county-lead">
                {county.name} a ieșit din joc în runda {out.round}, cu {plural(out.votes, "vot", "voturi")} împotrivă.
              </p>
              {best[code] && (
                <blockquote className="county-quote">
                  „{best[code].body}” <cite>– {best[code].nick}</cite>
                </blockquote>
              )}
              {who.length > 0 && (
                <>
                  <h3 className="county-sub">Cine l-a eliminat</h3>
                  <div className="mini county-who">
                    {who.slice(0, 5).map((w) => (
                      <FragmentWho key={w.home} name={countyName(w.home)} votes={w.votes} total={whoTotal} self={w.home === code} />
                    ))}
                  </div>
                </>
              )}
              <ShareButtons
                text={`${county.name} a fost eliminat din Ultimul Județ în runda ${out.round} 😢 Vezi cine l-a scos din joc:`}
                path={path}
              />
            </>
          ) : winner ? (
            <>
              <p className="county-lead">A rămas ultimul pe hartă. Felicitări, {county.name}!</p>
              <ShareButtons text={`${county.name} a câștigat Ultimul Județ! 🏆`} path={path} />
            </>
          ) : (
            <>
              <p className="county-lead">
                {county.name} a rezistat {plural(eliminated.length, "rundă", "runde")} și e încă pe hartă.
                {round && comments > 0 && <> În runda asta, {plural(comments, "om a", "oameni au")} lăsat deja un motiv ca să-l elimine.</>}
                {" "}Fiecare vot pentru alt județ îl ține în joc.
              </p>
              <div className="row-btns county-actions">
                <Link href="/" className="btn">Votează alt județ</Link>
                <Link href={`/comentarii?judet=${code}`} className="btn btn-ghost">Ce zic alții despre {county.name}</Link>
              </div>
              <ShareButtons
                text={`Salvați ${county.name}! 😱 E încă în joc în Ultimul Județ. Intră și votează alt județ:`}
                path={path}
                label="Cheamă-ți prietenii să-l salveze"
              />
            </>
          )}
        </section>

        <aside className="side">
          <section className="card map-card">
            <RomaniaMap eliminated={gone} selected={code} />
          </section>
          <section className="card fact-card">
            <Bulb size={54} />
            <div>
              <h3>Știai că?</h3>
              <p>{county.fact}</p>
            </div>
          </section>
        </aside>
      </div>

      <section className="card home-section">
        <h2>Toate județele</h2>
        <div className="county-links">
          {COUNTIES_SORTED.map((c) => (
            <Link key={c.code} href={`/judet/${countySlug(c.code)}`} className={"county-link" + (gone.has(c.code) ? " gone" : "") + (c.code === code ? " current" : "")}>
              {c.name}
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}

function FragmentWho({ name, votes, total, self }: { name: string; votes: number; total: number; self: boolean }) {
  return (
    <>
      <span>
        {name}
        {self && <em className="muted"> (chiar ei înșiși!)</em>}
      </span>
      <span className="muted">{num(votes)} · {pct(votes, total)}</span>
      <div className="mini-bar"><i style={{ width: `${(votes / Math.max(total, 1)) * 100}%` }} /></div>
    </>
  );
}

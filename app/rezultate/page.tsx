import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/Header";
import AutoRefresh from "@/components/AutoRefresh";
import RankList from "@/components/RankList";
import { CountyShape } from "@/components/RomaniaMap";
import {
  bestEliminationComments, currentRound, eliminatedCounties, eliminators, lastClosedRound, liveSummary, myVote, roundResults,
} from "@/lib/game";
import Countdown from "@/components/Countdown";
import ShareButtons from "@/components/ShareButtons";
import TieNote from "@/components/TieNote";
import { readIdentity } from "@/lib/identity";
import { countyName, countySlug, COUNTY_BY_CODE, COUNTIES } from "@/lib/counties";
import { num, pct, plural } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Rezultate – Ultimul Județ",
  description: "Ce județe au ieșit din joc, cine le-a eliminat și cu ce motive. Rezultatele fiecărei runde din Ultimul Județ.",
  alternates: { canonical: "/rezultate" },
};

export default async function ResultsPage() {
  const { voterHash } = await readIdentity();
  const round = await currentRound();
  const prev = await lastClosedRound();
  const [live, prevResults, eliminated, best, mine, prevMine, byWho] = await Promise.all([
    round ? liveSummary(round.id) : null,
    prev ? roundResults(prev.id) : null,
    eliminatedCounties(),
    bestEliminationComments(),
    round ? myVote(round.id, voterHash) : null,
    prev ? myVote(prev.id, voterHash) : null,
    eliminators(),
  ]);
  const lastOut = prev?.eliminated_county ? { code: prev.eliminated_county, round: prev.number, list: byWho[prev.number] ?? [] } : null;
  const survivor = !round ? Object.keys(COUNTY_BY_CODE).find((c) => !eliminated.some((e) => e.code === c)) : null;
  const started = round ? round.starts_at.getTime() <= Date.now() : false;

  return (
    <>
      <Header round={round?.number ?? null} gameOver={!round} />
      {survivor && (
        <div className="banner banner-win">
          <span className="display">🏆 {countyName(survivor)} a rămas ultimul în joc!</span>
        </div>
      )}

      <div className="results-grid">
        <section className="card">
          <h1 className="results-h1">Voturi pe județe</h1>
          {round && (
            <div className="locked-box">
              <div className="locked-title display-sm">🔒 Voturile rundei {round.number} sunt secrete până la final</div>
              {started && (
                <>
                  <span className="muted">Se dezvăluie în</span>
                  <Countdown to={round.ends_at.toISOString()} serverNow={new Date().toISOString()} />
                </>
              )}
              <p>
                <b>{plural(live!.total, "vot", "voturi")}</b> până acum.
                {mine && <> Tu ai votat: <b>{countyName(mine.target)}</b>.</>}
              </p>
            </div>
          )}

          {prev && prevResults ? (
            <>
              <h3 className="prev-title">Runda {prev.number} · rezultat final</h3>
              <p className="sub" style={{ marginBottom: 18 }}>
                {prev.eliminated_county ? <>A ieșit din joc: <b>{countyName(prev.eliminated_county)}</b> · </> : "Nimeni nu a fost eliminat · "}
                {plural(prevResults.total, "vot", "voturi")}
              </p>
              {prev.eliminated_county && prev.tie_counties && prev.tie_counties.length > 1 && (
                <TieNote
                  eliminated={prev.eliminated_county}
                  counties={prev.tie_counties}
                  how={prev.tie_break}
                  votes={prev.tie_votes}
                  laughs={prev.tie_laughs}
                />
              )}
              {prevResults.total > 0 && (
                <RankList rows={prevResults.byTarget} total={prevResults.total} mine={prevMine?.target ?? null} />
              )}
              {prev.eliminated_county && (
                <ShareButtons
                  text={`Runda ${prev.number}: ${countyName(prev.eliminated_county)} a fost eliminat din Ultimul Județ! Au mai rămas ${plural(COUNTIES.length - eliminated.length, "județ", "județe")}. Tu pe cine scoți azi?`}
                  path={`/judet/${countySlug(prev.eliminated_county)}`}
                  label="Distribuie rezultatul"
                />
              )}
            </>
          ) : (
            round && (
              <p className="muted" style={{ marginTop: 18 }}>
                Primul clasament apare la finalul rundei 1.{" "}
                <Link href="/" style={{ color: "var(--red)", fontWeight: 700 }}>Votează acum!</Link>
              </p>
            )
          )}
        </section>

        <section className="card">
          <h2>Județe eliminate</h2>
          <p className="sub">Istoricul complet, de la început.</p>
          {eliminated.length ? (
            <div className="elim-list">
              {eliminated.map((e) => (
                <div className="elim-row" key={e.round}>
                  <CountyShape code={e.code} />
                  <div>
                    <Link href={`/judet/${countySlug(e.code)}`} className="elim-name"><b>{countyName(e.code)}</b></Link>
                    {byWho[e.round]?.length > 0 && (
                      <span className="by">
                        Eliminat mai ales de {byWho[e.round].slice(0, 3).map((w) => countyName(w.home)).join(", ")}
                      </span>
                    )}
                    {best[e.code] && <span className="quote">„{best[e.code].body}” <i>– {best[e.code].nick}</i></span>}
                  </div>
                  <span className="pill" title={plural(e.votes, "vot", "voturi")}>Runda {e.round}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="muted">Niciun județ eliminat încă. Primul iese la finalul rundei 1.</p>
          )}
        </section>
      </div>

      {lastOut && lastOut.list.length > 0 && (
        <section className="card home-section">
          <h2>Cine a eliminat {countyName(lastOut.code)}</h2>
          <p className="sub">
            Județele din care au venit cele mai multe voturi împotriva județului {countyName(lastOut.code)} în runda {lastOut.round}.
          </p>
          <Eliminators list={lastOut.list} target={lastOut.code} />
        </section>
      )}

      {live && live.byHome.length > 0 && (
        <section className="card home-section">
          <h2>De unde votează oamenii</h2>
          <p className="sub">Câți votanți sunt din fiecare județ în runda {round!.number}. Pe cine au votat aflăm la final.</p>
          <div className="home-chips">
            {live.byHome.map((h) => (
              <span className="home-chip" key={h.home}>
                {countyName(h.home)} <b>{num(h.voters)}</b>
              </span>
            ))}
          </div>
        </section>
      )}

      {prev && prevResults && prevResults.byHome.length > 0 && (
        <section className="card home-section">
          <h2>Cum a votat fiecare județ în runda {prev.number}</h2>
          <p className="sub">Câți votanți au fost din fiecare județ și pe cine au vrut să elimine.</p>
          <HomeCards list={prevResults.byHome.slice(0, 12)} />
          {prevResults.byHome.length > 12 && (
            <details className="home-more">
              <summary>Arată toate cele {prevResults.byHome.length} județe</summary>
              <HomeCards list={prevResults.byHome.slice(12)} />
            </details>
          )}
        </section>
      )}
      <AutoRefresh seconds={20} />
    </>
  );
}

function FragmentRow({ name, votes, total, self }: { name: string; votes: number; total: number; self: boolean }) {
  return (
    <>
      <span>
        {name}
        {self && <em className="muted"> (propriul județ!)</em>}
      </span>
      <span className="muted">{num(votes)} · {pct(votes, total)}</span>
      <div className="mini-bar"><i style={{ width: `${(votes / total) * 100}%` }} /></div>
    </>
  );
}

type HomeRow = { home: string; voters: number; targets: { code: string; votes: number }[] };
function HomeCards({ list }: { list: HomeRow[] }) {
  return (
          <div className="home-cards">
            {list.map((h) => (
              <div className="home-card" key={h.home}>
                <header>
                  <b>{countyName(h.home)}</b>
                  <span>{plural(h.voters, "votant", "votanți")}</span>
                </header>
                <div className="mini">
                  {h.targets.slice(0, 3).map((t) => (
                    <FragmentRow key={t.code} name={countyName(t.code)} votes={t.votes} total={h.voters} self={t.code === h.home} />
                  ))}
                  {h.targets.length > 3 && (
                    <span className="muted" style={{ fontSize: 13 }}>+ încă {h.targets.length - 3} județe</span>
                  )}
                </div>
              </div>
            ))}
          </div>
  );
}

function Eliminators({ list, target }: { list: { home: string; votes: number }[]; target: string }) {
  const total = list.reduce((sum, w) => sum + w.votes, 0);
  const max = list[0]?.votes || 1;
  const top = list.slice(0, 8);
  return (
    <>
      <div className="elim-by">
        {top.map((w, i) => (
          <div className="elim-by-row" key={w.home}>
            <span className="elim-by-name">
              <small>{i + 1}.</small> {countyName(w.home)}
              {w.home === target && <em className="muted"> (chiar ei înșiși!)</em>}
            </span>
            <div className="elim-by-track">
              <div className="elim-by-bar" style={{ width: `${Math.max((w.votes / max) * 100, 2)}%` }} />
            </div>
            <span className="elim-by-num">{plural(w.votes, "vot", "voturi")} · {pct(w.votes, total)}</span>
          </div>
        ))}
      </div>
      {list.length > top.length && (
        <p className="muted" style={{ fontSize: 14, margin: "12px 0 0" }}>
          + încă {list.length - top.length} județe, cu {plural(list.slice(top.length).reduce((s, w) => s + w.votes, 0), "vot", "voturi")} în total.
        </p>
      )}
    </>
  );
}

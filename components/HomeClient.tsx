"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { GameState } from "@/lib/state";
import { COUNTIES, COUNTIES_SORTED, COUNTY_BY_CODE, countySlug } from "@/lib/counties";
import RomaniaMap from "./RomaniaMap";
import Countdown from "./Countdown";
import VoteModal from "./VoteModal";
import ShareButtons from "./ShareButtons";
import HowItWorks from "./HowItWorks";
import { GAME_SHARE_TEXT } from "@/lib/share-text";
import { BallotBox, Bulb } from "./Icons";
import { plural } from "@/lib/format";
import { durationText, paceText } from "@/lib/durations";
import { nickEmoji } from "@/lib/animals";
import { pickPrompt } from "@/lib/prompts";

export default function HomeClient({
  state, turnstileSiteKey, networkHome,
}: { state: GameState; turnstileSiteKey: string | null; networkHome: string | null }) {
  const eliminated = useMemo(() => new Set(state.eliminated.map((e) => e.code)), [state.eliminated]);
  const [selected, setSelected] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLElement>(null);

  function pick(code: string) {
    setSelected((s) => (s === code ? null : code));
    // On phones the panel sits below the map: bring it into view.
    if (window.matchMedia("(max-width: 1020px)").matches) {
      setTimeout(() => panel.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    }
  }

  const round = state.round;
  const started = round ? new Date(round.startsAt).getTime() <= new Date(state.serverNow).getTime() : false;
  const county = selected ? COUNTY_BY_CODE[selected] : null;
  const voted = state.myVote;
  const remaining = COUNTIES.length - eliminated.size;
  const canVote = !!round && started && !voted;

  // Round 1 can be longer than the others: say so while it lasts. Uses the round's real length
  // (so it also works when the end was moved by hand in /admin), not just the setting.
  const firstRoundHours = round ? Math.round((Date.parse(round.endsAt) - Date.parse(round.startsAt)) / 3_600_000) : 0;
  const firstRoundNote =
    round?.number === 1 && firstRoundHours > state.roundHours ? (
      <p className="first-round-note">
        🚀 <b>Prima rundă durează mai mult ({durationText(firstRoundHours)})</b>, ca să afle cât mai mulți oameni de
        joc. Apoi urmează {paceText(state.roundHours)}.
      </p>
    ) : null;

  // "Cum se joacă" box: shown until the visitor closes it (or has voted before).
  const [showHow, setShowHow] = useState(false);
  const howRef = useRef<HTMLDivElement>(null);
  function openHow() {
    setShowHow(true);
    // wait for the box to render, then bring it into view
    setTimeout(() => {
      howRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      howRef.current?.focus({ preventScroll: true });
    }, 50);
  }
  useEffect(() => {
    let seen = false;
    try {
      seen = !!localStorage.getItem("seen-intro");
    } catch {}
    if (!seen && !state.myHome && !state.gameOver) setShowHow(true);
  }, [state.myHome, state.gameOver]);
  function closeHow() {
    setShowHow(false);
    try {
      localStorage.setItem("seen-intro", "1");
    } catch {}
  }

  // One random prompt per visit, picked in the browser so auto-refreshes don't change it.
  const [prompt, setPrompt] = useState<string | null>(null);
  useEffect(() => {
    if (canVote && round && !prompt) setPrompt(pickPrompt(round.number, remaining));
  }, [canVote, round, remaining, prompt]);
  const lastOut = state.eliminated[0];
  const fact = county?.fact ?? (lastOut ? `Runda trecută a ieșit din joc ${COUNTY_BY_CODE[lastOut.code]?.name}.` : null);

  return (
    <>
      <h1 className="sr-only">Ultimul Județ – joc în care România votează ce județ iese din joc</h1>
      {state.gameOver && state.survivor && (
        <div className="banner banner-win">
          <span className="display">🏆 {COUNTY_BY_CODE[state.survivor].name} a rămas ultimul în joc!</span>
          <span>Jocul s-a încheiat după {state.eliminated.length} runde. Mulțumim tuturor celor care au votat.</span>
        </div>
      )}

      <div ref={howRef} tabIndex={-1} className="how-anchor">
        {showHow && <HowItWorks daily={state.daily} onClose={closeHow} />}
      </div>

      {canVote && (
        <h2 className={"vote-prompt" + (prompt ? " show" : "")} aria-live="polite">
          {prompt ?? "\u00a0"}
        </h2>
      )}

      <div className="home-grid">
        <section className="card map-card" aria-label="Harta">
          <RomaniaMap
            eliminated={eliminated}
            selected={selected}
            mine={voted?.target}
            onSelect={pick}
          />
          <div className="legend">
            <span><i className="dot in" /> În joc ({remaining})</span>
            <span><i className="dot out" /> Eliminat ({eliminated.size})</span>
            <span><i className="dot sel" /> Selectat</span>
            {voted && <span><i className="dot mine" /> Votul tău</span>}
            {!showHow && !state.gameOver && (
              <button type="button" className="how-link" onClick={openHow}>❓ Cum se joacă?</button>
            )}
          </div>
        </section>

        <aside className="side">
          <section className="card countdown-card" ref={panel}>
            {round && started && (
              <>
                <h3>Runda {round.number} se închide în</h3>
                <Countdown to={round.endsAt} serverNow={state.serverNow} />
                <p className="countdown-note">Atunci iese din joc județul cu cele mai multe voturi.</p>
                {firstRoundNote}
              </>
            )}
            {round && !started && (
              <>
                <h3>Jocul începe în</h3>
                <Countdown to={round.startsAt} serverNow={state.serverNow} />
                {firstRoundNote}
              </>
            )}
            {!round && <h3 style={{ marginBottom: 24 }}>Jocul s-a încheiat.</h3>}
            {round && started && (
              <p className="vote-count">
                🗳️ <b>{plural(state.votesThisRound, "vot", "voturi")}</b>{" "}
                {state.daily ? "azi" : "în runda asta"}
                {state.votesThisRound === 0 && " · fii primul!"}
              </p>
            )}
            <hr className="hr" />

            {voted && (
              <div className="voted-box">
                {state.myNick && (
                  <span className="me-nick">
                    {nickEmoji(state.myNick)} Tu ești <b>{state.myNick}</b>
                  </span>
                )}
                ✅ Ai votat în runda asta: <b>{COUNTY_BY_CODE[voted.target]?.name}</b>.{" "}
                <Link href={`/comentarii?judet=${voted.target}`} style={{ textDecoration: "underline" }}>
                  Vezi ce zic alții
                </Link>
                <ShareButtons
                  text={`Am votat să iasă ${COUNTY_BY_CODE[voted.target]?.name} din joc 😈 Tu pe cine elimini?`}
                  path={`/judet/${countySlug(voted.target)}`}
                  label="Cheamă-ți prietenii"
                />
              </div>
            )}

            {county ? (
              <>
                <div className="selected-label display">Județul selectat:</div>
                <div className="selected-name">{county.name}</div>
                <p className="selected-tag">{county.tagline}</p>
                <Link href={`/judet/${countySlug(county.code)}`} className="county-page-link">
                  Pagina județului {county.name} →
                </Link>
              </>
            ) : (
              <>
                <div className="selected-label display">👆 Apasă pe un județ de pe hartă</div>
                <p className="selected-tag" style={{ marginTop: 8, marginBottom: 0 }}>
                  …pe cel pe care l-ai scoate din joc. Sau alege-l din listă:
                </p>
                <select
                  className="picker"
                  value=""
                  onChange={(e) => setSelected(e.target.value)}
                  aria-label="Alege un județ"
                >
                  <option value="" disabled>Toate județele în joc…</option>
                  {COUNTIES_SORTED.filter((c) => !eliminated.has(c.code)).map((c) => (
                    <option key={c.code} value={c.code}>{c.name}</option>
                  ))}
                </select>
              </>
            )}

            <button
              className="btn"
              disabled={!county || !!voted || !round || !started}
              onClick={() => setOpen(true)}
            >
              <BallotBox size={36} />
              {voted ? "Ai votat deja" : county ? `Scoate ${county.name} din joc` : "Alege un județ"}
            </button>
          </section>

          {fact && (
            <section className="card fact-card">
              <Bulb size={54} />
              <div>
                <h3>Știai că?</h3>
                <p>{fact}</p>
              </div>
            </section>
          )}

          <section className="card invite-card">
            <ShareButtons text={GAME_SHARE_TEXT} path="/" label="📣 Cheamă-ți prietenii la joc" />
          </section>
        </aside>
      </div>

      {open && selected && (
        <VoteModal
          target={selected}
          lockedHome={state.myHome}
          networkHome={networkHome}
          turnstileSiteKey={turnstileSiteKey}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}

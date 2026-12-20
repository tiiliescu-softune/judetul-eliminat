"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { COUNTIES_SORTED, COUNTY_BY_CODE, countySlug } from "@/lib/counties";
import { BallotBox, Close, Info } from "./Icons";
import Turnstile from "./Turnstile";
import ShareButtons from "./ShareButtons";
import { countyAt } from "@/lib/locate";
import { saveVoterToken, voterHeaders } from "@/lib/voter-client";
import { nickEmoji } from "@/lib/animals";

const MAX = 280;

type Props = {
  target: string;
  lockedHome: string | null; // set after this browser's first vote
  networkHome: string | null; // guess from the visitor's IP (Vercel/Cloudflare headers)
  turnstileSiteKey: string | null;
  onClose: () => void;
};

export default function VoteModal({ target, lockedHome, networkHome, turnstileSiteKey, onClose }: Props) {
  const router = useRouter();
  const [comment, setComment] = useState("");
  const [home, setHome] = useState(lockedHome ?? "");
  const [token, setToken] = useState<string | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const [homeSource, setHomeSource] = useState<"saved" | "network" | "gps" | null>(null);
  const [locating, setLocating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [nick, setNick] = useState<string | null>(null);
  const [masked, setMasked] = useState(false);
  const ta = useRef<HTMLTextAreaElement>(null);
  const name = COUNTY_BY_CODE[target]?.name ?? target;

  useEffect(() => {
    if (!lockedHome) {
      let saved = "";
      try {
        saved = localStorage.getItem("home-county") || "";
      } catch {}
      if (saved && COUNTY_BY_CODE[saved]) {
        setHome(saved);
        setHomeSource("saved");
      } else if (networkHome) {
        setHome(networkHome);
        setHomeSource("network");
      }
    }
    ta.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [onClose, lockedHome, networkHome]);

  function chooseHome(code: string, source: "saved" | "gps" | null) {
    setHome(code);
    setHomeSource(source);
    try {
      localStorage.setItem("home-county", code); // remembered even before the vote is sent
    } catch {}
  }

  function locate() {
    if (!navigator.geolocation) return setError("Browserul tău nu poate detecta locația. Alege din listă.");
    setLocating(true);
    setError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        const code = countyAt(pos.coords.latitude, pos.coords.longitude);
        if (code) chooseHome(code, "gps");
        else setError("Nu pari să fii în România acum. Alege județul din listă.");
      },
      () => {
        setLocating(false);
        setError("Nu am putut afla locația (poate ai refuzat accesul). Alege din listă.");
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 }
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!home) return setError("Alege județul tău de domiciliu.");
    if (comment.length > MAX) return setError(`Motivul poate avea cel mult ${MAX} de caractere.`);
    if (turnstileSiteKey && !token) return setError("Așteaptă o clipă verificarea anti-robot, apoi apasă din nou.");
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/vote", {
        method: "POST",
        headers: voterHeaders({ "content-type": "application/json" }),
        body: JSON.stringify({ target, home, comment, turnstileToken: token }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "A apărut o eroare.");
      saveVoterToken(data.voterToken);
      setNick(typeof data.nick === "string" ? data.nick : null);
      setMasked(!!data.masked);
      try {
        localStorage.setItem("home-county", home);
      } catch {}
      setDone(true);
      router.refresh();
    } catch (err) {
      setError((err as Error).message);
      setResetKey((k) => k + 1); // a Turnstile token works only once
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="vote-title">
        <button className="modal-close" onClick={onClose} aria-label="Închide">
          <Close size={30} />
        </button>

        {done ? (
          <>
            <div className="success-emoji" aria-hidden>🗳️</div>
            <h2 id="vote-title" style={{ marginTop: 16 }}>Votul tău a fost înregistrat!</h2>
            <p className="lead">
              Ai votat ca <b>{name}</b> să iasă din joc. Rezultatul se află la finalul rundei.
              {nick && (
                <>
                  <br />
                  Pe site apari ca <b>{nickEmoji(nick)} {nick}</b>. Doar tu știi că ești tu.
                </>
              )}
              {masked && (
                <>
                  <br />
                  Am pus câteva steluțe pe cuvintele mai tari din motivul tău. 😇
                </>
              )}
            </p>
            <div className="row-btns">
              <Link href={`/comentarii?judet=${target}`} className="btn">Vezi comentariile</Link>
              <button className="btn btn-ghost" onClick={onClose}>Închide</button>
            </div>
            <ShareButtons
              text={`Am votat să iasă ${name} din joc 😈 Tu pe cine elimini?`}
              path={`/judet/${countySlug(target)}`}
            />
            <Link href="/sustine" className="tip-link">
              ☕ Ți-a plăcut? Dă și la băiatu&apos; de o ciorbă <span aria-hidden>→</span>
            </Link>
          </>
        ) : (
          <form onSubmit={submit}>
            <h2 id="vote-title">De ce să excludem {name}?</h2>
            <p className="lead">Spune-ne motivul tău. Fii creativ, amuzant sau serios!</p>
            <textarea
              ref={ta}
              className="input"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Opțional, dar cele mai amuzante motive ajung în top…"
              maxLength={MAX + 20}
              aria-label="Motivul tău"
            />
            <div className={"counter" + (comment.length > MAX ? " over" : "")}>
              {comment.length}/{MAX}
            </div>

            <label className="field-label" htmlFor="home">Județul tău de domiciliu</label>
            {lockedHome ? (
              <div className="input locked" id="home">
                {COUNTY_BY_CODE[lockedHome]?.name}
                <span className="muted"> · ales la primul tău vot</span>
              </div>
            ) : (
              <>
                <select id="home" className="input" value={home} onChange={(e) => chooseHome(e.target.value, null)} required>
                  <option value="" disabled>Alege județul…</option>
                  {COUNTIES_SORTED.map((c) => (
                    <option key={c.code} value={c.code}>{c.name}</option>
                  ))}
                </select>
                <div className="home-tools">
                  <button type="button" className="link-btn" onClick={locate} disabled={locating}>
                    📍 {locating ? "Se detectează…" : "Detectează după locația mea"}
                  </button>
                  {homeSource === "network" && <span className="hint">Ghicit după rețeaua ta. Schimbă-l dacă nu e corect.</span>}
                  {homeSource === "gps" && <span className="hint">Detectat după locația ta de acum. Dacă domiciliul e în alt județ, schimbă-l.</span>}
                  {homeSource === "saved" && <span className="hint">Ales data trecută.</span>}
                </div>
                <p className="hint">Alegi o singură dată: după primul vot rămâne fix. Locația nu pleacă din browser.</p>
              </>
            )}

            <p className="note"><Info size={28} /> Voturile și comentariile sunt anonime.</p>
            {turnstileSiteKey && <Turnstile siteKey={turnstileSiteKey} onToken={setToken} resetKey={resetKey} />}
            {error && <p className="error" role="alert">{error}</p>}
            <button className="btn" type="submit" disabled={busy}>
              <BallotBox size={34} /> {busy ? "Se trimite…" : "Confirm votul"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

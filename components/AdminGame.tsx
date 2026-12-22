"use client";
import { useCallback, useEffect, useState } from "react";

type Overview = {
  settings: { roundHours: number; firstRoundHours: number; firstRoundStart: string | null };
  round: { number: number; startsAt: string; endsAt: string; votes: number } | null;
  counts: { rounds: number; votes: number; comments: number; voters: number; eliminated: number };
  serverNow: string;
  facebook: {
    configured: boolean;
    rounds: { number: number; county: string | null; postId: string | null; error: string | null; attempts: number }[];
  };
};

const fmt = new Intl.DateTimeFormat("ro-RO", {
  weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Bucharest",
});
const show = (iso: string) => fmt.format(new Date(iso));

/** ISO → value for <input type="datetime-local"> in the browser's time zone. */
function toLocalInput(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
const fromLocalInput = (v: string) => (v ? new Date(v).toISOString() : null);

/** "Joc" tab of /admin: round lengths, first round start, current round end, reset. */
export default function AdminGame({ token, onUnauthorized }: { token: string; onUnauthorized: () => void }) {
  const [data, setData] = useState<Overview | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [roundHours, setRoundHours] = useState("");
  const [firstHours, setFirstHours] = useState("");
  const [firstStart, setFirstStart] = useState("");
  const [onFirstVisit, setOnFirstVisit] = useState(true);
  const [endAt, setEndAt] = useState("");
  const [confirm, setConfirm] = useState("");
  const [alsoVoters, setAlsoVoters] = useState(false);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<{ round: number; text: string } | null>(null);

  async function showPreview(round: number) {
    const res = await fetch("/api/admin/game", {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify({ action: "fb-preview", round }),
    });
    const d = await res.json().catch(() => ({}));
    setPreview({ round, text: d.post ? `${d.post.message}\n\n🔗 ${d.post.link}` : "Nimic de postat: nimeni n-a votat în runda asta." });
  }

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/game", { headers: { authorization: `Bearer ${token}` } });
    if (res.status === 401) return onUnauthorized();
    const d: Overview = await res.json();
    setData(d);
    setRoundHours(String(d.settings.roundHours));
    setFirstHours(String(d.settings.firstRoundHours));
    setFirstStart(toLocalInput(d.settings.firstRoundStart));
    setOnFirstVisit(!d.settings.firstRoundStart);
    setEndAt(toLocalInput(d.round?.endsAt ?? null));
  }, [token, onUnauthorized]);

  useEffect(() => {
    load();
  }, [load]);

  async function post(body: Record<string, unknown>, success: string) {
    setBusy(true);
    setMsg(null);
    const res = await fetch("/api/admin/game", {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const d = await res.json().catch(() => ({}));
    setBusy(false);
    if (res.status === 401) return onUnauthorized();
    if (!res.ok) return setMsg({ ok: false, text: d.error || "Eroare." });
    setMsg({ ok: true, text: typeof success === "string" ? success : "Salvat." });
    if (d.retimed) setMsg({ ok: true, text: success + " Prima rundă a fost recalculată cu noile setări." });
    await load();
  }

  if (!data) return <p className="muted">Se încarcă…</p>;
  const endsSoon = endAt && new Date(endAt).getTime() <= Date.now();

  return (
    <div className="admin-game">
      {msg && <p className={msg.ok ? "admin-ok" : "error"}>{msg.text}</p>}

      <section className="admin-box">
        <h2>Situația jocului</h2>
        {data.round ? (
          <p>
            <b>Runda {data.round.number}</b> · {new Date(data.round.startsAt) > new Date(data.serverNow) ? "începe" : "a început"}{" "}
            {show(data.round.startsAt)} · se închide <b>{show(data.round.endsAt)}</b> · {data.round.votes} voturi
          </p>
        ) : (
          <p>{data.counts.rounds ? "Jocul s-a încheiat." : "Nicio rundă încă: prima începe la următoarea vizită pe site."}</p>
        )}
        <p className="muted">
          Total: {data.counts.rounds} runde, {data.counts.eliminated} județe eliminate, {data.counts.votes} voturi,{" "}
          {data.counts.comments} comentarii, {data.counts.voters} votanți.
        </p>
      </section>

      <section className="admin-box">
        <h2>Setări</h2>
        <form
          className="admin-form"
          onSubmit={(e) => {
            e.preventDefault();
            post(
              { action: "settings", roundHours, firstRoundHours: firstHours, firstRoundStart: onFirstVisit ? null : fromLocalInput(firstStart) },
              "Setările au fost salvate."
            );
          }}
        >
          <label>
            Durata primei runde (ore)
            <input className="admin-input" type="number" min="0.01" step="0.01" value={firstHours} onChange={(e) => setFirstHours(e.target.value)} />
            <span className="hint">De exemplu 72 = 3 zile, ca site-ul să se răspândească înainte de prima eliminare.</span>
          </label>
          <label>
            Durata rundelor următoare (ore)
            <input className="admin-input" type="number" min="0.01" step="0.01" value={roundHours} onChange={(e) => setRoundHours(e.target.value)} />
            <span className="hint">24 = o rundă pe zi, 168 = o rundă pe săptămână. Se aplică de la runda următoare.</span>
          </label>
          <fieldset>
            <legend>Începutul primei runde</legend>
            <label className="admin-check">
              <input type="checkbox" checked={onFirstVisit} onChange={(e) => setOnFirstVisit(e.target.checked)} />
              Imediat, la prima vizită pe site
            </label>
            {!onFirstVisit && (
              <input className="admin-input" type="datetime-local" value={firstStart} onChange={(e) => setFirstStart(e.target.value)} required />
            )}
            <span className="hint">
              Contează doar pentru un joc nou (după resetare), sau dacă prima rundă nu are încă niciun vot. Rundele următoare
              păstrează aceeași oră a zilei: dacă prima începe la 20:00 și durează 72 de ore, toate se închid la 20:00.
            </span>
          </fieldset>
          <button className="btn btn-sm" disabled={busy}>Salvează setările</button>
        </form>
      </section>

      {data.round && (
        <section className="admin-box">
          <h2>Finalul rundei {data.round.number}</h2>
          <form
            className="admin-form"
            onSubmit={(e) => {
              e.preventDefault();
              post({ action: "round-end", endsAt: fromLocalInput(endAt) }, "Ora de final a fost schimbată.");
            }}
          >
            <label>
              Runda se închide la
              <input className="admin-input" type="datetime-local" value={endAt} onChange={(e) => setEndAt(e.target.value)} required />
            </label>
            {endsSoon && <p className="error">Ora e în trecut: runda se va închide imediat și județul cu cele mai multe voturi iese din joc.</p>}
            <button className="btn btn-sm" disabled={busy}>Schimbă ora de final</button>
          </form>
        </section>
      )}

      <section className="admin-box">
        <h2>Postări pe Facebook</h2>
        {data.facebook.configured ? (
          <p>✅ Conectat. Când se încheie o rundă, pagina de Facebook primește automat o postare cu rezultatul.</p>
        ) : (
          <p>
            ⚪ Neconectat. Adaugă <code>FACEBOOK_PAGE_ID</code> și <code>FACEBOOK_PAGE_TOKEN</code> în Vercel → Settings →
            Environment Variables, apoi redeploy.
          </p>
        )}
        {data.facebook.rounds.length > 0 && (
          <ul className="fb-rounds">
            {data.facebook.rounds.map((r) => (
              <li key={r.number}>
                <span>
                  <b>Runda {r.number}</b>
                  {r.county ? ` · ${r.county}` : " · fără voturi"} ·{" "}
                  {r.postId ? (
                    <a href={`https://www.facebook.com/${r.postId}`} target="_blank" rel="noopener noreferrer">postat ✓</a>
                  ) : r.error ? (
                    <span className="fb-err" title={r.error}>eroare: {r.error}</span>
                  ) : (
                    <span className="muted">nepostat</span>
                  )}
                </span>
                <span className="fb-actions">
                  {r.county && (
                    <button type="button" className="link-btn" onClick={() => showPreview(r.number)}>Previzualizează</button>
                  )}
                  {r.county && !r.postId && data.facebook.configured && (
                    <button
                      type="button"
                      className="link-btn"
                      disabled={busy}
                      onClick={() => post({ action: "fb-post", round: r.number }, `Runda ${r.number} a fost postată pe Facebook.`)}
                    >
                      Postează acum
                    </button>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
        {preview && <pre className="fb-preview">{preview.text}</pre>}
      </section>

      <section className="admin-box admin-danger">
        <h2>Resetează jocul</h2>
        <p>
          Șterge definitiv toate rundele, voturile, comentariile, râsetele și raportările. Nu se poate anula. Următoarea vizită
          pornește runda 1 cu setările de mai sus.
        </p>
        <form
          className="admin-form"
          onSubmit={(e) => {
            e.preventDefault();
            post({ action: "reset", confirm, alsoVoters }, "Jocul a fost resetat.").then(() => setConfirm(""));
          }}
        >
          <label className="admin-check">
            <input type="checkbox" checked={alsoVoters} onChange={(e) => setAlsoVoters(e.target.checked)} />
            Șterge și județele de domiciliu alese de vizitatori (vor alege din nou)
          </label>
          <label>
            <span>Scrie <b>RESET</b> ca să confirmi</span>
            <input className="admin-input" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="off" />
          </label>
          <button className="btn btn-sm" disabled={busy || confirm !== "RESET"}>Resetează jocul</button>
        </form>
      </section>
    </div>
  );
}

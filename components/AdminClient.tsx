"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { countyName } from "@/lib/counties";
import { ago } from "@/lib/format";
import AdminGame from "./AdminGame";

type Item = {
  id: string; body: string; nick: string; target: string; round: number; hidden: boolean;
  hiddenReason: string | null; reports: number; reasons: string[]; details: string[]; lastReport: string;
};

const REASON_LABEL: Record<string, string> = {
  insulte: "insulte", ura: "ură / discriminare", amenintari: "amenințări", date: "date personale", spam: "spam", altceva: "altceva",
};
const KEY = "admin-token";

/** Moderation page: lists reported comments; hide or dismiss each. Token kept only for this tab. */
export default function AdminClient() {
  const [token, setToken] = useState("");
  const [input, setInput] = useState("");
  const [items, setItems] = useState<Item[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [tab, setTab] = useState<"joc" | "raportari">("joc");
  const logout = useCallback(() => {
    sessionStorage.removeItem(KEY);
    setToken("");
    setItems(null);
  }, []);

  const load = useCallback(async (t: string) => {
    setError(null);
    const res = await fetch("/api/admin/reports", { headers: { authorization: `Bearer ${t}` } });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error || "Eroare.");
      setItems(null);
      if (res.status === 401) {
        sessionStorage.removeItem(KEY);
        setToken("");
      }
      return;
    }
    setItems(data.items);
  }, []);

  useEffect(() => {
    const t = sessionStorage.getItem(KEY);
    if (t) {
      setToken(t);
      load(t);
    }
  }, [load]);

  async function act(id: string, action: "hide" | "dismiss" | "restore") {
    setBusy(id);
    const res = await fetch(`/api/admin/reports/${id}`, {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify({ action }),
    });
    setBusy(null);
    if (res.ok) setItems((xs) => xs?.filter((i) => i.id !== id) ?? null);
    else setError((await res.json().catch(() => ({}))).error || "Eroare.");
  }

  if (!token) {
    return (
      <section className="card admin-card">
        <h1>Moderare</h1>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sessionStorage.setItem(KEY, input);
            setToken(input);
            load(input);
          }}
        >
          <label className="field-label" htmlFor="tok">Parola de administrare (ADMIN_TOKEN)</label>
          <input id="tok" type="password" className="input admin-input" value={input} onChange={(e) => setInput(e.target.value)} autoComplete="off" />
          {error && <p className="error">{error}</p>}
          <button className="btn btn-sm" style={{ marginTop: 14 }}>Intră</button>
        </form>
      </section>
    );
  }

  return (
    <section className="card admin-card">
      <div className="admin-head">
        <h1>Administrare</h1>
        <div className="admin-tools">
          <button className="btn btn-ghost btn-sm" onClick={logout}>Ieși</button>
        </div>
      </div>
      <div className="seg admin-tabs" role="tablist">
        <button className={tab === "joc" ? "on" : ""} onClick={() => setTab("joc")} role="tab" aria-selected={tab === "joc"}>Joc</button>
        <button className={tab === "raportari" ? "on" : ""} onClick={() => setTab("raportari")} role="tab" aria-selected={tab === "raportari"}>
          Raportări{items && items.length ? ` (${items.length})` : ""}
        </button>
      </div>
      {tab === "joc" ? (
        <AdminGame token={token} onUnauthorized={logout} />
      ) : (
      <>
      <div className="admin-head">
        <h2 className="admin-sub">Comentarii raportate</h2>
        <div className="admin-tools">
          <button className="btn btn-ghost btn-sm" onClick={() => load(token)}>Reîncarcă</button>
        </div>
      </div>
      {error && <p className="error">{error}</p>}
      {items === null ? (
        <p className="muted">Se încarcă…</p>
      ) : items.length === 0 ? (
        <p className="muted">Nicio raportare nouă. 🎉</p>
      ) : (
        <div className="admin-list">
          {items.map((i) => (
            <article key={i.id} className={"admin-item" + (i.hidden ? " is-hidden" : "")}>
              <div className="admin-meta">
                <b>{i.reports} {i.reports === 1 ? "raportare" : "raportări"}</b> · {i.reasons.map((r) => REASON_LABEL[r] ?? r).join(", ")} ·{" "}
                {i.nick} despre {countyName(i.target)}, runda {i.round} · ultima {ago(i.lastReport)}
                {i.hidden && <span className="admin-badge">{i.hiddenReason || "ascuns"}</span>}
              </div>
              <p className="admin-body">„{i.body}”</p>
              {i.details.length > 0 && (
                <ul className="admin-details">
                  {i.details.slice(0, 5).map((d, k) => <li key={k}>{d}</li>)}
                </ul>
              )}
              <div className="admin-actions">
                {!i.hidden && <button className="btn btn-sm" disabled={busy === i.id} onClick={() => act(i.id, "hide")}>Ascunde comentariul</button>}
                {i.hidden && <button className="btn btn-sm" disabled={busy === i.id} onClick={() => act(i.id, "hide")}>Confirmă ascunderea</button>}
                <button className="btn btn-ghost btn-sm" disabled={busy === i.id} onClick={() => act(i.id, i.hidden ? "restore" : "dismiss")}>
                  {i.hidden ? "E în regulă, repune-l" : "E în regulă, ignoră"}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
      </>
      )}
      <p className="hint" style={{ marginTop: 20 }}><Link href="/">← Înapoi la site</Link></p>
    </section>
  );
}

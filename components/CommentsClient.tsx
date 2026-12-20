"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { COUNTIES_SORTED, COUNTY_BY_CODE } from "@/lib/counties";
import { ago, num, plural } from "@/lib/format";
import { saveVoterToken, voterHeaders } from "@/lib/voter-client";
import { nickEmoji } from "@/lib/animals";
import ReportDialog from "./ReportDialog";
import { ArrowLeft, Clock, Incognito, Laugh, LaughCircle } from "./Icons";

type Item = {
  id: string; body: string; laughs: number; created_at: string; target: string;
  home: string; round: number; laughed: boolean; mine: boolean; canLaugh: boolean; nick: string;
};

type Props = {
  initial: { items: Item[]; total: number };
  county: string | null;
  sort: "funny" | "new";
  scope: "round" | "all";
  round: number | null;
  eliminated: string[];
  votedThisRound: boolean;
  laughBudget: number;
  laughsLeft: number; // for the current round
};

export default function CommentsClient({
  initial, county, sort, scope, round, eliminated, votedThisRound, laughBudget, laughsLeft,
}: Props) {
  const [left, setLeft] = useState(laughsLeft);
  const [reporting, setReporting] = useState<string | null>(null);
  const router = useRouter();
  const [items, setItems] = useState(initial.items);
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const out = new Set(eliminated);

  const href = (p: Partial<{ judet: string | null; sort: string; scope: string }>) => {
    const q = new URLSearchParams();
    const j = p.judet !== undefined ? p.judet : county;
    const s = p.sort ?? sort;
    const sc = p.scope ?? scope;
    if (j) q.set("judet", j);
    if (s !== "funny") q.set("sort", s);
    if (sc !== "round") q.set("scope", sc);
    const qs = q.toString();
    return "/comentarii" + (qs ? "?" + qs : "");
  };

  function flash(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  }

  async function laugh(id: string) {
    const item = items.find((c) => c.id === id);
    if (item && !item.canLaugh) {
      flash(`Votează și tu în runda ${item.round} ca să poți râde la comentarii. 🗳️`);
      return;
    }
    if (item && !item.laughed && item.round === round && left <= 0) {
      flash(`Ai folosit toate cele ${laughBudget} râsete din runda asta. Retrage unul ca să râzi la alt comentariu.`);
      return;
    }
    // optimistic update
    setItems((xs) => xs.map((c) => (c.id === id ? { ...c, laughed: !c.laughed, laughs: c.laughs + (c.laughed ? -1 : 1) } : c)));
    const res = await fetch(`/api/comments/${id}/laugh`, { method: "POST", headers: voterHeaders() });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      flash(data.error || "Nu a mers. Încearcă din nou.");
      setItems((xs) => xs.map((c) => (c.id === id ? { ...c, laughed: !c.laughed, laughs: c.laughs + (c.laughed ? -1 : 1) } : c)));
      return;
    }
    saveVoterToken(data.voterToken);
    setItems((xs) => xs.map((c) => (c.id === id ? { ...c, laughs: data.laughs, laughed: data.laughed } : c)));
    if (data.round === round && typeof data.left === "number") setLeft(data.left);
  }

  async function more() {
    setLoading(true);
    const q = new URLSearchParams({ sort, scope, offset: String(items.length) });
    if (county) q.set("county", county);
    const res = await fetch(`/api/comments?${q}`);
    const data = await res.json().catch(() => null);
    if (data?.items) {
      const seen = new Set(items.map((i) => i.id));
      setItems((xs) => [...xs, ...data.items.filter((i: Item) => !seen.has(i.id))]);
    }
    setLoading(false);
  }

  const name = county ? COUNTY_BY_CODE[county].name : null;

  return (
    <>
      <div className="comments-head">
        <Link href={county ? "/comentarii" : "/"} className="back" aria-label="Înapoi">
          <ArrowLeft size={34} />
        </Link>
        <div className="comments-title">
          <h1>{name ? `Comentarii despre ${name}` : "Cele mai amuzante comentarii"}</h1>
          <p>
            {plural(initial.total, "comentariu", "comentarii")}
            {scope === "round" && round ? ` în runda ${round}` : " din toate rundele"}
          </p>
        </div>
        <div className="seg" role="tablist">
          <Link href={href({ sort: "funny" })} className={sort === "funny" ? "on" : ""} role="tab" aria-selected={sort === "funny"}>
            <LaughCircle size={32} /> Cele mai amuzante
          </Link>
          <Link href={href({ sort: "new" })} className={sort === "new" ? "on" : ""} role="tab" aria-selected={sort === "new"}>
            <Clock size={30} /> Cele mai noi
          </Link>
        </div>
      </div>

      {round && !votedThisRound && scope === "round" && (
        <div className="vote-first">
          <span>🗳️ Poți da 😆 comentariilor din runda {round} după ce votezi și tu.</span>
          <Link href="/" className="btn btn-sm">Votează acum</Link>
        </div>
      )}

      {round && votedThisRound && (
        <div className="laugh-budget" aria-live="polite">
          <span className="dots" aria-hidden>
            {Array.from({ length: laughBudget }, (_, i) => (
              <i key={i} className={i < left ? "full" : ""}>😆</i>
            ))}
          </span>
          {left > 0
            ? <>Mai ai <b>{left}</b> din {laughBudget} râsete în runda {round}. Alege-le bine!</>
            : <>Ți-ai folosit râsetele din runda {round}. Poți retrage unul ca să-l dai altui comentariu.</>}
        </div>
      )}

      <div className="filters">
        <select
          className="input"
          value={county ?? ""}
          onChange={(e) => router.push(href({ judet: e.target.value || null }))}
          aria-label="Filtrează după județ"
        >
          <option value="">Toate județele</option>
          {COUNTIES_SORTED.map((c) => (
            <option key={c.code} value={c.code}>
              {c.name}{out.has(c.code) ? " (eliminat)" : ""}
            </option>
          ))}
        </select>
        <Link href={href({ scope: "round" })} className={"chip" + (scope === "round" ? " on" : "")}>Runda curentă</Link>
        <Link href={href({ scope: "all" })} className={"chip" + (scope === "all" ? " on" : "")}>Toate rundele</Link>
      </div>

      {items.length === 0 ? (
        <div className="card empty">
          Niciun comentariu încă. <Link href="/" style={{ color: "var(--red)", fontWeight: 700 }}>Fii primul care votează cu motiv!</Link>
        </div>
      ) : (
        <div className="comment-list">
          {items.map((c) => (
            <article key={c.id} className="comment">
              <div className="avatar">
                {nickEmoji(c.nick) ? <span className="avatar-emoji" aria-hidden>{nickEmoji(c.nick)}</span> : <Incognito />}
              </div>
              <div className="who">
                <b>{c.nick}{c.mine && <span className="you"> (tu)</span>}</b>
                <span>din {COUNTY_BY_CODE[c.home]?.name ?? c.home}</span>
                <span>{ago(c.created_at)}{scope === "all" ? ` · runda ${c.round}` : ""}</span>
              </div>
              <div className="comment-main">
                {!county && (
                  <Link href={href({ judet: c.target })} className="comment-about">despre {COUNTY_BY_CODE[c.target]?.name}</Link>
                )}
                <p className="comment-body">{c.body}</p>
                {!c.mine && (
                  <button type="button" className="report-link" onClick={() => setReporting(c.id)}>
                    ⚑ Raportează
                  </button>
                )}
              </div>
              <button
                className={
                  "laugh" +
                  (c.laughed ? " on" : "") +
                  (!c.mine && !c.canLaugh ? " locked" : "") +
                  (!c.mine && c.canLaugh && !c.laughed && c.round === round && left <= 0 ? " spent" : "")
                }
                onClick={() => laugh(c.id)}
                disabled={c.mine}
                aria-pressed={c.laughed}
                aria-disabled={!c.mine && !c.canLaugh}
                title={c.mine ? "Comentariul tău" : !c.canLaugh ? "Votează în runda asta ca să poți râde" : c.laughed ? "Retrage râsul" : "Mi s-a părut amuzant"}
              >
                <Laugh size={38} /> {num(c.laughs)}
              </button>
            </article>
          ))}
        </div>
      )}

      {items.length < initial.total && (
        <button className="btn btn-ghost btn-sm more" onClick={more} disabled={loading}>
          {loading ? "Se încarcă…" : "Mai multe comentarii"}
        </button>
      )}
      {toast && <div className="toast" role="status">{toast}</div>}
      {reporting && (
        <ReportDialog
          commentId={reporting}
          onClose={() => setReporting(null)}
          onDone={(message, autoHidden) => {
            if (autoHidden) setItems((xs) => xs.filter((c) => c.id !== reporting));
            setReporting(null);
            flash(message);
          }}
        />
      )}
    </>
  );
}

"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Close } from "./Icons";
import { saveVoterToken, voterHeaders } from "@/lib/voter-client";

const REASONS: [string, string][] = [
  ["insulte", "Insulte sau hărțuire"],
  ["ura", "Ură sau discriminare față de un grup de oameni"],
  ["amenintari", "Amenințări sau violență"],
  ["date", "Date personale despre cineva"],
  ["spam", "Spam sau reclamă"],
  ["altceva", "Altceva ilegal sau nepotrivit"],
];

/** "Raportează" dialog for one comment. Calls onDone(message, autoHidden) when finished. */
export default function ReportDialog({
  commentId,
  onClose,
  onDone,
}: {
  commentId: string;
  onClose: () => void;
  onDone: (message: string, autoHidden: boolean) => void;
}) {
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!reason) return setError("Alege un motiv.");
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/comments/${commentId}/report`, {
        method: "POST",
        headers: voterHeaders({ "content-type": "application/json" }),
        body: JSON.stringify({ reason, details }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Nu a mers. Încearcă din nou.");
      saveVoterToken(data.voterToken);
      onDone("Mulțumim! Am primit raportarea și o verificăm.", !!data.autoHidden);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal report-modal" role="dialog" aria-modal="true" aria-labelledby="report-title">
        <button className="modal-close" onClick={onClose} aria-label="Închide">
          <Close size={28} />
        </button>
        <form onSubmit={submit}>
          <h2 id="report-title">Raportează comentariul</h2>
          <p className="lead">De ce crezi că acest comentariu nu are ce căuta aici?</p>
          <div className="report-reasons">
            {REASONS.map(([value, label]) => (
              <label key={value} className={"report-reason" + (reason === value ? " on" : "")}>
                <input type="radio" name="reason" value={value} checked={reason === value} onChange={() => setReason(value)} />
                {label}
              </label>
            ))}
          </div>
          <textarea
            className="input report-details"
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            maxLength={500}
            placeholder="Detalii (opțional)"
            aria-label="Detalii"
          />
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn" type="submit" disabled={busy}>
            {busy ? "Se trimite…" : "Trimite raportarea"}
          </button>
          <p className="hint" style={{ marginTop: 12 }}>
            Raportarea e anonimă. Vezi <Link href="/termeni">regulile comentariilor</Link>.
          </p>
        </form>
      </div>
    </div>
  );
}

"use client";
import { useState } from "react";
import { num, pct } from "@/lib/format";

export default function RankList({
  rows, total, mine,
}: { rows: { code: string; votes: number }[]; total: number; mine: string | null }) {
  const [all, setAll] = useState(false);
  const max = rows[0]?.votes || 1;
  const shown = all ? rows : rows.slice(0, 10);
  return (
    <>
      <div className="rank">
        {shown.map((r, i) => {
          const w = (r.votes / max) * 100;
          const inside = w > 22;
          return (
            <div className="rank-row" key={r.code} title={r.code === mine ? "Votul tău" : undefined}>
              <span className="rank-code"><small>{i + 1}.</small> {r.code}</span>
              <div className="bar-track">
                <div className={"bar" + (r.code === mine ? " mine" : "")} style={{ width: `${Math.max(w, 1.5)}%` }}>
                  {inside && num(r.votes)}
                </div>
                {!inside && <span className="bar-outside" style={{ left: `${Math.max(w, 1.5)}%` }}>{num(r.votes)}</span>}
              </div>
              <span className="rank-pct">{pct(r.votes, total)}</span>
            </div>
          );
        })}
      </div>
      {rows.length > 10 && (
        <button className="link-btn" onClick={() => setAll((a) => !a)}>
          {all ? "Arată doar top 10" : `Arată toate cele ${rows.length} județe`}
        </button>
      )}
      {mine && <p className="muted" style={{ fontSize: 14, marginTop: 14 }}>🟨 Galben = județul pentru care ai votat tu.</p>}
    </>
  );
}

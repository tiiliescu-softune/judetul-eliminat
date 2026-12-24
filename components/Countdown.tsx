"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

/** Counts down to `to`. `serverNow` corrects for a wrong clock on the visitor's device. */
export default function Countdown({ to, serverNow }: { to: string; serverNow: string }) {
  const router = useRouter();
  const skew = useRef(new Date(serverNow).getTime() - Date.now());
  const [now, setNow] = useState<number | null>(null);
  const fired = useRef(false);

  useEffect(() => {
    const tick = () => setNow(Date.now() + skew.current);
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, []);

  const left = now == null ? null : Math.max(0, new Date(to).getTime() - now);
  useEffect(() => {
    if (left === 0 && !fired.current) {
      fired.current = true;
      setTimeout(() => router.refresh(), 1500); // the server closes the round on the next request
    }
  }, [left, router]);

  if (left == null) return <div className="countdown">--:--:--</div>;
  const s = Math.floor(left / 1000);
  const d = Math.floor(s / 86400);
  const hh = String(Math.floor((s % 86400) / 3600)).padStart(2, "0");
  const mm = String(Math.floor((s % 3600) / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return (
    <div className={d > 0 ? "countdown has-days" : "countdown"} role="timer" aria-live="off" aria-label={`${d > 0 ? `${d} zile ` : ""}${hh}:${mm}:${ss}`}>
      {d > 0 && <span className="days">{digits(String(d))}z</span>}
      {digits(`${hh}:${mm}:${ss}`)}
    </div>
  );
}

/**
 * Each digit sits in a fixed-width cell: the display font has a narrower "1", so without this
 * the timer changes width every second and makes the column around it jump.
 */
function digits(text: string) {
  return text.split("").map((ch, i) =>
    ch >= "0" && ch <= "9" ? (
      <span key={i} className="cd-digit" aria-hidden="true">{ch}</span>
    ) : (
      <span key={i} aria-hidden="true">{ch}</span>
    ),
  );
}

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
    <div className="countdown" role="timer" aria-live="off">
      {d > 0 && <span className="days">{d}z</span>}
      {hh}:{mm}:{ss}
    </div>
  );
}

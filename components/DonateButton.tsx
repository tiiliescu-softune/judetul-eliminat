"use client";
import { useEffect, useState } from "react";

const KEY = "donate-clicked";

/**
 * Revolut.me can't tell us whether someone actually paid, so we thank them as soon as they
 * open the payment link. It opens in a new tab: when they come back, the message is waiting.
 */
export default function DonateButton({ href }: { href: string }) {
  const [thanked, setThanked] = useState(false);

  useEffect(() => {
    try {
      if (sessionStorage.getItem(KEY)) setThanked(true);
    } catch {}
  }, []);

  function clicked() {
    setThanked(true);
    try {
      sessionStorage.setItem(KEY, "1");
    } catch {}
  }

  return (
    <>
      <a className="btn support-btn" href={href} target="_blank" rel="noopener noreferrer" onClick={clicked}>
        Trimite prin Revolut
      </a>
      {thanked && (
        <div className="thanks" role="status">
          <span className="thanks-emoji" aria-hidden>😘</span>
          <span className="thanks-text display">Mulțumesc, viața mea! Te pup jos!</span>
        </div>
      )}
    </>
  );
}

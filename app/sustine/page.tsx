import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/Header";
import DonateButton from "@/components/DonateButton";
import { currentRound } from "@/lib/game";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Susține Ultimul Județ", description: "Ți-a plăcut jocul? Dă-i băiatului o ciorbă. Donații pentru serverul Ultimul Județ.", alternates: { canonical: "/sustine" } };

/** Default donation link; the REVOLUT_LINK setting can override it. */
const DEFAULT_REVOLUT_LINK = "https://revolut.me/tudorcww";

/** Only a revolut.me address is accepted, so a typo in the setting can't send people elsewhere. */
function revolutLink(): string | null {
  const raw = (process.env.REVOLUT_LINK || DEFAULT_REVOLUT_LINK).trim();
  try {
    const u = new URL(raw);
    return u.protocol === "https:" && u.hostname === "revolut.me" && u.pathname.length > 1 ? u.toString() : null;
  } catch {
    return null;
  }
}

export default async function SupportPage() {
  const round = await currentRound();
  const link = revolutLink();
  return (
    <>
      <Header round={round?.number ?? null} gameOver={!round} />
      <section className="card support-card">
        <div className="support-emoji" aria-hidden>🍲</div>
        <h1>O ciorbă pentru băiatu&apos;</h1>
        <p className="support-lead">
          Ultimul Județ e gratuit și fără reclame. Dacă te-ai distrat, poți să-i dai creatorului o ciorbă. Banii merg pe
          server, pe domeniu și pe cafeaua de la 2 noaptea când se repară bug-uri.
        </p>
        {link ? (
          <DonateButton href={link} />
        ) : (
          <p className="error">Linkul de donație nu e configurat încă.</p>
        )}
        <p className="support-note">
          Merge cu orice card, nu doar cu Revolut. Alegi tu suma. Donația e voluntară și nu schimbă nimic în joc:
          nu cumpără voturi și nici râsete. 😄
        </p>
        <Link href="/" className="link-btn">← Înapoi la joc</Link>
      </section>
    </>
  );
}

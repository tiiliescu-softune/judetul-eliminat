import Link from "next/link";
import { Logo, Trophy } from "./Icons";
import { getSettings, taglineFor } from "@/lib/settings";
import Nav from "./Nav";

export default async function Header({ round, gameOver }: { round: number | null; gameOver?: boolean }) {
  return (
    <>
      <header className="site-header">
        <Link href="/" className="brand" aria-label="Ultimul Județ – acasă">
          <Logo size={88} />
          <span className="brand-title display">Ultimul Județ</span>
          <span className="beta-stamp" aria-label="versiune beta">Beta</span>
        </Link>
        <p className="brand-tagline">
          {taglineFor((await getSettings()).roundHours)}
          <br />
          România mai veselă.
        </p>
        <div className="header-right">
          <Link href="/sustine" className="tip-pill" title="Dă și la băiatu' de o ciorbă">
            <span aria-hidden>🍲</span>
            <span className="tip-pill-text display-sm">O ciorbă</span>
            <span className="sr-only">Susține jocul</span>
          </Link>
          <div className="round-pill">
            <Trophy size={26} />
            <span className="display-sm">
              {gameOver ? "Final" : round ? (<><span className="round-word">Runda </span>{round}</>) : "Începe curând"}
            </span>
          </div>
        </div>
      </header>
      <Nav />
    </>
  );
}

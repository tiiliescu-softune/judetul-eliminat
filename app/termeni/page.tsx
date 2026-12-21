import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/Header";
import LegalContact from "@/components/LegalContact";
import { currentRound } from "@/lib/game";
import { LEGAL_UPDATED } from "@/lib/legal";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Termeni, reguli și contact – Ultimul Județ", description: "Regulile jocului Ultimul Județ: cum se votează, cum se decide egalitatea, moderare și contact.", alternates: { canonical: "/termeni" } };

const AUTO_HIDE = Math.max(2, Number(process.env.REPORTS_TO_HIDE || 5));

export default async function TermsPage() {
  const round = await currentRound();
  return (
    <>
      <Header round={round?.number ?? null} gameOver={!round} />
      <article className="card legal">
        <h1>Termeni, reguli și contact</h1>
        <p className="muted">Ultima actualizare: {LEGAL_UPDATED}</p>

        <h2>Ce e Ultimul Județ</h2>
        <p>
          Un joc de umor: în fiecare rundă, vizitatorii votează un județ care „iese din joc”. Nimic din joc nu are vreo
          legătură cu realitatea și nu exprimă vreo părere despre oamenii din vreun județ. Toate județele sunt frumoase. 🙂
        </p>

        <h2>Contact</h2>
        <LegalContact />
        <p>Aceeași adresă e punctul de contact pentru autorități, conform Regulamentului (UE) 2022/2065 privind serviciile digitale.</p>

        <h2>Regulile comentariilor</h2>
        <p>Glumele despre județe sunt binevenite. Nu sunt permise comentariile care:</p>
        <ul>
          <li>insultă, hărțuiesc sau amenință persoane;</li>
          <li>atacă grupuri de oameni pentru etnie, naționalitate, religie, gen, orientare sexuală sau dizabilitate;</li>
          <li>conțin date personale despre cineva (nume, adrese, telefoane);</li>
          <li>instigă la violență sau la fapte ilegale;</li>
          <li>sunt spam sau reclamă.</li>
        </ul>

        <h2>Raportare și moderare</h2>
        <p>
          Sub fiecare comentariu există butonul „Raportează”. Verificăm raportările și ascundem comentariile ilegale sau care
          încalcă regulile. Un comentariu raportat de {AUTO_HIDE} persoane diferite e ascuns automat până îl verificăm. Dacă
          crezi că un comentariu de-al tău a fost ascuns din greșeală, sau vrei să ne semnalezi altceva, scrie-ne la adresa
          de mai sus.
        </p>

        <h2>Votul</h2>
        <p>
          Votul e anonim, unul pe rundă pentru fiecare browser, cu o limită pe rețea. Ne rezervăm dreptul de a anula voturile
          automate sau abuzive. Rezultatele sunt cele afișate pe site la închiderea rundei.
        </p>
        <p>
          Iese din joc județul cu cele mai multe voturi. La egalitate, iese județul care are, în acea rundă, comentariul cu
          cele mai multe 😆. Dacă și acolo e egalitate, iese județul care a ajuns primul la acel număr de voturi.
        </p>

        <h2>Donații</h2>
        <p>
          Donațiile sunt voluntare, se fac prin Revolut și nu oferă niciun avantaj în joc: nu cumpără voturi, râsete sau
          salvarea vreunui județ.
        </p>

        <h2>Mulțumiri</h2>
        <ul>
          <li>
            Contururile județelor: proiectul{" "}
            <a href="https://github.com/codeforgermany/click_that_hood" target="_blank" rel="noopener noreferrer">Click That &apos;Hood</a>{" "}
            (Code for America), licență MIT.
          </li>
          <li>Fonturile Anton și Inter, licență SIL Open Font License.</li>
        </ul>

        <p className="legal-back"><Link href="/confidentialitate">Politica de confidențialitate</Link> · <Link href="/">Înapoi la joc</Link></p>
      </article>
    </>
  );
}

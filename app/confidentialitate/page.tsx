import type { Metadata } from "next";
import Link from "next/link";
import Header from "@/components/Header";
import LegalContact from "@/components/LegalContact";
import { currentRound } from "@/lib/game";
import { LEGAL_UPDATED } from "@/lib/legal";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Politica de confidențialitate – Ultimul Județ", description: "Ce date folosește Ultimul Județ, de ce și cât timp le păstrăm.", alternates: { canonical: "/confidentialitate" } };

export default async function PrivacyPage() {
  const round = await currentRound();
  return (
    <>
      <Header round={round?.number ?? null} gameOver={!round} />
      <article className="card legal">
        <h1>Politica de confidențialitate</h1>
        <p className="muted">Ultima actualizare: {LEGAL_UPDATED}</p>

        <p>
          Ultimul Județ e un joc de umor fără conturi: nu îți cerem numele, emailul sau telefonul. Totuși, ca să funcționeze
          corect, păstrăm câteva date tehnice. Mai jos găsești exact care sunt, de ce și cât timp.
        </p>

        <h2>Cine răspunde de date</h2>
        <LegalContact />

        <h2>Ce date folosim și de ce</h2>
        <ul>
          <li>
            <b>Un identificator anonim de votant.</b> La primul vot sau râs, browserul primește un cod aleatoriu, păstrat într-un
            cookie (<code>je_voter</code>) și, ca rezervă, în memoria browserului (<code>localStorage</code>). În baza de date
            ajunge doar o variantă criptată (hash) a lui. Îl folosim ca să permitem un singur vot pe rundă, ca să știm ce
            comentarii sunt ale tale și la ce ai râs, și ca să-ți dăm porecla (de exemplu „Ursu 417”).
          </li>
          <li>
            <b>Adresa IP, doar criptată și doar temporar.</b> Cât timp o rundă e deschisă, păstrăm un hash al rețelei tale
            (adresa IPv4 sau prefixul IPv6) ca să limităm numărul de voturi din aceeași rețea. La închiderea rundei îl
            ștergem. Adresa IP în clar nu o salvăm.
          </li>
          <li>
            <b>Ce faci în joc:</b> voturile, județul de domiciliu pe care îl alegi, comentariile, râsetele și raportările.
            Comentariile sunt publice, împreună cu porecla și județul tău de domiciliu. Totalurile pe județe devin publice după
            încheierea fiecărei runde.
          </li>
          <li>
            <b>Locația:</b> dacă apeși „Detectează după locația mea”, coordonatele sunt folosite doar în browserul tău ca să
            găsim județul și nu ne sunt trimise. Sugestia de județ după rețea vine de la furnizorul de hosting și nu e salvată
            decât dacă o confirmi cu votul.
          </li>
          <li>
            <b>Verificarea anti-robot</b> (dacă e activă) e făcută de Cloudflare Turnstile, care analizează semnale tehnice
            din browser ca să deosebească oamenii de roboți.
          </li>
          <li>
            <b>Statistici de vizitare</b> prin Vercel Web Analytics: câte vizite are fiecare pagină, din ce țară, de pe ce
            tip de dispozitiv și de unde ai venit (de exemplu, Facebook). Nu folosește cookie-uri și nu te urmărește de la o
            zi la alta sau pe alte site-uri. Le folosim doar ca să vedem cum merge jocul.
          </li>
          <li>
            <b>Donațiile</b> se fac pe pagina Revolut. Nu primim și nu păstrăm datele cardului tău.
          </li>
        </ul>

        <h2>Temeiul legal</h2>
        <p>
          Folosim aceste date în baza interesului nostru legitim (art. 6 alin. (1) lit. f din GDPR): ca jocul să fie corect,
          ca să prevenim abuzurile și ca să putem modera comentariile.
        </p>

        <h2>Cookie-uri</h2>
        <p>
          Folosim un singur cookie, <code>je_voter</code> (valabil 2 ani), strict necesar ca să funcționeze votul. În memoria
          browserului mai păstrăm copia lui, județul ales, ultima întrebare afișată și dacă ai deschis pagina de donații. Nu
          folosim cookie-uri de reclamă sau de urmărire, de aceea nu îți cerem acordul printr-un banner.
        </p>

        <h2>Cât timp păstrăm datele</h2>
        <p>
          Hash-ul IP: până la închiderea rundei. Restul datelor de joc: pe durata jocului și cel mult 6 luni după încheierea
          lui, apoi le ștergem sau le păstrăm doar ca statistici anonime (de exemplu, totaluri pe județe).
        </p>

        <h2>Cine ne ajută</h2>
        <p>
          Vercel (găzduirea site-ului și statisticile de vizitare), Supabase (baza de date, în centrul de date din Frankfurt), Cloudflare (verificarea
          anti-robot) și Revolut (doar dacă alegi să donezi). Acești furnizori prelucrează datele în numele nostru, pe baza
          contractelor lor standard de prelucrare a datelor.
        </p>

        <h2>Drepturile tale</h2>
        <p>
          Ai dreptul să ceri acces la date, ștergerea lor sau să te opui folosirii lor. Pentru că nu știm cine ești, scrie-ne
          porecla ta (o vezi după vot) și ce dorești. Te poți plânge și la Autoritatea Națională de Supraveghere a
          Prelucrării Datelor cu Caracter Personal (<a href="https://www.dataprotection.ro" target="_blank" rel="noopener noreferrer">dataprotection.ro</a>).
        </p>

        <p className="legal-back"><Link href="/termeni">Termeni, reguli și contact</Link> · <Link href="/">Înapoi la joc</Link></p>
      </article>
    </>
  );
}

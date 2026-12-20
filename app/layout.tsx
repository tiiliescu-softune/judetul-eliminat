import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "@fontsource/anton/400.css";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/700.css";
import "./globals.css";
import IdentitySync from "@/components/IdentitySync";
import { hasVoterCookie } from "@/lib/identity";
import { siteUrl } from "@/lib/site";
import ShareButtons from "@/components/ShareButtons";
import { GAME_SHARE_TEXT } from "@/lib/share-text";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: "Ultimul Județ – votează ce județ iese din joc",
  description: "Un joc de umor: în fiecare rundă, România votează un județ care iese din joc. Vot anonim, cu motiv.",
  openGraph: { title: "Ultimul Județ", description: "Votează ce județ iese din joc. Ultimul rămas câștigă. România mai veselă.", locale: "ro_RO" },
};

export const viewport: Viewport = { themeColor: "#f4efe8" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ro">
      <body>
        <div className="page">{children}</div>
        <IdentitySync hasCookie={await hasVoterCookie()} />
        <footer className="site-footer">
          <p>
            Joc de umor, fără nicio intenție reală. Voturile și comentariile sunt anonime.{" "}
            <Link href="/sustine" className="footer-tip">🍲 Dă și la băiatu&apos; de o ciorbă</Link>
          </p>
          <div className="footer-share">
            <ShareButtons text={GAME_SHARE_TEXT} path="/" label="Distribuie jocul" />
          </div>
          <nav className="footer-links" aria-label="Informații">
            <Link href="/termeni">Termeni, reguli și contact</Link>
            <Link href="/confidentialitate">Confidențialitate</Link>
            <Link href="/judet/bucuresti">Toate județele</Link>
          </nav>
        </footer>
      </body>
    </html>
  );
}

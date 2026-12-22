import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import Link from "next/link";
import "@fontsource/anton/400.css";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/700.css";
import "./globals.css";
import IdentitySync from "@/components/IdentitySync";
import { hasVoterCookie } from "@/lib/identity";
import { facebookPageUrl, siteUrl } from "@/lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: "Ultimul Județ – votează ce județ iese din joc",
  description: "Un joc de umor: în fiecare rundă, România votează un județ care iese din joc. Vot anonim, cu motiv.",
  applicationName: "Ultimul Județ",
  keywords: ["Ultimul Județ", "joc județe", "județele României", "vot județ", "joc de umor", "România", "hartă județe"],
  openGraph: {
    title: "Ultimul Județ",
    description: "Votează ce județ iese din joc. Ultimul rămas câștigă. România mai veselă.",
    locale: "ro_RO",
    siteName: "Ultimul Județ",
    type: "website",
  },
  twitter: { card: "summary_large_image" },
};

// Tells search engines the site's name (shown above the result instead of the bare domain).
const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: "Ultimul Județ",
  alternateName: "ultimuljudet.ro",
  url: `${siteUrl()}/`,
  inLanguage: "ro-RO",
  description: "Un joc de umor: în fiecare rundă, România votează un județ care iese din joc. Ultimul rămas câștigă.",
  // Links the site to its Facebook page for search engines.
  ...(facebookPageUrl() ? { sameAs: [facebookPageUrl()] } : {}),
};

export const viewport: Viewport = { themeColor: "#f4efe8" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ro">
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        <div className="page">{children}</div>
        <IdentitySync hasCookie={await hasVoterCookie()} />
        <footer className="site-footer">
          <p>
            Joc de umor, fără nicio intenție reală. Voturile și comentariile sunt anonime.{" "}
            <Link href="/sustine" className="footer-tip">🍲 Dă și la băiatu&apos; de o ciorbă</Link>
          </p>
          {facebookPageUrl() && (
            <a href={facebookPageUrl()!} className="footer-fb" target="_blank" rel="noopener noreferrer">
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                <path fill="currentColor" d="M24 12.07C24 5.4 18.63 0 12 0S0 5.4 0 12.07C0 18.1 4.39 23.1 10.13 24v-8.44H7.08v-3.49h3.05V9.41c0-3.02 1.79-4.7 4.53-4.7 1.31 0 2.68.24 2.68.24v2.97h-1.51c-1.49 0-1.96.93-1.96 1.88v2.27h3.33l-.53 3.49h-2.8V24C19.61 23.1 24 18.1 24 12.07z" />
              </svg>
              Urmărește jocul pe Facebook
            </a>
          )}
          <nav className="footer-links" aria-label="Informații">
            <Link href="/termeni">Termeni, reguli și contact</Link>
            <Link href="/confidentialitate">Confidențialitate</Link>
            <Link href="/judet/bucuresti">Toate județele</Link>
          </nav>
        </footer>
        {/* Vercel Web Analytics: cookieless visit counts (see /confidentialitate). */}
        <Analytics />
      </body>
    </html>
  );
}

# Ultimul Județ 🇷🇴

Joc de umor: în fiecare rundă (o zi, o săptămână – configurabil), vizitatorii votează un județ care „iese” din România. Județul cu cele mai multe voturi devine gri pe hartă, apoi votarea se resetează. Ultimul județ rămas câștigă.

- Votezi cu un motiv opțional (max. 280 de caractere). Cine a votat în rundă poate da 😆 la cel mult 3 comentarii (`LAUGHS_PER_ROUND`); retragerea unui râs îl eliberează.
- Voturile pe județe rămân secrete până se termină runda.
- Fiecare județ are pagina lui (`/judet/brasov`), iar linkurile distribuite pe WhatsApp/Facebook au o imagine generată automat cu harta și situația zilei.
- Totul e anonim: nu există conturi. Nici cookie-ul, nici IP-ul nu sunt stocate în clar.
- **Anti-fraudă în trei straturi** (vezi mai jos): un vot per browser per rundă, o limită largă per IP și Cloudflare Turnstile împotriva roboților. Nu poți râde la propriul comentariu.
- Județul de domiciliu se alege la primul vot și rămâne fix, ca statisticile pe județe să fie corecte.
- Rezultate live: clasamentul pe județe, ultimele 10 voturi (cine pe cine a votat), câți votanți sunt din fiecare județ și pe cine vor să elimine, plus istoricul județelor eliminate, fiecare cu cel mai amuzant motiv.

**Tehnologii:** Next.js 16 (App Router) + PostgreSQL (recomandat [Supabase](https://supabase.com), merge orice Postgres). Fără alte servicii.

---

## Pornire locală

```bash
npm install
cp .env.example .env.local        # completează DATABASE_URL și APP_SECRET
npm run db:migrate                # creează tabelele
npm run dev                       # http://localhost:3000
```

Pentru o pagină populată cu date de test: deschide site-ul o dată (se creează runda 1), apoi `npm run db:seed-demo 400`. **Nu rula seed-demo pe baza de producție.**

Pentru a testa repede schimbarea rundelor, pune `ROUND_HOURS=0.01` (~36 de secunde pe rundă).

## Publicare (gratuit: Supabase + Vercel)

1. **Supabase** → New project (regiunea Frankfurt e cea mai apropiată). Din *Project Settings → Database → Connection string* copiază varianta **Transaction pooler** (portul 6543).
2. Rulează schema: fie `DATABASE_URL=... npm run db:migrate` de pe calculatorul tău, fie copiază conținutul `db/schema.sql` în *SQL Editor* în Supabase și apasă Run.
3. Urcă proiectul pe GitHub și importă-l în **Vercel**. Adaugă variabilele de mediu din `.env.example`:
   - `DATABASE_URL` – connection string de la pasul 1
   - `APP_SECRET` – un șir lung aleatoriu (`openssl rand -hex 32`). **Nu-l schimba în timpul jocului**, altfel toată lumea primește o identitate nouă și poate vota din nou.
   - `TURNSTILE_SITE_KEY` și `TURNSTILE_SECRET_KEY` – vezi „Anti-fraudă” mai jos.
   - `VOTES_PER_IP` (implicit 8) și `LAUGHS_PER_IP` (implicit 15) – opționale.
   - `ROUND_HOURS` – `24` (zilnic) sau `168` (săptămânal)
   - `FIRST_ROUND_START` – opțional, ex. `2027-01-05T20:00:00+02:00`, ca rundele să se închidă mereu la ora 20:00. Până atunci, site-ul arată „Jocul începe în…”.
   - `ADMIN_TOKEN` – parolă pentru moderare
   - `CRON_SECRET` – opțional (vezi mai jos)
4. Deploy. Gata.

## Cum funcționează rundele

Nu e nevoie de un server care rulează continuu: prima cerere după expirarea unei runde o închide (cu un lock în baza de date, ca să nu se închidă de două ori) și deschide următoarea, pe același program orar. `vercel.json` mai adaugă un cron zilnic pe `/api/cron` (planul gratuit Vercel permite doar unul pe zi), ca runda să se închidă chiar dacă nu intră nimeni. Pe un plan plătit îl poți face orar (`0 * * * *`).

- Câștigă (adică e eliminat) județul cu cele mai multe voturi. La egalitate, iese cel care a atins primul scorul.
- O rundă fără niciun vot nu elimină pe nimeni.
- Schimbarea `ROUND_HOURS` se aplică de la runda următoare.
- Jocul se termină când mai rămâne un singur județ.

## Anti-fraudă: cum se numără votanții

1. **Cookie anonim (identitatea principală).** La primul vot sau „râs”, serverul îi dă browserului un ID aleatoriu, semnat cu `APP_SECRET` (nu poate fi falsificat). ID-ul e ținut într-un cookie `HttpOnly` și, ca rezervă, în `localStorage`, pentru că browserele din aplicațiile de chat (Messenger, Instagram etc.) pierd des cookie-urile între vizite. Dacă cookie-ul dispare, site-ul îl pune la loc din rezervă. În baza de date ajunge doar un hash. Regula: **un vot per browser per rundă**, un râs per browser per comentariu.
2. **Limită largă per IP.** Cine își șterge cookie-urile sau deschide o fereastră privată primește un ID nou, așa că mai există o limită: cel mult `VOTES_PER_IP` voturi (implicit 8) din aceeași rețea într-o rundă (aceeași adresă IPv4 sau același prefix /64 la IPv6, pentru că telefoanele își schimbă des adresa IPv6), ca o familie sau un birou pe aceeași rețea să poată vota toți. IP-ul se păstrează doar ca hash.
3. **Cloudflare Turnstile** pe formularul de vot oprește scripturile și roboții. E gratuit și, pentru majoritatea oamenilor, invizibil.
   - Intră pe [dash.cloudflare.com](https://dash.cloudflare.com) → **Turnstile** → *Add widget*, pune domeniul site-ului (și `localhost` dacă vrei să-l încerci local), modul *Managed*.
   - Copiază *Site Key* în `TURNSTILE_SITE_KEY` și *Secret Key* în `TURNSTILE_SECRET_KEY`.
   - Pentru un test rapid poți folosi cheile de test Cloudflare, care trec mereu (le găsești în `.env.example`).
   - Fără chei, Turnstile e dezactivat, ceea ce e util când dezvolți local.

Cookie-ul servește doar la prevenirea votului dublu, deci e un cookie „strict necesar”, nu unul de urmărire. Merită totuși o frază în pagina de confidențialitate.

## Setările jocului (/admin → Joc)

Intră la **`/admin`** cu parola `ADMIN_TOKEN`. În fila **Joc** poți:
- seta **durata primei runde** (de exemplu 72 de ore, ca site-ul să se răspândească înainte de prima eliminare) și **durata rundelor următoare** (24 = zilnic);
- alege **când începe prima rundă** (imediat sau la o dată anume; până atunci site-ul arată „Jocul începe în…”);
- **muta finalul rundei curente** (o prelungești sau o închei mai devreme);
- **reseta jocul** (șterge definitiv rundele, voturile și comentariile; cere confirmare scriind RESET).

Setările stau în baza de date (tabelul `settings`); variabilele `ROUND_HOURS`, `FIRST_ROUND_HOURS` și `FIRST_ROUND_START` sunt doar valori implicite.

## Moderare

Vizitatorii pot raporta orice comentariu (butonul „⚑ Raportează”). Raportările le vezi la **`/admin`**: intri cu parola `ADMIN_TOKEN` (minimum 12 caractere) și, pentru fiecare comentariu raportat, alegi „Ascunde comentariul” sau „E în regulă”. Un comentariu raportat de `REPORTS_TO_HIDE` persoane diferite (implicit 5) e ascuns automat până decizi tu.

Comentariile cu linkuri sunt respinse automat.

**Filtrul de cuvinte** (`lib/moderation-words.ts`): înjurăturile sunt mascate cu steluțe (`p***`), iar comentariile cu cuvinte jignitoare la adresa unor grupuri de oameni sunt respinse, la fel ca cele cu telefon, email sau CNP. Listele se pot extinde; explicațiile sunt în fișier.

## Date personale și pagini legale

- Paginile **/termeni** (reguli, contact, mulțumiri) și **/confidentialitate** sunt legate din subsolul fiecărei pagini. Completează `OPERATOR_NAME` și `CONTACT_EMAIL` în Vercel; până atunci, paginile afișează un text de completat.
- Hash-urile IP sunt șterse automat când se închide o rundă.
- Politica promite ștergerea datelor de joc la cel mult 6 luni după final. Când e cazul, rulează în Supabase: `truncate reports, laughs, comments, votes, voters cascade;` (păstrează `rounds` dacă vrei istoricul eliminărilor).

## Limitări de știut

- **Votul nu e „un om, un vot” garantat.** Cine folosește mai multe dispozitive sau rețele (telefon pe date mobile + laptop pe Wi-Fi + VPN) poate vota de câteva ori. Combinația de mai sus face asta incomod, dar nu imposibil. Dacă jocul devine mare și apar abuzuri, următorul pas ar fi autentificarea cu Google/Apple (păstrând doar un hash al contului).
- **Județul de domiciliu** e declarat de votant și nu se verifică, dar odată ales nu se mai poate schimba din același browser.
- Pe o rețea foarte aglomerată (cămin, unii operatori mobili care pun mii de oameni pe același IP), limita per IP se poate atinge. Dacă se întâmplă des, crește `VOTES_PER_IP`.
- Lista „Cine pe cine a votat” afișează județul și ora fiecărui vot. În județele mici, cu foarte puțini votanți, asta poate trăda cine a votat. Dacă vrei mai multă discreție, scoate ora din `app/rezultate/page.tsx`.

## Structura proiectului

```
app/
  page.tsx                 harta + vot
  comentarii/page.tsx      comentarii (amuzante / noi, filtrare pe județ și rundă)
  rezultate/page.tsx       clasament, feed, județe eliminate, voturi pe județ de domiciliu
  api/                     vote, comments, comments/[id]/laugh, results, state, cron, admin
components/                harta SVG, modalul de vot, numărătoarea inversă etc.
lib/
  game.ts                  toată logica jocului (runde, voturi, comentarii, rezultate)
  identity.ts              cookie-ul anonim de votant + hash-ul IP-ului
  turnstile.ts             verificarea Cloudflare Turnstile
  counties.ts              cele 42 de județe: nume, glume, „Știai că?”
  map-data.ts              contururile județelor (generate din click_that_hood/romania.geojson)
db/schema.sql              schema bazei de date
```

Textele amuzante și curiozitățile despre fiecare județ se pot edita în `lib/counties.ts`.

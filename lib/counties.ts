export type County = {
  code: string;
  name: string;
  tagline: string;
  fact: string;
};

export const COUNTIES: County[] = [
  { code: "AB", name: "Alba", tagline: "Capitala Unirii și a cetăților în formă de stea.", fact: "Cetatea Alba Carolina din Alba Iulia este o fortificație în formă de stea, construită în secolul al XVIII-lea." },
  { code: "AR", name: "Arad", tagline: "Palate pe Mureș și ambiții de Viena.", fact: "Statuia Libertății din Arad îi comemorează pe cei 13 generali ai Revoluției de la 1848 executați în 1849." },
  { code: "AG", name: "Argeș", tagline: "Transfăgărășanul începe aici. Și nervii șoferilor la fel.", fact: "Barajul Vidraru, de pe râul Argeș, a fost finalizat în 1966." },
  { code: "BC", name: "Bacău", tagline: "Unde poezia lui Bacovia e și prognoza meteo.", fact: "Poetul George Bacovia s-a născut la Bacău, în 1881." },
  { code: "BH", name: "Bihor", tagline: "Art Nouveau, ape termale și vecini unguri.", fact: "Băile Felix, lângă Oradea, este una dintre cele mai mari stațiuni balneare din România." },
  { code: "BN", name: "Bistrița-Năsăud", tagline: "Tărâmul lui Dracula. Doar în roman, promitem.", fact: "În romanul lui Bram Stoker, Jonathan Harker trece prin Bistrița și Pasul Bârgău." },
  { code: "BT", name: "Botoșani", tagline: "Poeți, muzicieni și ger adevărat.", fact: "Atât Mihai Eminescu, cât și George Enescu s-au născut în județul Botoșani." },
  { code: "BR", name: "Brăila", tagline: "Dunăre, Panait Istrati și un ceas în centru.", fact: "Scriitorul Panait Istrati s-a născut la Brăila, în 1884." },
  { code: "BV", name: "Brașov", tagline: "Munte, istorie și... prea mulți urși.", fact: "Biserica Neagră din Brașov este considerată cea mai mare biserică gotică din sud-estul Europei." },
  { code: "B", name: "București", tagline: "Capitala. Traficul vine inclus.", fact: "Palatul Parlamentului este una dintre cele mai mari clădiri administrative din lume." },
  { code: "BZ", name: "Buzău", tagline: "Vulcani noroioși și covrigi pe măsură.", fact: "Vulcanii Noroioși de la Pâclele sunt o rezervație naturală din județul Buzău." },
  { code: "CL", name: "Călărași", tagline: "Câmpie cât vezi cu ochii. Și dincolo.", fact: "Un bac traversează Dunărea între Călărași și orașul bulgar Silistra." },
  { code: "CS", name: "Caraș-Severin", tagline: "Chei, peșteri și mult prea puțini oameni.", fact: "La Reșița funcționează uzine siderurgice încă din 1771." },
  { code: "CJ", name: "Cluj", tagline: "Startup-uri, festivaluri și chirii de Londra.", fact: "Festivalul Untold are loc anual la Cluj-Napoca, începând din 2015." },
  { code: "CT", name: "Constanța", tagline: "Marea. Și coada de pe A2 până la ea.", fact: "Portul Constanța este cel mai mare port de la Marea Neagră." },
  { code: "CV", name: "Covasna", tagline: "Ape minerale la fiecare colț.", fact: "Stațiunea Covasna este supranumită „stațiunea celor 1000 de izvoare”." },
  { code: "DB", name: "Dâmbovița", tagline: "Fostă capitală, actual vecin al capitalei.", fact: "Târgoviște a fost capitala Țării Românești vreme de mai bine de două secole." },
  { code: "DJ", name: "Dolj", tagline: "Oltenia la puterea a doua.", fact: "Craiova este cel mai mare oraș din Oltenia." },
  { code: "GL", name: "Galați", tagline: "Oțel, Dunăre și vânt din toate direcțiile.", fact: "Galați este cel mai mare port fluvial-maritim al României." },
  { code: "GR", name: "Giurgiu", tagline: "Podul Prieteniei și coada de la vamă.", fact: "Podul Prieteniei Giurgiu–Ruse, deschis în 1954, a fost multă vreme singurul pod peste Dunăre între România și Bulgaria." },
  { code: "GJ", name: "Gorj", tagline: "Tărâmul lui Brâncuși.", fact: "Coloana Infinitului de la Târgu Jiu a fost realizată de Constantin Brâncuși în 1938." },
  { code: "HR", name: "Harghita", tagline: "Polul frigului și mândri de asta.", fact: "Lacul Sfânta Ana este singurul lac vulcanic din România." },
  { code: "HD", name: "Hunedoara", tagline: "Castele gotice și dealuri cu daci.", fact: "Castelul Corvinilor din Hunedoara este unul dintre cele mai mari castele gotice din Europa." },
  { code: "IL", name: "Ialomița", tagline: "Bărăganul: aici vântul are prioritate.", fact: "Lacul Amara este cunoscut pentru nămolul său terapeutic." },
  { code: "IS", name: "Iași", tagline: "Șapte coline și un milion de studenți. Cam așa.", fact: "Universitatea din Iași, fondată în 1860, este cea mai veche universitate modernă din România." },
  { code: "IF", name: "Ilfov", tagline: "Bucureștiul fără buletin de București.", fact: "Ilfov este cel mai mic județ din România ca suprafață." },
  { code: "MM", name: "Maramureș", tagline: "Porți de lemn și un cimitir vesel.", fact: "Cimitirul Vesel de la Săpânța are cruci pictate cu epitafuri pline de umor." },
  { code: "MH", name: "Mehedinți", tagline: "Cazanele Dunării și un Decebal de 55 de metri.", fact: "Chipul lui Decebal, sculptat în stâncă lângă Orșova, are aproximativ 55 de metri înălțime." },
  { code: "MS", name: "Mureș", tagline: "Teatru, trandafiri și Sighișoara.", fact: "Centrul istoric al Sighișoarei este locuit continuu și face parte din patrimoniul UNESCO." },
  { code: "NT", name: "Neamț", tagline: "Cetăți, mănăstiri și amintiri din copilărie.", fact: "Ion Creangă s-a născut la Humulești, astăzi parte din orașul Târgu Neamț." },
  { code: "OT", name: "Olt", tagline: "Slatina și... restul îl știți voi.", fact: "Slatina, reședința județului Olt, este atestată documentar din 1368." },
  { code: "PH", name: "Prahova", tagline: "Ski, munte, trafic. Repetă în fiecare weekend.", fact: "Castelul Peleș din Sinaia a fost reședința de vară a regelui Carol I." },
  { code: "SM", name: "Satu Mare", tagline: "La granița cu două țări deodată.", fact: "Județul Satu Mare se învecinează atât cu Ungaria, cât și cu Ucraina." },
  { code: "SJ", name: "Sălaj", tagline: "Zalău, Porolissum și liniște.", fact: "Castrul roman Porolissum, din Sălaj, era unul dintre cele mai mari din Dacia romană." },
  { code: "SB", name: "Sibiu", tagline: "Capitală culturală europeană. Încă o menționează.", fact: "Sibiu a fost Capitală Europeană a Culturii în 2007." },
  { code: "SV", name: "Suceava", tagline: "Mănăstiri pictate și păduri cât cuprinde.", fact: "Mănăstirile pictate din nordul Moldovei, precum Voroneț, fac parte din patrimoniul UNESCO." },
  { code: "TR", name: "Teleorman", tagline: "Câmpie, soare și umor pe măsură.", fact: "Alexandria, reședința județului Teleorman, a fost fondată în 1834." },
  { code: "TM", name: "Timiș", tagline: "Primul oraș iluminat electric și o mândrie pe măsură.", fact: "Timișoara a fost primul oraș din Europa cu iluminat stradal electric, în 1884." },
  { code: "TL", name: "Tulcea", tagline: "Deltă, pelicani și țânțari cu personalitate.", fact: "Delta Dunării face parte din patrimoniul UNESCO din 1991." },
  { code: "VL", name: "Vâlcea", tagline: "Băi, sare și ceramică de Horezu.", fact: "Ceramica de Horezu este inclusă în patrimoniul cultural imaterial UNESCO." },
  { code: "VS", name: "Vaslui", tagline: "Aici a câștigat Ștefan cel Mare. Și cam atât.", fact: "Bătălia de la Vaslui (Podul Înalt), din 1475, a fost câștigată de Ștefan cel Mare." },
  { code: "VN", name: "Vrancea", tagline: "Vin bun și pământ care se mișcă.", fact: "Zona Vrancea este cea mai activă zonă seismică din România." },
];

export const COUNTY_BY_CODE: Record<string, County> = Object.fromEntries(
  COUNTIES.map((c) => [c.code, c])
);

export const COUNTIES_SORTED = [...COUNTIES].sort((a, b) =>
  a.name.localeCompare(b.name, "ro")
);

export function countyName(code: string | null | undefined) {
  return (code && COUNTY_BY_CODE[code]?.name) || code || "";
}

/** URL slug for a county page, e.g. "BV" → "brasov", "CS" → "caras-severin". */
export function countySlug(code: string): string {
  const name = COUNTY_BY_CODE[code]?.name ?? code;
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

const BY_SLUG: Record<string, string> = Object.fromEntries(COUNTIES.map((c) => [countySlug(c.code), c.code]));

/** County code for a slug (also accepts the code itself, e.g. "bv"). */
export function codeFromSlug(slug: string): string | null {
  const s = slug.toLowerCase();
  return BY_SLUG[s] ?? (COUNTY_BY_CODE[s.toUpperCase()] ? s.toUpperCase() : null);
}

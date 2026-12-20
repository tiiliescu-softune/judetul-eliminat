import { COUNTIES, countyName } from "./counties";
import { currentRound, eliminatedCounties } from "./game";
import { plural } from "./format";
import { getSettings } from "./settings";

/** What the site-wide share preview says: the game itself, not a specific county. */
export async function siteHeadline() {
  const [round, eliminated] = await Promise.all([currentRound(), eliminatedCounties()]);
  const gone = new Set(eliminated.map((e) => e.code));
  const remaining = COUNTIES.length - gone.size;
  const last = eliminated[0] ?? null;
  if (!round) {
    const survivor = COUNTIES.find((c) => !gone.has(c.code))?.code ?? null;
    return {
      kicker: "Final",
      title: survivor ? `${countyName(survivor)} a câștigat!` : "Jocul s-a încheiat",
      subtitle: "Ultimul județ rămas pe hartă. Mulțumim tuturor celor care au votat!",
      eliminated: gone,
      highlight: survivor,
    };
  }
  // General preview for the whole game: never names a county (county pages have their own).
  return {
    kicker: last ? `Runda ${round.number} · ${plural(remaining, "județ", "județe")} în joc` : "Joc nou",
    title: "Ce județ iese din joc?",
    subtitle: `În fiecare ${(await getSettings()).roundHours === 24 ? "zi" : "rundă"}, România votează un județ care dispare de pe hartă. Ultimul rămas câștigă.`,
    eliminated: gone,
    highlight: null,
  };
}

/** What a county page's share preview says right now. */
export async function countyHeadline(code: string) {
  const eliminated = await eliminatedCounties();
  const gone = new Set(eliminated.map((e) => e.code));
  const out = eliminated.find((e) => e.code === code);
  const name = countyName(code);
  if (out) {
    return {
      kicker: `Eliminat în runda ${out.round}`,
      title: `${name} a ieșit din joc`,
      subtitle: "Vezi cine l-a eliminat și cele mai amuzante motive.",
      eliminated: gone,
      highlight: code,
    };
  }
  const remaining = COUNTIES.length - gone.size;
  return {
    kicker: remaining === 1 ? "Câștigător" : "Încă în joc",
    title: remaining === 1 ? `${name} a câștigat!` : `Salvați ${name}!`,
    subtitle: remaining === 1 ? "Ultimul județ rămas pe hartă." : `A rezistat ${plural(eliminated.length, "rundă", "runde")}. Votează și ține-l pe hartă.`,
    eliminated: gone,
    highlight: code,
  };
}

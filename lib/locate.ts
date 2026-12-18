import { COUNTY_SHAPES, MAP_PROJECTION } from "./map-data";

type Ring = [number, number][];
let rings: Record<string, Ring[]> | null = null;

function parse() {
  if (rings) return rings;
  rings = {};
  for (const [code, s] of Object.entries(COUNTY_SHAPES)) {
    rings[code] = s.d
      .split("M")
      .filter(Boolean)
      .map((r) => r.replace("Z", "").split("L").map((p) => p.split(",").map(Number) as [number, number]));
  }
  return rings;
}

function inside(x: number, y: number, ringList: Ring[]) {
  let hit = false; // even-odd rule, so holes (Bucharest inside Ilfov) work
  for (const ring of ringList) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i];
      const [xj, yj] = ring[j];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
    }
  }
  return hit;
}

/**
 * Which county contains this point? Runs entirely in the browser; coordinates are never sent anywhere.
 * Returns null outside Romania. Near borders it can be off by a few hundred metres (simplified map).
 */
export function countyAt(lat: number, lon: number): string | null {
  const { k, minx, miny, s, pad } = MAP_PROJECTION;
  const x = (lon * k - minx) * s + pad;
  const y = (-lat - miny) * s + pad;
  const all = parse();
  if (inside(x, y, all["B"])) return "B";
  for (const [code, r] of Object.entries(all)) if (code !== "B" && inside(x, y, r)) return code;
  return null;
}

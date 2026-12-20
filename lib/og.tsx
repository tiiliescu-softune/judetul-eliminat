import { ImageResponse } from "next/og";
import { readFile } from "fs/promises";
import { join } from "path";
import { COUNTY_SHAPES, MAP_HEIGHT, MAP_WIDTH } from "./map-data";

export const OG_SIZE = { width: 1200, height: 630 };

let fonts: Promise<{ name: string; data: Buffer; weight: 400 | 700; style: "normal" }[]> | null = null;
function loadFonts() {
  const dir = join(process.cwd(), "assets", "fonts");
  fonts ??= Promise.all([
    readFile(join(dir, "anton-latin-400-normal.woff")).then((data) => ({ name: "Anton", data, weight: 400 as const, style: "normal" as const })),
    readFile(join(dir, "anton-latin-ext-400-normal.woff")).then((data) => ({ name: "AntonExt", data, weight: 400 as const, style: "normal" as const })),
    readFile(join(dir, "inter-latin-700-normal.woff")).then((data) => ({ name: "Inter", data, weight: 700 as const, style: "normal" as const })),
    readFile(join(dir, "inter-latin-ext-700-normal.woff")).then((data) => ({ name: "InterExt", data, weight: 700 as const, style: "normal" as const })),
  ]);
  return fonts;
}

/** The county map as an SVG data URI: eliminated counties gray, `highlight` red. */
function mapDataUri(eliminated: Set<string>, highlight: string | null) {
  const paths = Object.entries(COUNTY_SHAPES)
    .sort(([a], [b]) => (a === highlight ? 1 : b === highlight ? -1 : 0))
    .map(([code, s]) => {
      const fill = code === highlight ? "#d42630" : eliminated.has(code) ? "#b3afa9" : "#fbf8f3";
      return `<path d="${s.d}" fill="${fill}" fill-rule="evenodd" stroke="#232323" stroke-width="2" stroke-linejoin="round"/>`;
    })
    .join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${MAP_WIDTH} ${MAP_HEIGHT}">${paths}</svg>`;
  return "data:image/svg+xml;base64," + Buffer.from(svg).toString("base64");
}

/** Share-preview image: big headline on the left, the map on the right. */
export async function ogImage(opts: {
  kicker: string;
  title: string;
  subtitle: string;
  eliminated: Set<string>;
  highlight?: string | null;
}) {
  const mapW = 560;
  const mapH = Math.round((mapW * MAP_HEIGHT) / MAP_WIDTH);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#f4efe8", padding: "48px 52px", fontFamily: "Inter, InterExt" }}>
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: 560, paddingRight: 24 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div style={{ display: "flex", fontFamily: "Anton, AntonExt", fontSize: 44, color: "#141414" }}>Ultimul Județ</div>
            <div style={{ display: "flex", fontFamily: "Anton, AntonExt", fontSize: 18, color: "#d42630", border: "3px solid #d42630", borderRadius: 6, padding: "2px 8px", transform: "rotate(-10deg)" }}>BETA</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 26, color: "#d42630", textTransform: "uppercase", letterSpacing: 1 }}>{opts.kicker}</div>
            <div style={{ display: "flex", fontFamily: "Anton, AntonExt", fontSize: opts.title.length > 22 ? 66 : 84, lineHeight: 1.2, color: "#141414", marginTop: 8 }}>{opts.title}</div>
            <div style={{ display: "flex", fontSize: 28, color: "#4a443e", marginTop: 18, lineHeight: 1.3 }}>{opts.subtitle}</div>
          </div>
          <div style={{ display: "flex", alignItems: "center", background: "#d42630", color: "#fff", borderRadius: 12, padding: "14px 24px", fontFamily: "Anton, AntonExt", fontSize: 32, alignSelf: "flex-start" }}>
            Votează și tu!
          </div>
        </div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", flex: 1 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={mapDataUri(opts.eliminated, opts.highlight ?? null)} width={mapW} height={mapH} alt="" />
        </div>
      </div>
    ),
    {
      ...OG_SIZE,
      fonts: await loadFonts(),
      headers: { "cache-control": "public, max-age=300, s-maxage=300, stale-while-revalidate=600" },
    }
  );
}

export const STORY_SIZE = { width: 1080, height: 1920 };

/** Vertical Instagram Story image (1080×1920): headline on top, big map, site address at the bottom. */
export async function storyImage(opts: {
  kicker: string;
  title: string;
  subtitle: string;
  eliminated: Set<string>;
  highlight?: string | null;
  site: string;
}) {
  const mapW = 960;
  const mapH = Math.round((mapW * MAP_HEIGHT) / MAP_WIDTH);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#f4efe8", padding: "130px 60px 120px", fontFamily: "Inter, InterExt" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div style={{ display: "flex", fontFamily: "Anton, AntonExt", fontSize: 72, color: "#141414" }}>Ultimul Județ</div>
          <div style={{ display: "flex", fontFamily: "Anton, AntonExt", fontSize: 28, color: "#d42630", border: "4px solid #d42630", borderRadius: 8, padding: "2px 12px", transform: "rotate(-10deg)" }}>BETA</div>
        </div>
        <div style={{ display: "flex", fontSize: 38, color: "#d42630", textTransform: "uppercase", letterSpacing: 1, marginTop: 70 }}>{opts.kicker}</div>
        <div style={{ display: "flex", fontFamily: "Anton, AntonExt", fontSize: opts.title.length > 22 ? 110 : 132, lineHeight: 1.15, color: "#141414", marginTop: 14 }}>
          {opts.title}
        </div>
        <div style={{ display: "flex", fontSize: 40, color: "#4a443e", marginTop: 28, lineHeight: 1.35 }}>{opts.subtitle}</div>
        <div style={{ display: "flex", flex: 1, alignItems: "center", justifyContent: "center" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={mapDataUri(opts.eliminated, opts.highlight ?? null)} width={mapW} height={mapH} alt="" />
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 18 }}>
          <div style={{ display: "flex", background: "#d42630", color: "#fff", borderRadius: 18, padding: "22px 44px", fontFamily: "Anton, AntonExt", fontSize: 54 }}>
            Votează și tu!
          </div>
          <div style={{ display: "flex", fontSize: 40, color: "#141414", fontWeight: 700 }}>{opts.site}</div>
        </div>
      </div>
    ),
    {
      ...STORY_SIZE,
      fonts: await loadFonts(),
      headers: { "cache-control": "public, max-age=300, s-maxage=300, stale-while-revalidate=600" },
    }
  );
}

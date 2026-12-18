"use client";
import { COUNTY_SHAPES, MAP_HEIGHT, MAP_WIDTH } from "@/lib/map-data";
import { COUNTY_BY_CODE } from "@/lib/counties";

type Props = {
  eliminated: Set<string>;
  selected: string | null;
  mine?: string | null;
  onSelect?: (code: string) => void;
};

export default function RomaniaMap({ eliminated, selected, mine, onSelect }: Props) {
  const codes = Object.keys(COUNTY_SHAPES);
  // draw selected last so its outline sits on top
  const order = selected ? [...codes.filter((c) => c !== selected), selected] : codes;
  return (
    <svg className="ro-map" viewBox={`0 0 ${MAP_WIDTH} ${MAP_HEIGHT}`} role="group" aria-label="Harta județelor României">
      {order.map((code) => {
        const s = COUNTY_SHAPES[code];
        const out = eliminated.has(code);
        const cls = ["county", out && "eliminated", selected === code && "selected", mine === code && "mine"]
          .filter(Boolean)
          .join(" ");
        const name = COUNTY_BY_CODE[code]?.name ?? code;
        const small = code === "B" || code === "IF";
        return (
          <g
            key={code}
            className={cls}
            tabIndex={out ? -1 : 0}
            role="button"
            aria-label={out ? `${name} (eliminat)` : name}
            aria-pressed={selected === code}
            aria-disabled={out}
            onClick={() => !out && onSelect?.(code)}
            onKeyDown={(e) => {
              if (!out && (e.key === "Enter" || e.key === " ")) {
                e.preventDefault();
                onSelect?.(code);
              }
            }}
          >
            <title>{out ? `${name} – eliminat` : name}</title>
            <path d={s.d} fillRule="evenodd" />
            <text x={s.lx} y={s.ly} className={small ? "small-label" : undefined}>
              {code}
            </text>
            {out && <line className="slash" x1={s.lx - 22} y1={s.ly + 16} x2={s.lx + 22} y2={s.ly - 16} />}
          </g>
        );
      })}
    </svg>
  );
}

/** Tiny silhouette of one county (used in the eliminated list). */
export function CountyShape({ code }: { code: string }) {
  const s = COUNTY_SHAPES[code];
  if (!s) return null;
  const [x, y, w, h] = s.bbox;
  return (
    <svg className="shape" viewBox={`${x} ${y} ${w} ${h}`} preserveAspectRatio="xMidYMid meet" aria-hidden>
      <path d={s.d} fillRule="evenodd" />
    </svg>
  );
}

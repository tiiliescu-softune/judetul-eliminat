import type postgres from "postgres";
import { sql } from "./db";

/**
 * Game timing, editable from /admin and stored in the `settings` table.
 * Environment variables (ROUND_HOURS, FIRST_ROUND_HOURS, FIRST_ROUND_START) are only defaults.
 */
export type GameSettings = {
  roundHours: number; // normal rounds (24 = daily)
  firstRoundHours: number; // round 1 can be longer, so the site can spread before the first elimination
  firstRoundStart: string | null; // ISO time when round 1 starts; null = on the first visit
};

const num = (v: unknown, fallback: number) => {
  const n = Number(v);
  return Number.isFinite(n) && n > 0 ? n : fallback;
};

export function defaultSettings(): GameSettings {
  const roundHours = num(process.env.ROUND_HOURS, 24);
  return {
    roundHours,
    firstRoundHours: num(process.env.FIRST_ROUND_HOURS, roundHours),
    firstRoundStart: process.env.FIRST_ROUND_START || null,
  };
}

let cache: { at: number; value: GameSettings } | null = null;

/** Current settings. Cached for 30 s, except inside a transaction (pass tx) where it's always fresh. */
export async function getSettings(tx?: postgres.TransactionSql): Promise<GameSettings> {
  if (!tx && cache && Date.now() - cache.at < 30_000) return cache.value;
  const rows = await (tx ?? sql)<{ key: string; value: string }[]>`select key, value from settings`;
  const stored = Object.fromEntries(rows.map((r) => [r.key, JSON.parse(r.value)]));
  const d = defaultSettings();
  const value: GameSettings = {
    roundHours: num(stored.roundHours, d.roundHours),
    firstRoundHours: num(stored.firstRoundHours, d.firstRoundHours),
    firstRoundStart: "firstRoundStart" in stored ? stored.firstRoundStart : d.firstRoundStart,
  };
  if (!tx) cache = { at: Date.now(), value };
  return value;
}

export async function saveSettings(tx: postgres.TransactionSql, next: GameSettings) {
  for (const [key, value] of Object.entries(next)) {
    await tx`
      insert into settings (key, value) values (${key}, ${JSON.stringify(value)})
      on conflict (key) do update set value = excluded.value`;
  }
  cache = null;
}

export function clearSettingsCache() {
  cache = null;
}

/** Header tagline for a given round length. */
export function taglineFor(roundHours: number) {
  if (roundHours === 24) return "Un județ pe zi.";
  if (roundHours === 168) return "Un județ pe săptămână.";
  return "Un județ pe rundă.";
}

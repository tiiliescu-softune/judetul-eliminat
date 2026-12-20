import { plural } from "./format";

/** "3 zile", "36 de ore"… for a number of hours. */
export function durationText(hours: number): string {
  if (hours >= 24 && hours % 24 === 0) return plural(hours / 24, "zi", "zile");
  return plural(Math.round(hours * 10) / 10, "oră", "ore");
}

/** "câte un județ pe zi", "câte un județ pe săptămână", "câte un județ la fiecare 12 ore". */
export function paceText(roundHours: number): string {
  if (roundHours === 24) return "câte un județ pe zi";
  if (roundHours === 168) return "câte un județ pe săptămână";
  return `câte un județ la fiecare ${durationText(roundHours)}`;
}

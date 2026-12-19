import { createHash } from "crypto";
import { ANIMALS } from "./animals";

/**
 * Stable nickname for a voter, e.g. "Ursu 417". Derived from the voter hash on the server,
 * so it can't be chosen or faked by the browser and needs no storage.
 * Not unique: two voters can occasionally share one.
 */
export function nicknameFor(voterHash: string | null | undefined): string {
  if (!voterHash) return "Anonim";
  const h = createHash("sha256").update("nick|" + voterHash).digest();
  const [animal] = ANIMALS[h.readUInt32BE(0) % ANIMALS.length];
  const number = 10 + (h.readUInt32BE(4) % 990); // 10–999
  return `${animal} ${number}`;
}

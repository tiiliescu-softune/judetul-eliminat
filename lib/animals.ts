/** Funny Romanian animal names for voter nicknames, with an emoji avatar each.
 *  Order matters: changing or removing entries renames everyone. Only append. */
export const ANIMALS: [name: string, emoji: string][] = [
  ["Veverița", "🐿️"], ["Mielu", "🐑"], ["Castoru", "🦫"], ["Capra", "🐐"], ["Măgaru", "🐴"],
  ["Ursu", "🐻"], ["Ciocănitoarea", "🐦"], ["Gușteru", "🦎"], ["Bursucu", "🦡"], ["Ariciu", "🦔"],
  ["Vidra", "🦦"], ["Cârtița", "🐭"], ["Pițigoiu", "🐤"], ["Bufnița", "🦉"], ["Cocoșu", "🐓"],
  ["Iepurașu", "🐰"], ["Melcu", "🐌"], ["Rățoiu", "🦆"], ["Râsu", "🐱"], ["Lupu", "🐺"],
  ["Bivolu", "🐃"], ["Struțu", "🐦"], ["Broscoiu", "🐸"], ["Șopârla", "🦎"], ["Lăcusta", "🦗"],
  ["Pisoiu", "🐈"], ["Purcelu", "🐷"],
];

const EMOJI = new Map(ANIMALS);

/** Emoji for a nickname like "Ursu 417" (null for "Anonim" or unknown). */
export function nickEmoji(nick: string): string | null {
  return EMOJI.get(nick.replace(/\s+\d+$/, "")) ?? null;
}

/**
 * Word lists for the comment filter (lib/moderation.ts). Edit freely.
 *
 * Each entry is a regular expression tested against ONE word after normalisation:
 * lowercase, no diacritics (ă→a, ș→s…), common tricks undone (0→o, 1→i, 3→e, 4→a, 5→s, 7→t, @→a, $→s)
 * and repeated letters collapsed ("puuuula" → "pula"). So write patterns without diacritics
 * and without double letters, and anchor them with ^ … $ to avoid matching innocent words
 * (e.g. "fut" must not catch "futurist", "pul" must not catch "pulover").
 */

/** Swear words: the comment is published with the word masked ("p***"). */
export const SWEAR_PATTERNS: RegExp[] = [
  /^pul(a|e|i|ii|ea|ele|ei|ica|ita)$/,
  /^pizd/,
  /^muie$/,
  /^muist/,
  /^fut(u|e|ut|uti|ai|aiul|eti|em|ea|ute|ui)?$/,
  /^cacat/,
  /^coa?ie(le|lor)?$/,
  /^coi(i|le|lor)?$/,
  /^cur(u|ul|ului)?$/,
  /^curv/,
  /^tarf/,
  /^laba$/,
  /^labagi/,
  /^javr/,
  // English
  /^fuck/,
  /^shit/,
  /^bitch/,
  /^cunt/,
  /^ashole/,
  /^dick(head)?s?$/,
];

/** Slurs against groups of people: the comment is rejected and the visitor asked to rephrase. */
export const SLUR_PATTERNS: RegExp[] = [
  /^tigan/, // covers țigan, țiganca, țigănie (normalised to tigan…)
  /^cioro(i|ai|aic)/,
  /^jidan/,
  /^jidov/,
  /^bozgor/,
  /^poponar/,
  /^bulangi/,
];

/** Checked on the raw lowercase text (where collapsing letters would cause false matches). */
export const SLUR_RAW: RegExp[] = [/nigg(a|er|ah)/];

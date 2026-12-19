/**
 * Funny prompts shown above the map, one picked at random on each visit (only while the
 * visitor can still vote). Add, remove or edit freely.
 * Keep the jokes about counties and everyday life, not about groups of people.
 */
export const PROMPTS = [
  "Dacă România ar pleca în excursie cu autocarul, ce județ ai uita intenționat la benzinărie?",
  "Ce județ ar trebui să plece în Erasmus și să nu se mai întoarcă?",
  "Ce județ ai da la schimb pe o autostradă terminată?",
  "Ce județ ar mânca ultimul mititel de la grătar fără să întrebe?",
  "Ce județ ai trimite să negocieze singur cu Bruxelles-ul?",
  "În ce județ ai trimite toți nepalezii din țară?",
  "Dacă România ar pleca în excursie cu autocarul, ce județ ai uita intenționat la benzinărie?",
  "Când pleci în concediu prin străinătate, concetățeni din ce județ n-ai vrea deloc să întâlnești?"
];

/** Used instead of the list above in the first round. */
export const FIRST_ROUND_PROMPTS = ["Prima eliminare e cea mai grea. Cine deschide balul?"];

/** Used instead of the list above when only a few counties are left. */
export const FINAL_PROMPTS = ["Au mai rămas puțini. Cine nu merită finala?"];
export const FINAL_FROM = 5; // counties left

/** Random prompt for this visit, different from the one shown last time in this browser. */
export function pickPrompt(roundNumber: number, remaining: number): string {
  const pool =
    remaining <= FINAL_FROM ? FINAL_PROMPTS : roundNumber === 1 ? [...FIRST_ROUND_PROMPTS, ...PROMPTS] : PROMPTS;
  let last: string | null = null;
  try {
    last = localStorage.getItem("last-prompt");
  } catch {}
  const choices = pool.length > 1 ? pool.filter((p) => p !== last) : pool;
  const prompt = choices[Math.floor(Math.random() * choices.length)];
  try {
    localStorage.setItem("last-prompt", prompt);
  } catch {}
  return prompt;
}

// Fills the CURRENT round with fake votes and comments so you can see the UI populated.
// Development only! Usage: npm run db:seed-demo  [count=300]
import postgres from "postgres";
import { readFileSync, existsSync } from "fs";
import { randomUUID } from "crypto";

if (!process.env.DATABASE_URL && existsSync(".env.local")) {
  for (const line of readFileSync(".env.local", "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*"?(.*?)"?\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2];
  }
}
const sql = postgres(process.env.DATABASE_URL, { prepare: false, max: 1, onnotice: () => {} });
const N = Number(process.argv[2] || 300);
const CODES = "AB AR AG BC BH BN BT BR BV B BZ CL CS CJ CT CV DB DJ GL GR GJ HR HD IL IS IF MM MH MS NT OT PH SM SJ SB SV TR TM TL VL VS VN".split(" ");
const LINES = [
  "Prea mulți turiști în weekend și cozi la restaurant de două ore. Merită o pauză.",
  "Am fost o dată acolo. A fost suficient.",
  "Nu am nimic cu ei, dar cineva trebuie să plece primul.",
  "Mi-au zis că e frumos. Nu m-am convins.",
  "Au prea multe sensuri giratorii.",
  "Vecinul meu e de acolo și nu-mi întoarce bormașina.",
  "Votez strategic. Nu întrebați ce strategie.",
  "E frumos, dar dacă mai văd o postare cu el pe Instagram, zic pas.",
  "Să fie eliminat, ca să avem și noi o șansă să găsim cazare la un preț normal.",
  "Am pierdut un pariu.",
];
const [round] = await sql`select * from rounds where closed_at is null order by number desc limit 1`;
if (!round) { console.error("No open round. Open the site once first."); process.exit(1); }
const gone = new Set((await sql`select eliminated_county c from rounds where eliminated_county is not null`).map(r => r.c));
const active = CODES.filter(c => !gone.has(c));
const weights = active.map((_, i) => 1 / (i + 1.5) ** 1.1);
const sumW = weights.reduce((a, b) => a + b, 0);
const shuffled = [...active].sort(() => Math.random() - 0.5);
const pick = () => { let r = Math.random() * sumW; for (let i = 0; i < shuffled.length; i++) { r -= weights[i]; if (r <= 0) return shuffled[i]; } return shuffled[0]; };
for (let i = 0; i < N; i++) {
  const target = pick();
  const home = CODES[Math.floor(Math.random() * CODES.length)];
  const at = new Date(round.starts_at.getTime() + Math.random() * Math.max(1, Date.now() - round.starts_at.getTime()));
  const [v] = await sql`insert into votes (round_id, target_county, home_county, voter_hash, ip_hash, created_at)
    values (${round.id}, ${target}, ${home}, ${"demo-" + randomUUID()}, ${"demo-" + randomUUID()}, ${at}) returning id`;
  if (Math.random() < 0.4) {
    await sql`insert into comments (vote_id, round_id, target_county, body, laughs, created_at)
      values (${v.id}, ${round.id}, ${target}, ${LINES[Math.floor(Math.random() * LINES.length)]}, ${Math.floor(Math.random() ** 3 * 400)}, ${at})`;
  }
}
console.log(`Inserted ${N} demo votes into round ${round.number}.`);
await sql.end();

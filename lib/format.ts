const nf = new Intl.NumberFormat("ro-RO");
const pf = new Intl.NumberFormat("ro-RO", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const rtf = new Intl.RelativeTimeFormat("ro", { numeric: "auto" });
const tf = new Intl.DateTimeFormat("ro-RO", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Bucharest" });
const df = new Intl.DateTimeFormat("ro-RO", { day: "numeric", month: "short", timeZone: "Europe/Bucharest" });

export const num = (n: number) => nf.format(n);
export const pct = (part: number, total: number) => (total ? pf.format((part / total) * 100) : "0,0") + "%";
export const clock = (d: string | Date) => tf.format(new Date(d));
export const shortDate = (d: string | Date) => df.format(new Date(d));

/** Romanian plural: 1 vot, 5 voturi, 20 de voturi. */
export function plural(n: number, one: string, few: string) {
  if (n === 1) return `1 ${one}`;
  const r = n % 100;
  const de = n !== 0 && (r === 0 || r >= 20);
  return `${num(n)} ${de ? "de " : ""}${few}`;
}

export function ago(d: string | Date, now = Date.now()) {
  const s = Math.round((new Date(d).getTime() - now) / 1000);
  const a = Math.abs(s);
  if (a < 45) return "chiar acum";
  if (a < 3600) return rtf.format(Math.round(s / 60), "minute");
  if (a < 86400) return rtf.format(Math.round(s / 3600), "hour");
  return rtf.format(Math.round(s / 86400), "day");
}

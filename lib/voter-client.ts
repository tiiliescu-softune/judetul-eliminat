// Browser side of the voter identity: a backup copy of the signed voter token in localStorage.
const KEY = "je_voter";

export function voterToken(): string | null {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

export function saveVoterToken(token: unknown) {
  if (typeof token !== "string" || !token) return;
  try {
    localStorage.setItem(KEY, token);
  } catch {}
}

/** Headers to send with vote / laugh requests. */
export function voterHeaders(extra: Record<string, string> = {}): Record<string, string> {
  const t = voterToken();
  return t ? { ...extra, "x-voter-token": t } : extra;
}

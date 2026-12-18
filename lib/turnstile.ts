import { GameError } from "./game";

/**
 * Cloudflare Turnstile check for the vote form.
 * Disabled (always passes) until TURNSTILE_SECRET_KEY is set, so local development needs no keys.
 */
export const turnstileEnabled = () => !!process.env.TURNSTILE_SECRET_KEY;

export async function verifyTurnstile(token: unknown, ip: string) {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) return;
  if (typeof token !== "string" || !token || token.length > 2048) {
    throw new GameError("Confirmă că nu ești robot, apoi încearcă din nou.", 403);
  }
  let ok = false;
  try {
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret, response: token, remoteip: ip }),
      signal: AbortSignal.timeout(8000),
    });
    const data = (await res.json()) as { success?: boolean };
    ok = !!data.success;
  } catch (e) {
    console.error("Turnstile verify failed", e);
    throw new GameError("Nu am putut verifica dacă ești om. Încearcă din nou în câteva secunde.", 503);
  }
  if (!ok) throw new GameError("Verificarea anti-robot a eșuat. Reîncarcă pagina și încearcă din nou.", 403);
}

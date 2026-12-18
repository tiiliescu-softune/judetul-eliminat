import { NextResponse } from "next/server";
import { GameError } from "./game";

export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { "cache-control": "no-store" } });
}

export function handleError(err: unknown) {
  if (err instanceof GameError) return json({ error: err.message }, err.status);
  console.error(err);
  return json({ error: "A apărut o eroare. Încearcă din nou." }, 500);
}

/** Reject cross-site POSTs (basic CSRF protection for the vote / laugh endpoints). */
export function assertSameOrigin(req: Request) {
  const origin = req.headers.get("origin");
  if (!origin) return;
  const host = req.headers.get("x-forwarded-host") || req.headers.get("host");
  if (!host || new URL(origin).host !== host) throw new GameError("Cerere refuzată.", 403);
}

import postgres from "postgres";

declare global {
  // eslint-disable-next-line no-var
  var __sql: postgres.Sql | undefined;
}

function instance(): postgres.Sql {
  if (globalThis.__sql) return globalThis.__sql;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set. Copy .env.example to .env.local and fill it in.");
  return (globalThis.__sql = postgres(url, {
    max: Number(process.env.DB_POOL_SIZE || 5),
    prepare: false, // required for Supabase's transaction pooler (port 6543)
    idle_timeout: 20,
    onnotice: () => {},
  }));
}

/** Lazily-connected client, so `next build` works without a DATABASE_URL. */
export const sql = new Proxy(function () {} as unknown as postgres.Sql, {
  apply: (_t, _this, args) => (instance() as unknown as (...a: unknown[]) => unknown)(...args),
  get: (_t, prop) => {
    const inst = instance() as unknown as Record<string | symbol, unknown>;
    const v = inst[prop];
    return typeof v === "function" ? (v as (...a: unknown[]) => unknown).bind(inst) : v;
  },
});

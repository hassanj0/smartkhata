/* Bundled to app.mjs and loaded by server.js (CommonJS, require()-able
   for Hostinger's Express preset). Load .env (if present) and normalise
   DB env aliases BEFORE importing the app, because the schema picks
   MySQL vs SQLite from the environment at import time. */
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
for (const candidate of [join(process.cwd(), ".env"), join(here, ".env")]) {
  if (!existsSync(candidate)) continue;
  for (const line of readFileSync(candidate, "utf8").split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (!match) continue;
    const [, key, raw] = match;
    if (process.env[key] !== undefined) continue;
    process.env[key] = raw.replace(/^["']|["']$/g, "");
  }
  break;
}

// Accept MYSQL_* aliases and a DATABASE_URL=mysql://user:pass@host:3306/db
const aliases: Record<string, string> = {
  MYSQL_HOST: "DB_HOST", MYSQL_PORT: "DB_PORT", MYSQL_DATABASE: "DB_NAME",
  MYSQL_USER: "DB_USER", MYSQL_PASSWORD: "DB_PASSWORD",
};
for (const [from, to] of Object.entries(aliases)) {
  if (!process.env[to] && process.env[from]) process.env[to] = process.env[from];
}
if (process.env.DATABASE_URL && !process.env.DB_HOST) {
  try {
    const url = new URL(process.env.DATABASE_URL);
    if (url.protocol.startsWith("mysql")) {
      process.env.DB_HOST = url.hostname;
      process.env.DB_PORT = url.port || "3306";
      process.env.DB_NAME = url.pathname.replace(/^\//, "");
      process.env.DB_USER = decodeURIComponent(url.username);
      process.env.DB_PASSWORD = decodeURIComponent(url.password);
    }
  } catch { /* ignore malformed DATABASE_URL */ }
}

/* No top-level await: this bundle (app.mjs) is loaded by the CommonJS
   server.js entry, which Hostinger's Express preset require()s —
   require() cannot load an ESM graph with top-level await
   (ERR_REQUIRE_ASYNC_MODULE). Wrap startup in an async IIFE instead. */
(async () => {
  const { start } = await import("./app");
  await start();
})().catch((error) => {
  console.error("[SmartKhata] failed to start:", error);
  process.exit(1);
});

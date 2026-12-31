/* SmartKhata standalone server for Hostinger (or any Node host).
   Serves the built client from ./public, answers POST /actions with
   the same action handlers as the live app, stores data in MySQL when
   DB_HOST/DB_NAME/DB_USER are set (SQLite file otherwise), and keeps
   uploaded photos / generated PDFs as files under the data folder. */
import { createServer } from "node:http";
import { existsSync } from "node:fs";
import { mkdir, readFile, readdir, stat, unlink, writeFile } from "node:fs/promises";
import { dirname, extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { inArray } from "drizzle-orm";
import { Actions } from "./actions";
import { TABLE_SPECS, useMysql } from "./schema";
import { PRIVACY_SECTIONS, PRIVACY_UPDATED, PRIVACY_URL } from "./privacyContent";
import { logoMark } from "./privacyLogo";

const here = dirname(fileURLToPath(import.meta.url));
const publicDir = join(here, "public");
const dataDir = process.env.DATA_DIR ? resolve(process.env.DATA_DIR) : join(here, "data");
const blobsDir = join(dataDir, "blobs");

/* ---------- database ---------- */

function ddlStatements(mysql: boolean): string[] {
  const statements: string[] = [];
  for (const [, [tableName, columns]] of Object.entries(TABLE_SPECS) as any) {
    const defs: string[] = [];
    for (const [, name, kind, def] of columns) {
      let type: string;
      if (kind === "id") type = mysql ? "INT AUTO_INCREMENT PRIMARY KEY" : "INTEGER PRIMARY KEY AUTOINCREMENT";
      else if (kind === "int") type = mysql ? "INT" : "INTEGER";
      else if (kind === "real") type = mysql ? "DOUBLE" : "REAL";
      else if (kind === "ts" || kind === "tsNull") type = mysql ? "DATETIME(3)" : "INTEGER";
      else if (kind === "text") type = "TEXT";
      else type = mysql ? `VARCHAR(${kind.split(":")[1] || 255})` : "TEXT";
      let line = mysql ? `\`${name}\` ${type}` : `"${name}" ${type}`;
      if (kind !== "id" && kind !== "tsNull") line += " NOT NULL";
      if (def !== undefined) {
        line += typeof def === "string" ? ` DEFAULT '${def.replace(/'/g, "''")}'` : ` DEFAULT ${def}`;
      }
      defs.push(line);
    }
    if (mysql && tableName === "accounts") {
      defs.push("UNIQUE KEY `accounts_email_idx` (`email`)");
    }
    if (mysql && tableName === "sessions") defs.push("UNIQUE KEY `sessions_token_idx` (`token`)");
    if (mysql && tableName === "app_settings") defs.push("UNIQUE KEY `app_settings_key_idx` (`setting_key`)");
    if (mysql && tableName === "ai_usage") defs.push("UNIQUE KEY `ai_usage_account_day_idx` (`account_id`, `day`)");
    statements.push(
      mysql
        ? `CREATE TABLE IF NOT EXISTS \`${tableName}\` (${defs.join(", ")}) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`
        : `CREATE TABLE IF NOT EXISTS "${tableName}" (${defs.join(", ")})`,
    );
  }
  if (!mysql) {
    statements.push(
      "CREATE UNIQUE INDEX IF NOT EXISTS accounts_email_idx ON accounts (email)",
      "CREATE UNIQUE INDEX IF NOT EXISTS sessions_token_idx ON sessions (token)",
      "CREATE UNIQUE INDEX IF NOT EXISTS app_settings_key_idx ON app_settings (setting_key)",
      "CREATE UNIQUE INDEX IF NOT EXISTS ai_usage_account_day_idx ON ai_usage (account_id, day)",
    );
  }
  return statements;
}

/* MySQL has no RETURNING; emulate .returning() on insert/update so the
   shared action handlers work unchanged on both dialects. */
function wrapMysqlDb(real: any): any {
  return {
    select: (...args: any[]) => real.select(...args),
    delete: (...args: any[]) => real.delete(...args),
    insert: (table: any) => ({
      values: (values: any) => {
        const builder = real.insert(table).values(values);
        builder.returning = async () => {
          const ids = await builder.$returningId();
          const id = ids?.[0]?.id;
          if (!id) return [];
          return real.select().from(table).where(inArray(table.id, [id]));
        };
        return builder;
      },
    }),
    update: (table: any) => ({
      set: (values: any) => ({
        where: (condition: any) => {
          const builder = real.update(table).set(values).where(condition);
          builder.returning = async () => {
            const before = await real.select({ id: table.id }).from(table).where(condition);
            await builder;
            if (!before.length) return [];
            return real.select().from(table).where(inArray(table.id, before.map((r: any) => r.id)));
          };
          return builder;
        },
      }),
    }),
  };
}

async function initDb(): Promise<any> {
  await mkdir(blobsDir, { recursive: true });
  if (useMysql) {
    const mysql = (await import("mysql2/promise")).default;
    const { drizzle } = await import("drizzle-orm/mysql2");
    const pool = mysql.createPool({
      host: process.env.DB_HOST,
      port: Number(process.env.DB_PORT || 3306),
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD || "",
      database: process.env.DB_NAME,
      waitForConnections: true,
      connectionLimit: 10,
      charset: "utf8mb4",
    });
    for (const statement of ddlStatements(true)) await pool.query(statement);
    // Upgrade path: databases created before Google login gain the
    // new accounts columns (fresh databases already have them).
    for (const [col, def] of [["google_sub", "VARCHAR(255) NOT NULL DEFAULT ''"], ["profile_complete", "INT NOT NULL DEFAULT 1"], ["app_pin_attempts", "INT NOT NULL DEFAULT 0"], ["app_pin_locked_until", "INT NOT NULL DEFAULT 0"]] as const) {
      const [rows] = await pool.query(
        "SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'accounts' AND COLUMN_NAME = ?", [col]);
      if (!(rows as unknown[]).length) await pool.query(`ALTER TABLE \`accounts\` ADD COLUMN \`${col}\` ${def}`);
    }
    // Upgrade path: Daily Expense columns on cash_entries.
    for (const [col, def] of [["expense_category", "VARCHAR(100) NOT NULL DEFAULT ''"], ["expense_title", "VARCHAR(255) NOT NULL DEFAULT ''"]] as const) {
      const [rows] = await pool.query(
        "SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'cash_entries' AND COLUMN_NAME = ?", [col]);
      if (!(rows as unknown[]).length) await pool.query(`ALTER TABLE \`cash_entries\` ADD COLUMN \`${col}\` ${def}`);
    }
    // Upgrade path: offline-sync client_id columns (idempotency).
    for (const table of ["parties", "khata_entries", "invoices", "stock_items", "cash_entries"]) {
      const [rows] = await pool.query(
        "SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ? AND COLUMN_NAME = 'client_id'", [table]);
      if (!(rows as unknown[]).length) await pool.query(`ALTER TABLE \`${table}\` ADD COLUMN \`client_id\` VARCHAR(100) NOT NULL DEFAULT ''`);
    }
    return wrapMysqlDb(drizzle(pool));
  }
  // SQLite fallback: Node 22+ built-in node:sqlite via drizzle proxy.
  let DatabaseSync: any;
  try {
    ({ DatabaseSync } = await import("node:sqlite"));
  } catch {
    throw new Error(
      "SQLite fallback needs Node.js 22 or newer. Either pick Node 22 in hPanel, or set DB_HOST/DB_NAME/DB_USER/DB_PASSWORD to use MySQL (recommended).",
    );
  }
  const raw = new DatabaseSync(join(dataDir, "smartkhata.db"));
  raw.exec("PRAGMA journal_mode = WAL;");
  for (const statement of ddlStatements(false)) raw.exec(statement);
  // Upgrade path (SQLite): add Google-login columns if missing.
  {
    const cols = (raw.prepare("PRAGMA table_info(accounts)").all() as { name: string }[]).map((r) => r.name);
    if (!cols.includes("google_sub")) raw.exec("ALTER TABLE accounts ADD COLUMN google_sub TEXT NOT NULL DEFAULT ''");
    if (!cols.includes("profile_complete")) raw.exec("ALTER TABLE accounts ADD COLUMN profile_complete INTEGER NOT NULL DEFAULT 1");
    if (!cols.includes("app_pin_attempts")) raw.exec("ALTER TABLE accounts ADD COLUMN app_pin_attempts INTEGER NOT NULL DEFAULT 0");
    if (!cols.includes("app_pin_locked_until")) raw.exec("ALTER TABLE accounts ADD COLUMN app_pin_locked_until INTEGER NOT NULL DEFAULT 0");
    const cashCols = (raw.prepare("PRAGMA table_info(cash_entries)").all() as { name: string }[]).map((r) => r.name);
    if (!cashCols.includes("expense_category")) raw.exec("ALTER TABLE cash_entries ADD COLUMN expense_category TEXT NOT NULL DEFAULT ''");
    if (!cashCols.includes("expense_title")) raw.exec("ALTER TABLE cash_entries ADD COLUMN expense_title TEXT NOT NULL DEFAULT ''");
    for (const table of ["parties", "khata_entries", "invoices", "stock_items", "cash_entries"]) {
      const cols = (raw.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[]).map((r) => r.name);
      if (!cols.includes("client_id")) raw.exec(`ALTER TABLE ${table} ADD COLUMN client_id TEXT NOT NULL DEFAULT ''`);
    }
  }
  const { drizzle } = await import("drizzle-orm/sqlite-proxy");
  return drizzle(async (sql: string, params: any[], method: string) => {
    const stmt = raw.prepare(sql);
    const bound = params.map((p) => (p === undefined ? null : p));
    if (method === "run") {
      stmt.run(...bound);
      return { rows: [] };
    }
    if (method === "get") {
      const row = stmt.get(...bound);
      return { rows: row ? Object.values(row) : [] };
    }
    return { rows: stmt.all(...bound).map((row: any) => Object.values(row)) };
  });
}

/* ---------- blobs (photos + PDFs on disk) ---------- */

function blobPath(key: string): string {
  const clean = normalize(key).replace(/^(\.\.[/\\])+/, "");
  const path = join(blobsDir, clean);
  if (!path.startsWith(blobsDir + sep)) throw new Error("Invalid file key.");
  return path;
}

const blobs = {
  async put(key: string, bytes: Uint8Array, opts?: { contentType?: string }) {
    const path = blobPath(key);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, bytes);
    await writeFile(`${path}.meta.json`, JSON.stringify({ contentType: opts?.contentType || "application/octet-stream" }));
  },
  async getUrl(key: string) {
    return `/blobs/${key.split("/").map(encodeURIComponent).join("/")}`;
  },
  async list(prefix: string) {
    const dir = blobPath(prefix.replace(/\/$/, ""));
    const out: { key: string; createdAtMs: number }[] = [];
    async function walk(current: string, rel: string) {
      let entries: any[] = [];
      try { entries = await readdir(current, { withFileTypes: true }); } catch { return; }
      for (const entry of entries) {
        const childRel = rel ? `${rel}/${entry.name}` : entry.name;
        if (entry.isDirectory()) await walk(join(current, entry.name), childRel);
        else if (!entry.name.endsWith(".meta.json")) {
          const info = await stat(join(current, entry.name));
          out.push({ key: `${prefix.replace(/\/$/, "")}/${childRel}`, createdAtMs: info.mtimeMs });
        }
      }
    }
    await walk(dir, "");
    return out;
  },
  async delete(key: string) {
    const path = blobPath(key);
    await unlink(path).catch(() => {});
    await unlink(`${path}.meta.json`).catch(() => {});
  },
};

/* ---------- AI fallback (env Gemini key) ---------- */

async function inferenceComplete(prompt: string, opts: any): Promise<any> {
  const key = process.env.GEMINI_API_KEY || "";
  if (!key) {
    throw new Error("AI is being set up. The owner can save a Gemini API key in Profile, or set GEMINI_API_KEY in hosting environment variables.");
  }
  const parts: any[] = [{ text: `${prompt}\nReply with ONLY a JSON object matching the requested shape.` }];
  for (const image of opts?.images ?? []) {
    parts.push({ inline_data: { mime_type: image.mimeType, data: image.dataBase64 } });
  }
  let res: Response | null = null;
  for (const model of ["gemini-2.5-flash", "gemini-2.0-flash"]) {
    res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({ contents: [{ parts }] }),
      signal: AbortSignal.timeout(30000),
    });
    if (res.ok || res.status !== 404) break;
  }
  if (!res || !res.ok) throw new Error(`Gemini request failed (${res?.status ?? 0})`);
  const data: any = await res.json();
  const text = data.candidates?.[0]?.content?.parts?.map((p: any) => p.text ?? "").join("") ?? "";
  const cleaned = text.replace(/```json|```/g, "").trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start < 0 || end < start) throw new Error("AI returned no usable answer.");
  return opts.schema.parse(JSON.parse(cleaned.slice(start, end + 1)));
}

/* ---------- HTTP ---------- */

const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".json": "application/json",
  ".webp": "image/webp", ".png": "image/png", ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg", ".svg": "image/svg+xml", ".ico": "image/x-icon",
  ".pdf": "application/pdf", ".txt": "text/plain; charset=utf-8",
};

function sendJson(res: any, status: number, body: unknown) {
  const payload = JSON.stringify(body);
  res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Content-Length": Buffer.byteLength(payload) });
  res.end(payload);
}


/* ---------- public Privacy Policy page (/privacy) ----------
   Play Console needs a public privacy-policy URL that opens without
   login. Served as self-contained HTML (no JS, no account) from the
   same content as the in-app page; /privacy-policy redirects here. */
function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function linkify(text: string): string {
  return escapeHtml(text)
    .replaceAll(PRIVACY_URL, `<a href="${PRIVACY_URL}">${PRIVACY_URL}</a>`);
}
function privacyHtml(): string {
  const sections = PRIVACY_SECTIONS.map((section) => {
    const paragraphs = (section.paragraphs ?? []).map((text) => `<p>${linkify(text)}</p>`).join("");
    const bullets = section.bullets?.length
      ? `<ul>${section.bullets.map((text) => `<li>${linkify(text)}</li>`).join("")}</ul>` : "";
    return `<section><h2>${escapeHtml(section.heading)}</h2>${paragraphs}${bullets}</section>`;
  }).join("\n");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="description" content="SmartKhata Privacy Policy — what data the SmartKhata khata and invoice app collects, how it is used, and how to request deletion.">
<title>SmartKhata Privacy Policy</title>
<style>
  :root{color-scheme:light dark;--bg:#f7f8f4;--surface:#ffffff;--text:#14201a;--dim:#43534a;--border:#dce5dc;--accent:#0b6b3a}
  @media (prefers-color-scheme:dark){:root{--bg:#0d1510;--surface:#16211a;--text:#eef4ee;--dim:#b7c8bc;--border:#2a3d2f;--accent:#2fae66}}
  *{box-sizing:border-box}
  body{margin:0;background:var(--bg);color:var(--text);font-family:system-ui,-apple-system,"Segoe UI",Arial,sans-serif;line-height:1.65}
  main{max-width:760px;margin:0 auto;padding:16px 16px 48px}
  .back{display:inline-block;margin:4px 0 12px;color:var(--accent);font-weight:700;text-decoration:none}
  .band{background:radial-gradient(circle at 88% 8%,rgba(242,179,61,.38),transparent 42%),linear-gradient(135deg,#0e7a43,#0b6b3a 52%,#064e2a);color:#fff;border-radius:28px;padding:28px 20px;text-align:center;box-shadow:0 10px 24px rgba(6,78,42,.25)}
  .band img{width:84px;height:84px;object-fit:contain;background:#fff;border-radius:22px;padding:6px;box-shadow:0 0 0 2px rgba(242,179,61,.9)}
  .band h1{margin:14px 0 4px;font-size:28px;line-height:1.2}
  .band p{margin:2px 0;color:rgba(255,255,255,.92)}
  .band a{color:#fff;font-weight:700;text-decoration-color:#f2b33d;text-decoration-thickness:2px;text-underline-offset:3px}
  .card{background:var(--surface);border:1px solid var(--border);border-radius:28px;padding:8px 22px 18px;margin-top:16px}
  h2{font-size:19px;margin:24px 0 6px}
  p,li{color:var(--dim)}
  p{margin:6px 0}
  ul{margin:6px 0;padding-left:22px}
  li{margin:5px 0}
  a{color:var(--accent)}
  footer{text-align:center;color:var(--dim);font-size:13px;margin-top:18px}
</style>
</head>
<body>
<main>
  <a class="back" href="/">&larr; SmartKhata</a>
  <div class="band">
    <img src="${logoMark}" alt="SmartKhata logo">
    <h1>Privacy Policy</h1>
    <p>SmartKhata — Last updated: ${PRIVACY_UPDATED}</p>
    <p>${PRIVACY_URL}</p>
  </div>
  <div class="card">
${sections}
  </div>
  <footer>SmartKhata — khata, invoice and AI assistant in one app.</footer>
</main>
</body>
</html>`;
}

export async function start() {
  const db = await initDb();
  const ctx = {
    db: () => db,
    blobs,
    inference: { complete: inferenceComplete },
    invalidateQueries: () => {},
  };

  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url || "/", "http://localhost");
      res.setHeader("X-Content-Type-Options", "nosniff");
      res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");

      // Public privacy policy (Play Console URL) — no login required.
      if ((req.method === "GET" || req.method === "HEAD") && (url.pathname === "/privacy" || url.pathname === "/privacy/")) {
        const bytes = Buffer.from(privacyHtml(), "utf8");
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8", "Content-Length": bytes.length, "Cache-Control": "public, max-age=300" });
        return res.end(req.method === "HEAD" ? undefined : bytes);
      }
      if ((req.method === "GET" || req.method === "HEAD") && (url.pathname === "/privacy-policy" || url.pathname === "/privacy-policy/" || url.pathname === "/privacy.html")) {
        res.writeHead(301, { Location: "/privacy" });
        return res.end();
      }

      if (url.pathname === "/health") {
        return sendJson(res, 200, { ok: true, app: "SmartKhata", version: "v2026.12.22", database: useMysql ? "mysql" : "sqlite" });
      }

      if (req.method === "POST" && (url.pathname === "/actions" || url.pathname === "/api/actions")) {
        const chunks: Buffer[] = [];
        let size = 0;
        for await (const chunk of req) {
          size += (chunk as Buffer).length;
          if (size > 16 * 1024 * 1024) return sendJson(res, 413, { error: "File is too large." });
          chunks.push(chunk as Buffer);
        }
        let body: any;
        try { body = JSON.parse(Buffer.concat(chunks).toString("utf8")); }
        catch { return sendJson(res, 400, { error: "Invalid request." }); }
        const action = (Actions as any)[body?.action];
        if (!action) return sendJson(res, 404, { error: "Unknown action." });
        let args: any;
        try {
          args = action.request.parse(body.args ?? {});
        } catch (error: any) {
          const issue = error?.issues?.[0];
          const field = issue?.path?.join(".") || "request";
          return sendJson(res, 400, { error: `${field}: ${issue?.message || "invalid value"}` });
        }
        try {
          const result = await action.handler(ctx, args);
          return sendJson(res, 200, action.response.parse(result));
        } catch (error: any) {
          console.error(`[SmartKhata] ${body.action} failed:`, error?.message || error);
          return sendJson(res, 400, { error: error?.message || "Something went wrong. Please try again." });
        }
      }

      if (req.method === "GET" && url.pathname.startsWith("/blobs/")) {
        const key = url.pathname.slice("/blobs/".length).split("/").map(decodeURIComponent).join("/");
        const path = blobPath(key);
        if (!existsSync(path)) return sendJson(res, 404, { error: "File not found." });
        let contentType = MIME[extname(path).toLowerCase()] || "application/octet-stream";
        try {
          const meta = JSON.parse(await readFile(`${path}.meta.json`, "utf8"));
          if (meta.contentType) contentType = meta.contentType;
        } catch { /* use extension */ }
        const bytes = await readFile(path);
        res.writeHead(200, {
          "Content-Type": contentType,
          "Content-Length": bytes.length,
          "Content-Disposition": `inline; filename="${key.split("/").pop()?.replace(/"/g, "") || "file"}"`,
          "Cache-Control": "private, max-age=3600",
        });
        return res.end(bytes);
      }

      if (req.method === "GET" || req.method === "HEAD") {
        const requested = url.pathname === "/" ? "/index.html" : url.pathname;
        const filePath = join(publicDir, normalize(decodeURIComponent(requested)));
        if (filePath.startsWith(publicDir) && existsSync(filePath) && (await stat(filePath)).isFile()) {
          const bytes = await readFile(filePath);
          res.writeHead(200, {
            "Content-Type": MIME[extname(filePath).toLowerCase()] || "application/octet-stream",
            "Content-Length": bytes.length,
            "Cache-Control": requested === "/index.html" || requested === "/sw.js" ? "no-cache" : "public, max-age=31536000, immutable",
          });
          return res.end(req.method === "HEAD" ? undefined : bytes);
        }
        // SPA fallback
        const indexPath = join(publicDir, "index.html");
        if (existsSync(indexPath)) {
          const bytes = await readFile(indexPath);
          res.writeHead(200, { "Content-Type": MIME[".html"], "Content-Length": bytes.length, "Cache-Control": "no-cache" });
          return res.end(req.method === "HEAD" ? undefined : bytes);
        }
      }

      return sendJson(res, 404, { error: "Not found." });
    } catch (error: any) {
      console.error("[SmartKhata] request failed:", error);
      if (!res.headersSent) sendJson(res, 500, { error: "Server error. Please try again." });
    }
  });

  const port = Number(process.env.PORT || 3000);
  server.listen(port, "0.0.0.0", () => {
    console.log(`SmartKhata running on port ${port} (database: ${useMysql ? "MySQL" : "SQLite file"})`);
  });
}

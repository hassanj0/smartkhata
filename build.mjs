/* Rebuild the prebuilt bundles in this package (developer only).
   Needs Bun + devDependencies installed. Hostinger does NOT need this:
   the ZIP already contains public/ + server.js + app.mjs ready to run.

   Server layout (do not change): server.js is a plain CommonJS entry
   (copied from src/server/server.cjs) because Hostinger's Express
   preset loads the entry with require(), which cannot load an ESM
   graph with top-level await (ERR_REQUIRE_ASYNC_MODULE). The real
   server bundle is ESM with .mjs extensions (app.mjs + chunk-*.mjs),
   loaded from server.js via dynamic import(). package.json therefore
   stays "type": "commonjs". */
import tailwind from "bun-plugin-tailwind";
import { copyFile, readdir, rm } from "node:fs/promises";

await rm("public/assets", { recursive: true, force: true });

const client = await Bun.build({
  entrypoints: ["src/client/main.tsx"],
  outdir: "public/assets",
  naming: "[name]-[hash].[ext]",
  minify: true,
  target: "browser",
  define: { "process.env.NODE_ENV": '"production"' },
  plugins: [tailwind],
});
if (!client.success) {
  for (const log of client.logs) console.error(log);
  process.exit(1);
}
const js = client.outputs.find((o) => o.path.endsWith(".js"))?.path.split("/").pop();
const css = client.outputs.find((o) => o.path.endsWith(".css"))?.path.split("/").pop();
if (!js) throw new Error("client JS bundle missing");

await Bun.write(
  "public/index.html",
  `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, user-scalable=no" />
    <meta name="color-scheme" content="light dark" />
    <meta name="description" content="SmartKhata — digital khata and invoice app for shopkeepers, wholesalers, traders and manufacturers." />
    <link rel="icon" href="data:," />
    <title>SmartKhata</title>
    ${css ? `<link rel="stylesheet" crossorigin href="./assets/${css}">` : ""}
    <script type="module" crossorigin src="./assets/${js}"></script>
  </head>
  <body>
    <div data-generated-space-root=""></div>
  </body>
</html>
`,
);

// Service worker for the offline app shell. Navigation is
// network-first (fresh version when online) with cache fallback;
// hashed assets are cache-first. API calls are never cached.
await Bun.write(
  "public/sw.js",
  `const CACHE = "smartkhata-shell-v2027.01.02";
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then((cache) => cache.addAll(["./", "./index.html", "./assets/${js}"${css ? `, "./assets/${css}"` : ""}])).then(() => self.skipWaiting())
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key))))
      .then(() => self.clients.claim())
  );
});
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== "GET" || url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/actions") || url.pathname === "/health" || url.pathname.startsWith("/blobs/")) return;
  if (event.request.mode === "navigate") {
    event.respondWith(
      fetch(event.request)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put("./index.html", copy));
          return res;
        })
        .catch(() => caches.match("./index.html").then((hit) => hit || caches.match("./")))
    );
    return;
  }
  event.respondWith(
    caches.match(event.request).then((hit) => {
      const network = fetch(event.request)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((cache) => cache.put(event.request, copy));
          }
          return res;
        })
        .catch(() => hit);
      return hit || network;
    })
  );
});
`,
);

// Remove stale server bundles (old chunk-*.js ESM layout included).
for (const name of await readdir(".")) {
  if (name === "app.mjs" || /^chunk-.*\.(js|mjs)$/.test(name)) {
    await rm(name, { force: true });
  }
}

const server = await Bun.build({
  entrypoints: ["src/server/entry.ts"],
  outdir: ".",
  naming: { entry: "app.mjs", chunk: "chunk-[hash].mjs" },
  splitting: true,
  target: "node",
  format: "esm",
  external: ["mysql2", "mysql2/promise"],
});
if (!server.success) {
  for (const log of server.logs) console.error(log);
  process.exit(1);
}

// CommonJS entry that Hostinger can require() (see header comment).
await copyFile("src/server/server.cjs", "server.js");
console.log("Built public/, app.mjs (+ chunk-*.mjs) and server.js");

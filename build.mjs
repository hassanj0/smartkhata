/* Rebuild the prebuilt bundles in this package (developer only).
   Needs Bun + devDependencies installed. Hostinger does NOT need this:
   the ZIP already contains public/ + server.js ready to run. */
import tailwind from "bun-plugin-tailwind";
import { rm } from "node:fs/promises";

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

const server = await Bun.build({
  entrypoints: ["src/server/entry.ts"],
  outdir: ".",
  naming: "server.js",
  splitting: true,
  target: "node",
  format: "esm",
  external: ["mysql2", "mysql2/promise"],
});
if (!server.success) {
  for (const log of server.logs) console.error(log);
  process.exit(1);
}
console.log("Built public/ and server.js");

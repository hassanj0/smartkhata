"use strict";
/* SmartKhata entry point for Hostinger (and any Node host).
 *
 * This file is plain CommonJS on purpose: Hostinger's Express preset
 * loads the entry file with require(), and require() cannot load an
 * ES module graph that contains top-level await
 * (ERR_REQUIRE_ASYNC_MODULE). So server.cjs must stay require()-able:
 * no import/export syntax and no top-level await here.
 *
 * The real server is the prebuilt ES module bundle app.mjs (with its
 * chunk-*.mjs files). Dynamic import() loads it from CommonJS on
 * Node 20 and 22; app.mjs loads .env / DB settings first, then starts
 * listening on process.env.PORT. Do not delete app.mjs / chunk-*.mjs.
 *
 * NOTE: server.js in this package is the same CommonJS entry (for
 * direct use), but Hostinger is configured with entry file server.cjs.
 */
import("./app.mjs").catch((error) => {
  console.error("[SmartKhata] failed to start:", error);
  process.exit(1);
});

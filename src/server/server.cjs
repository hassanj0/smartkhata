"use strict";
/* SmartKhata entry point for Hostinger (and any Node host).
 *
 * This file is plain CommonJS on purpose: Hostinger's Express preset
 * loads the entry file with require(), and require() cannot load an
 * ES module graph that contains top-level await
 * (ERR_REQUIRE_ASYNC_MODULE). So server.js must stay require()-able:
 * no import/export syntax and no top-level await here.
 *
 * The real server is the prebuilt ES module bundle app.mjs (with its
 * chunk-*.mjs files). Dynamic import() loads it from CommonJS on
 * Node 20 and 22; app.mjs loads .env / DB settings first, then starts
 * listening on process.env.PORT. Do not delete app.mjs / chunk-*.mjs.
 *
 * NOTE: this copy lives in src/server/, so its import is
 * ../../app.mjs. The copy that Hostinger actually loads is the
 * identical file at the repo root, server.cjs, whose import is
 * ./app.mjs. Keep both in sync.
 */
import("../../app.mjs").catch((error) => {
  console.error("[SmartKhata] failed to start:", error);
  process.exit(1);
});

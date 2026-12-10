"use strict";
/* SmartKhata entry point for Hostinger (and any Node host).
 *
 * This file is plain CommonJS on purpose: Hostinger's Express preset
 * loads the entry file with require(), and require() cannot load an
 * ES module graph that contains top-level await
 * (ERR_REQUIRE_ASYNC_MODULE). So the entry file must stay
 * require()-able: no import/export syntax and no top-level await here.
 *
 * The real server is the prebuilt ES module bundle app.mjs (with its
 * chunk-*.mjs files). Dynamic import() loads it from CommonJS on
 * Node 20 and 22; app.mjs loads .env / DB settings first, then starts
 * listening on process.env.PORT. Do not delete app.mjs / chunk-*.mjs.
 *
 * NOTE: server.js is the same app built as ESM with top-level await,
 * so it MUST NOT be used as the Hostinger entry file — require()
 * of server.js fails with ERR_REQUIRE_ASYNC_MODULE and the site
 * returns 503. package.json main/start point here for that reason.
 */
import("./app.mjs").catch((error) => {
  console.error("[SmartKhata] failed to start:", error);
  process.exit(1);
});

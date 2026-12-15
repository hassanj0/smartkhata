import { spaceQueryClient } from "./shim";
import { QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./theme.css";

/* Offline app shell: cache the page + assets so SmartKhata opens
   with no internet (browser and Android WebView). Data itself is
   cached in localStorage by the app; queued adds sync on reconnect. */
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => { /* offline shell is best-effort */ });
  });
}

const rootEl = document.querySelector<HTMLElement>("[data-generated-space-root]");
if (!rootEl) {
  throw new Error("missing generated space root element");
}

createRoot(rootEl).render(
  <StrictMode>
    <QueryClientProvider client={spaceQueryClient}>
      <div className="hatch-space-root" data-generated-space-root="">
        <App />
      </div>
    </QueryClientProvider>
  </StrictMode>,
);

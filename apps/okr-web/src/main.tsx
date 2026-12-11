import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { UIFoundation } from "@ilovecode33/ui";
import { App } from "./App";
import { DICTIONARIES } from "./i18n";
import { prefetchOkrStore } from "./okrStoreCache";
import { clearUpdateMarker, registerServiceWorker } from "@ilovecode33/app-updates";
import { initTelemetry, rootErrorHandlers } from "./telemetry";

initTelemetry();
clearUpdateMarker();
registerServiceWorker({ enabled: Boolean(import.meta.env.PROD) });
// Start warming IndexedDB in parallel with React mount so first paint avoids a spinner.
void prefetchOkrStore();

createRoot(document.getElementById("root")!, rootErrorHandlers).render(
  <StrictMode>
    <UIFoundation dictionaries={DICTIONARIES} localeStorageKey="okr-web.locale">
      <App />
    </UIFoundation>
  </StrictMode>,
);

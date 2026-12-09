import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { UIFoundation } from "@ilovecode33/ui";
import { App } from "./App";
import { DICTIONARIES } from "./i18n";
import { initTelemetry, rootErrorHandlers } from "./telemetry";

initTelemetry();

const container = document.getElementById("root");

if (!container) {
  throw new Error("Root container not found");
}

createRoot(container, rootErrorHandlers).render(
  <StrictMode>
    <UIFoundation defaultTheme="system" dictionaries={DICTIONARIES} localeStorageKey="blog.locale">
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </UIFoundation>
  </StrictMode>,
);

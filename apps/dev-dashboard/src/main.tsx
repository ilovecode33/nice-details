import { createRoot } from "react-dom/client";
import { UIFoundation } from "@ilovecode33/ui";
import App from "./App";
import { appLogger, initTelemetry, rootErrorHandlers } from "./telemetry";

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root element.");

initTelemetry();
appLogger.info(`Frontend started at ${window.location.pathname}`);

createRoot(root, rootErrorHandlers).render(
  <UIFoundation>
    <App />
  </UIFoundation>,
);

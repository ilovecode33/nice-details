import { createRoot } from "react-dom/client";
import { UIFoundation } from "@ilovecode33/ui";
import { App } from "./App";

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root element.");

createRoot(root).render(
  <UIFoundation>
    <App />
  </UIFoundation>,
);

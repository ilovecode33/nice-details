import "@ilovecode33/ui/styles.css";
import "./styles.css";
import { createEditor, type HeadingLevel } from "@ilovecode33/editor-core";
import { THEME_ATTRIBUTE, THEME_STORAGE_KEY } from "@ilovecode33/ui/theme";
import { THEME_LABELS, nextThemePref, parseThemePref, type ThemePref } from "./themeCycle";

const surface = document.querySelector<HTMLElement>("#editor");
const status = document.querySelector<HTMLElement>("#status");
const output = document.querySelector<HTMLElement>("#output");
const themeToggle = document.querySelector<HTMLButtonElement>("#theme-toggle");

if (!surface || !status || !output) {
  throw new Error("Editor template is missing required elements");
}

// Theme cycle: system -> light -> dark. The theme bootstrap script reads the
// persisted value before first paint; this keeps the runtime in sync.
let theme: ThemePref = "system";
try {
  theme = parseThemePref(localStorage.getItem(THEME_STORAGE_KEY));
} catch {
  /* storage may be unavailable */
}
const applyTheme = () => {
  document.documentElement.setAttribute(THEME_ATTRIBUTE, theme);
  if (themeToggle) themeToggle.textContent = THEME_LABELS[theme];
};
applyTheme();
themeToggle?.addEventListener("click", () => {
  theme = nextThemePref(theme);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    /* storage may be unavailable */
  }
  applyTheme();
});

const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>("[data-command]"));

const editor = createEditor({
  element: surface,
  onChange: ({ html, text }) => {
    output.textContent = html.trim() || "<!-- empty -->";
    status.textContent = `${text.replace(/\s/g, "").length} characters`;
  },
  onStateChange: ({ bold, italic, heading }) => {
    for (const button of buttons) {
      const command = button.dataset.command;
      let active = false;

      if (command === "bold") active = bold;
      if (command === "italic") active = italic;
      if (command === "heading") {
        active = heading === Number(button.dataset.level);
      }

      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    }
  },
});

for (const button of buttons) {
  // Keep the editor selection when a toolbar button is pressed
  button.addEventListener("mousedown", (event) => event.preventDefault());

  button.addEventListener("click", () => {
    const command = button.dataset.command;

    if (command === "bold") editor.bold();
    if (command === "italic") editor.italic();
    if (command === "heading") {
      editor.setHeading(Number(button.dataset.level) as HeadingLevel);
    }

    editor.focus();
  });
}

editor.setHTML(
  "<h1>Welcome to the editor</h1><p>Select some text and press <strong>B</strong> or <em>I</em>, or switch between H1 / H2 / H3.</p>",
);
editor.focus();

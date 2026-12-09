import { SURFACES } from "@ilovecode33/ui-tokens";

/** `localStorage` key every app in this repo stores the theme under. */
export const THEME_STORAGE_KEY = "gallery.theme";

/** `localStorage` key every app in this repo stores the corner-radius preset under. */
export const RADIUS_STORAGE_KEY = "gallery.radius";

export type ResolvedTheme = "light" | "dark";

export interface ThemeBootstrapOptions {
  /** `localStorage` key holding the saved theme; defaults to the library key. */
  storageKey?: string;
  /** `localStorage` key holding the saved radius preset; defaults to the library key. */
  radiusStorageKey?: string;
  /** Background painted for light mode; defaults to the light surface token. */
  lightBackground?: string;
  /** Background painted for dark mode; defaults to the dark surface token. */
  darkBackground?: string;
}

/** Attribute the token stylesheet reads for the light/dark palette. */
export const THEME_ATTRIBUTE = "data-theme";

/** Attribute the token stylesheet reads for the global corner-radius scale. */
export const RADIUS_ATTRIBUTE = "data-radius";

/**
 * Paints the browser chrome for a resolved theme: the page background (so the
 * first paint matches), `theme-color` for Android browser UI, and the iOS
 * standalone status-bar style. `black-translucent` lets the dark app background
 * show through the status bar; light mode keeps the default dark-on-light bar.
 */
export function applyThemeChrome(resolved: ResolvedTheme): void {
  if (typeof document === "undefined") return;
  const background = SURFACES[resolved].bg;
  document.documentElement.style.backgroundColor = background;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", background);
  document
    .querySelector('meta[name="apple-mobile-web-app-status-bar-style"]')
    ?.setAttribute("content", resolved === "dark" ? "black-translucent" : "default");
}

/**
 * Source for the inline `<head>` script that applies the saved theme **before**
 * the first paint. Without it a dark page paints the light base for one frame
 * while React mounts and sets `data-theme`.
 *
 * Inject it as the first head script (`vite.config.ts` `htmlTagsPlugin` with
 * `injectTo: "head-prepend"`), or paste the returned source into the app's `index.html`.
 * It sets `data-theme`, the page background, `theme-color`, and the iOS status
 * bar style; creating the chrome metas when the app does not declare them.
 *
 * Keep it dependency-free: it runs before any bundle, and every statement is
 * guarded so blocked storage or an odd user agent cannot stop the page.
 */
export function themeBootstrapScript({
  storageKey = THEME_STORAGE_KEY,
  radiusStorageKey = RADIUS_STORAGE_KEY,
  lightBackground = SURFACES.light.bg,
  darkBackground = SURFACES.dark.bg,
}: ThemeBootstrapOptions = {}): string {
  return `(function(){try{
  var key=${JSON.stringify(storageKey)};
  var radiusKey=${JSON.stringify(radiusStorageKey)};
  var light=${JSON.stringify(lightBackground)};
  var dark=${JSON.stringify(darkBackground)};
  var saved=null;
  var savedRadius=null;
  try{saved=localStorage.getItem(key);savedRadius=localStorage.getItem(radiusKey);}catch(e){}
  var theme=saved==='light'||saved==='dark'||saved==='system'?saved:'system';
  var radius=savedRadius==='sharp'||savedRadius==='default'||savedRadius==='rounded'?savedRadius:null;
  var prefersDark=typeof matchMedia==='function'&&matchMedia('(prefers-color-scheme: dark)').matches;
  var resolved=theme==='dark'||(theme!=='light'&&prefersDark);
  var background=resolved?dark:light;
  var root=document.documentElement;
  root.setAttribute('data-theme',theme);
  if(radius)root.setAttribute('data-radius',radius);
  root.style.backgroundColor=background;
  function meta(name,content){
    var tag=document.head&&document.head.querySelector('meta[name="'+name+'"]');
    if(!tag&&document.head){
      tag=document.createElement('meta');
      tag.setAttribute('name',name);
      document.head.appendChild(tag);
    }
    if(tag)tag.setAttribute('content',content);
  }
  meta('theme-color',background);
  meta('apple-mobile-web-app-status-bar-style',resolved?'black-translucent':'default');
}catch(e){}})();`;
}

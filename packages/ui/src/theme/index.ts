import { SURFACES } from '@ilovecode33/ui-tokens';

/** `localStorage` key every app in this repo stores the theme under. */
export const THEME_STORAGE_KEY = 'gallery.theme';

export type ResolvedTheme = 'light' | 'dark';

export interface ThemeBootstrapOptions {
  /** `localStorage` key holding the saved theme; defaults to the library key. */
  storageKey?: string;
  /** Background painted for light mode; defaults to the light surface token. */
  lightBackground?: string;
  /** Background painted for dark mode; defaults to the dark surface token. */
  darkBackground?: string;
}

/** Attribute the token stylesheet reads for the light/dark palette. */
export const THEME_ATTRIBUTE = 'data-theme';

/**
 * Paints the browser chrome for a resolved theme: the page background (so the
 * first paint matches), `theme-color` for Android browser UI, and the iOS
 * standalone status-bar style. `black-translucent` lets the dark app background
 * show through the status bar; light mode keeps the default dark-on-light bar.
 */
export function applyThemeChrome(resolved: ResolvedTheme): void {
  if (typeof document === 'undefined') return;
  const background = SURFACES[resolved].bg;
  document.documentElement.style.backgroundColor = background;
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', background);
  document
    .querySelector('meta[name="apple-mobile-web-app-status-bar-style"]')
    ?.setAttribute('content', resolved === 'dark' ? 'black-translucent' : 'default');
}

/**
 * Source for the inline `<head>` script that applies the saved theme **before**
 * the first paint. Without it a dark page paints the light base for one frame
 * while React mounts and sets `data-theme`.
 *
 * Inject it as the first head script (`rsbuild.config.ts` `html.tags` with
 * `head: true`), or paste the returned source into the app's `index.html`.
 * It sets `data-theme`, the page background, `theme-color`, and the iOS status
 * bar style; creating the chrome metas when the app does not declare them.
 *
 * Keep it dependency-free: it runs before any bundle, and every statement is
 * guarded so blocked storage or an odd user agent cannot stop the page.
 */
export function themeBootstrapScript({
  storageKey = THEME_STORAGE_KEY,
  lightBackground = SURFACES.light.bg,
  darkBackground = SURFACES.dark.bg,
}: ThemeBootstrapOptions = {}): string {
  return `(function(){try{
  var key=${JSON.stringify(storageKey)};
  var light=${JSON.stringify(lightBackground)};
  var dark=${JSON.stringify(darkBackground)};
  var saved=null;
  try{saved=localStorage.getItem(key);}catch(e){}
  var theme=saved==='light'||saved==='dark'||saved==='system'?saved:'system';
  var prefersDark=typeof matchMedia==='function'&&matchMedia('(prefers-color-scheme: dark)').matches;
  var resolved=theme==='dark'||(theme!=='light'&&prefersDark);
  var background=resolved?dark:light;
  var root=document.documentElement;
  root.setAttribute('data-theme',theme);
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

export interface BootLoaderOptions {
  /** Element id; must match the hide rule below. */
  id?: string;
  /** English status label read before the app's i18n exists. */
  label?: string;
}

export interface BootLoader {
  /** Inline `<style>` content; the token stylesheet is not loaded yet. */
  style: string;
  /** Attributes for the injected `<div>` sibling of `#root`. */
  attrs: Record<string, string>;
  /** Inner HTML (the dots) for that `<div>`. */
  children: string;
}

/**
 * A tiny CSS-only loading indicator for the static HTML. A cold load (no
 * service worker yet, bundles still downloading) would otherwise paint an empty
 * page; this shows three pulsing dots on the themed background and disappears
 * the moment React fills `#root`, via `#root:not(:empty) ~ #<id>`.
 *
 * The colours come from the surface tokens as `var(--text-dim, <token>)`
 * fallbacks, so they are right before the stylesheet arrives and follow the
 * tokens afterwards. Motion is disabled under `prefers-reduced-motion`.
 *
 * Inject with Rsbuild `html.tags`:
 * `[{ tag: 'style', children: style, head: true }, { tag: 'div', attrs, children }]`.
 */
export function createBootLoader({
  id = 'boot-loader',
  label = 'Loading',
}: BootLoaderOptions = {}): BootLoader {
  const selector = `#${id}`;
  const light = SURFACES.light.textDim;
  const dark = SURFACES.dark.textDim;
  const gap = 'var(--space-2, 8px)';
  const dot = 'var(--space-2, 8px)';

  const style = `${selector}{position:fixed;inset:0;display:grid;place-items:center;pointer-events:none;color:var(--text-dim, ${light})}
${selector} .ui-boot__dots{display:flex;gap:${gap}}
${selector} .ui-boot__dot{width:${dot};height:${dot};border-radius:50%;background:currentColor;opacity:.25;animation:ui-boot-pulse 1s var(--ease, ease-in-out) infinite}
${selector} .ui-boot__dot:nth-child(2){animation-delay:.15s}
${selector} .ui-boot__dot:nth-child(3){animation-delay:.3s}
[data-theme='dark'] ${selector}{color:var(--text-dim, ${dark})}
@media (prefers-color-scheme: dark){[data-theme='system'] ${selector}{color:var(--text-dim, ${dark})}}
@media (prefers-reduced-motion: reduce){${selector} .ui-boot__dot{animation:none;opacity:.6}}
#root:not(:empty) ~ ${selector}{display:none}
@keyframes ui-boot-pulse{0%,100%{opacity:.25;transform:scale(.85)}50%{opacity:1;transform:scale(1)}}`;

  const children = `<span class="ui-boot__dots"><span class="ui-boot__dot"></span><span class="ui-boot__dot"></span><span class="ui-boot__dot"></span></span>`;

  return {
    style,
    attrs: { id, role: 'status', 'aria-label': label },
    children,
  };
}

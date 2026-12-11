/// <reference types="vite/client" />

/** Baked in at build time from package.json (see vite.config.ts). */
declare const __APP_VERSION__: string;

declare module "*.css";

declare module "*.module.css" {
  const classes: { readonly [key: string]: string };
  export default classes;
}

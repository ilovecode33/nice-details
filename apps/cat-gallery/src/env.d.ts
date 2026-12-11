/// <reference types="vite/client" />

/** Baked in at build time from package.json (see vite.config.ts). */
declare const __APP_VERSION__: string;

interface ImportMetaEnv {
  /** Static-manifest mode: URL of gallery manifest JSON (see src/manifest.ts). */
  readonly VITE_GALLERY_MANIFEST_URL?: string;
}

declare module "@ilovecode33/image-gallery-r2/package.json" {
  const pkg: { readonly name: string; readonly version: string };
  export default pkg;
}

declare module "*.css";

declare module "*.module.css" {
  const classes: { readonly [key: string]: string };
  export default classes;
}

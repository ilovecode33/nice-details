interface ImportMetaEnv {
  readonly PROD?: boolean;
  readonly DEV?: boolean;
  readonly PUBLIC_APP_VERSION?: string;
  readonly PUBLIC_PR_NUMBER?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare module "*.css";

/** Article sources, imported as raw Markdown strings. */
declare module "*.md" {
  const source: string;
  export default source;
}

declare module "*.module.css" {
  const classes: { readonly [key: string]: string };
  export default classes;
}

/// <reference types="@rsbuild/core/types" />

interface ImportMetaEnv {
  readonly PUBLIC_APP_VERSION?: string;
  readonly PUBLIC_PR_NUMBER?: string;
}

declare module '*.css';

/** Article sources, imported as raw Markdown strings. */
declare module '*.md' {
  const source: string;
  export default source;
}

declare module '*.module.css' {
  const classes: { readonly [key: string]: string };
  export default classes;
}

/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly PUBLIC_APP_VERSION?: string;
  readonly PUBLIC_PR_NUMBER?: string;
  readonly PUBLIC_BLOG_API_URL?: string;
}

declare module "*.css";

declare module "*.module.css" {
  const classes: { readonly [key: string]: string };
  export default classes;
}

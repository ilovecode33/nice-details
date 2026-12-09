/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly PUBLIC_APP_ENV?: string;
  readonly PUBLIC_APP_VERSION?: string;
  readonly PUBLIC_BUILD_TIME?: string;
  readonly PUBLIC_BUILD_BRANCH?: string;
  readonly PUBLIC_BUILD_COMMIT?: string;
  readonly PUBLIC_PR_NUMBER?: string;
  readonly PUBLIC_SYNC_URL?: string;
  readonly PUBLIC_POSTHOG_KEY?: string;
  readonly PUBLIC_POSTHOG_HOST?: string;
}

declare module "*.css";

declare module "*.module.css" {
  const classes: { readonly [key: string]: string };
  export default classes;
}

/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly PUBLIC_APP_ENV?: string;
  readonly PUBLIC_PR_NUMBER?: string;
  readonly PUBLIC_POSTHOG_KEY?: string;
  readonly PUBLIC_POSTHOG_HOST?: string;
}

declare module "*.css";
declare module "*.md" {
  const content: string;
  export default content;
}

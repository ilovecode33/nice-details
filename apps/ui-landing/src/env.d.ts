/// <reference types="vite/client" />

declare module "*.css";
declare module "*.md" {
  const content: string;
  export default content;
}

/** Article sources imported directly as raw Markdown strings. */
declare module "*.md" {
  const source: string;
  export default source;
}

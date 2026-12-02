/** Auto-discovered raw `.md` files injected at build/test time. */
declare module "virtual:blog-posts" {
  const entries: Array<{ slug: string; source: string }>;
  export default entries;
}

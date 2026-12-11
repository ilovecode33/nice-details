/**
 * Test-only stand-in for the `cloudflare:workers` virtual module, aliased in
 * vitest.config.mts. Production Workers get the real module from workerd.
 */
export class WorkerEntrypoint<E = unknown> {
  env: E;
  ctx: unknown;

  constructor(ctx: unknown, env: E) {
    this.ctx = ctx;
    this.env = env;
  }
}

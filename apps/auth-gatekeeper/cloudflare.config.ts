import { bindings, defineConfig } from "cf/config";

/**
 * Auth gatekeeper portal (migrated from wrangler.toml via `cf migrate`).
 *
 * One config, two modes: production (default) serves auth.ilovecode33.fyi
 * against the production D1; `--mode preview` serves the *-preview worker
 * against the preview D1 for PR previews. D1 schema migrations are applied
 * with `cf d1 migrations apply <database> --dir migrations` (cf does not
 * carry migrations_dir in config) — see the deploy workflows and
 * apps/cat-gallery/scripts/smoke-test.sh.
 */
export default defineConfig(({ mode }) => {
  const isPreview = mode === "preview";
  return {
    worker: {
      name: isPreview ? "auth-gatekeeper-preview" : "auth-gatekeeper",
      compatibilityDate: "2026-12-01",
      entrypoint: "src/worker/index.ts",
      assets: {
        notFoundHandling: "single-page-application",
      },
      domains: isPreview ? [] : ["auth.ilovecode33.fyi"],
      env: {
        AUTH_APPS_JSON: bindings.text(
          JSON.stringify([
            {
              id: "cat-gallery",
              origin: isPreview
                ? "https://cat-gallery-preview.2y6ddt55g7.workers.dev"
                : "https://cat.ilovecode33.fyi",
              secretEnv: "APP_SECRET_CAT_GALLERY",
            },
          ]),
        ),
        DB: bindings.d1({
          name: isPreview ? "auth-gatekeeper-preview" : "auth-gatekeeper",
          id: isPreview
            ? "8bc8be27-3496-41ca-b161-8063d1a40004"
            : "d5a595bc-03cb-488e-8249-07428855b133",
        }),
        ASSETS: bindings.assets(),
        AUTH_ADMIN_TOKEN: bindings.secret(),
        APP_SECRET_CAT_GALLERY: bindings.secret(),
      },
    },
  };
});

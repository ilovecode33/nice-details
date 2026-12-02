import { copyFileSync, mkdirSync, readdirSync, readFileSync } from "node:fs";
import { basename, dirname, extname, join, resolve } from "node:path";

const MIME_TYPES = {
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
};

/**
 * Injects head/body tags into `index.html` during dev and production builds.
 * @param {Array<{ tag: string, attrs?: Record<string, string | boolean | undefined>, children?: string, injectTo?: "head" | "body" | "head-prepend" | "body-prepend" }>} tags
 */
export function htmlTagsPlugin(tags) {
  return {
    name: "html-tags",
    transformIndexHtml: {
      order: "pre",
      handler(html) {
        return { html, tags };
      },
    },
  };
}

/**
 * Allows importing `.md` files directly as raw UTF-8 string modules.
 */
export function markdownRawPlugin() {
  return {
    name: "markdown-raw",
    enforce: "pre",
    transform(code, id) {
      const cleanId = id.split("?")[0];
      if (!cleanId.endsWith(".md")) return null;
      return {
        code: `export default ${JSON.stringify(code)};`,
        map: null,
      };
    },
  };
}

/**
 * Copies extra static files (such as workspace-provided service workers) into
 * `build.outDir` on build and serves them cleanly during `vite dev`.
 * @param {Array<{ from: string, to: string }>} entries
 */
export function copyFilesPlugin(entries) {
  let outDir = "dist";
  return {
    name: "copy-files",
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    configureServer(server) {
      for (const entry of entries) {
        const route = `/${entry.to.replace(/^\/+/, "")}`;
        const contentType = MIME_TYPES[extname(entry.to)] ?? "application/octet-stream";
        server.middlewares.use(route, (_req, res, next) => {
          try {
            const body = readFileSync(entry.from);
            res.setHeader("Content-Type", contentType);
            res.setHeader("Cache-Control", "no-store");
            res.end(body);
          } catch (error) {
            next(error);
          }
        });
      }
    },
    writeBundle() {
      for (const entry of entries) {
        const target = resolve(outDir, entry.to.replace(/^\/+/, ""));
        mkdirSync(dirname(target), { recursive: true });
        copyFileSync(entry.from, target);
      }
    },
  };
}

/**
 * Exposes all Markdown files in `postsDir` as raw `{ slug, source }` records
 * via `virtual:blog-posts` so content packages stay pure `.md` files.
 * @param {string} postsDir
 */
export function blogPostsCatalogPlugin(postsDir) {
  const virtualId = "virtual:blog-posts";
  const resolvedId = `\0${virtualId}`;

  return {
    name: "blog-posts-catalog",
    resolveId(id) {
      if (id === virtualId) return resolvedId;
      return null;
    },
    load(id) {
      if (id !== resolvedId) return null;
      const files = readdirSync(postsDir)
        .filter((file) => file.endsWith(".md"))
        .sort();
      const entries = files.map((file) => ({
        slug: basename(file, ".md"),
        source: readFileSync(join(postsDir, file), "utf8"),
      }));
      return `export default ${JSON.stringify(entries)};`;
    },
  };
}

/**
 * Shared frontend app builder, dev server, and preview server powered by Bun.
 *
 * Replaces `@rsbuild/core` and `@rsbuild/plugin-react` for `apps/*`. Each app
 * defines a `bun.app.ts` config exporting `defineAppConfig({ ... })`.
 *
 * Usage:
 *   bun ../../scripts/bun-build-app.ts build
 *   bun ../../scripts/bun-build-app.ts dev
 *   bun ../../scripts/bun-build-app.ts preview [--host 127.0.0.1] [--port 4173] [--strict-port]
 */
import { createHash } from "node:crypto";
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, watch } from "node:fs";
import type { FSWatcher } from "node:fs";
import { createRequire } from "node:module";
import { basename, dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type { AppConfig, AppConfigFactory, HtmlTag } from "./bun-app-config";
import { resolveAppVersion } from "./resolve-app-version";

const REPO_ROOT = fileURLToPath(new URL("..", import.meta.url));
const PACKAGES_DIR = join(REPO_ROOT, "packages");

function escapeHtmlAttr(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

function escapeHtmlText(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

function renderTag(tag: HtmlTag): string {
  const attrs = tag.attrs
    ? Object.entries(tag.attrs)
        .map(([k, v]) => ` ${k}="${escapeHtmlAttr(v)}"`)
        .join("")
    : "";
  if (tag.tag === "script") {
    return `<script${attrs}>${tag.children ?? ""}</script>`;
  }
  return `<${tag.tag}${attrs} />`;
}

const DEV_RELOAD_SCRIPT = `<script>(function(){try{var proto=location.protocol==="https:"?"wss:":"ws:";var ws=new WebSocket(proto+"//"+location.host+"/__bun_hmr");ws.onmessage=function(e){if(e.data==="reload")location.reload();};}catch(e){}})();</script>`;

async function prepareHtml(
  config: AppConfig,
  appRoot: string,
  options: { liveReload: boolean },
): Promise<{ htmlPath: string; htmlContent: string; preservedHeadLinks: string[] }> {
  const htmlPath = resolve(appRoot, config.html.template);
  const entryPath = resolve(appRoot, config.entry);
  const publicDir = join(appRoot, "public");
  let relEntry = relative(dirname(htmlPath), entryPath).replaceAll("\\", "/");
  if (!relEntry.startsWith(".")) relEntry = `./${relEntry}`;

  const rawHtml = await Bun.file(htmlPath).text();
  const hasTitle = /<title[\s>]/i.test(rawHtml);
  const headTags = [
    ...(hasTitle ? [] : [`<title>${escapeHtmlText(config.html.title)}</title>`]),
    ...(config.html.tags ?? []).map(renderTag),
  ].join("");

  // Bun's HTML bundler tries to resolve `<link href="/...">` relative to `src/`
  // and fails for static files that live in `public/`. Strip those links before
  // bundling and re-insert them verbatim into the emitted HTML `<head>`.
  const preservedHeadLinks: string[] = [];
  const rewriter = new HTMLRewriter()
    .on("title", {
      element(el) {
        el.setInnerContent(config.html.title);
      },
    })
    .on("head link[href]", {
      element(el) {
        const href = el.getAttribute("href");
        if (!href || !href.startsWith("/") || href.startsWith("//")) return;
        const candidate = join(publicDir, href.slice(1));
        if (!existsSync(candidate)) return;
        const attrs = [...el.attributes].map(([k, v]) => ` ${k}="${escapeHtmlAttr(v)}"`).join("");
        preservedHeadLinks.push(`<link${attrs} />`);
        el.remove();
      },
    })
    .on("head", {
      element(el) {
        if (headTags) el.append(headTags, { html: true });
      },
    })
    .on("body", {
      element(el) {
        el.append(`<script type="module" src="${escapeHtmlAttr(relEntry)}"></script>`, {
          html: true,
        });
        if (options.liveReload) {
          el.append(DEV_RELOAD_SCRIPT, { html: true });
        }
      },
    });

  const htmlContent = await rewriter.transform(new Response(rawHtml)).text();
  return { htmlPath, htmlContent, preservedHeadLinks };
}

async function restorePreservedLinks(html: string, preservedHeadLinks: string[]): Promise<string> {
  if (preservedHeadLinks.length === 0) return html;
  const snippet = preservedHeadLinks.join("");
  return await new HTMLRewriter()
    .on("head", {
      element(el) {
        el.append(snippet, { html: true });
      },
    })
    .transform(new Response(html))
    .text();
}

function splitCssTopLevelBlocks(css: string): string[] {
  const blocks: string[] = [];
  let depth = 0;
  let start = 0;
  let quote: string | null = null;
  let inComment = false;

  for (let i = 0; i < css.length; i += 1) {
    const ch = css[i];
    if (inComment) {
      if (ch === "*" && css[i + 1] === "/") {
        inComment = false;
        i += 1;
      }
      continue;
    }
    if (quote) {
      if (ch === "\\") {
        i += 1;
        continue;
      }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === "/" && css[i + 1] === "*") {
      inComment = true;
      i += 1;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (ch === "{") {
      depth += 1;
    } else if (ch === "}") {
      depth -= 1;
      if (depth === 0) {
        const block = css.slice(start, i + 1).trim();
        if (block) blocks.push(block);
        start = i + 1;
      }
    }
  }
  const rest = css.slice(start).trim();
  if (rest) blocks.push(rest);
  return blocks;
}

/**
 * Bun emits a separate CSS file for each dynamic `import()` chunk without
 * emitting a runtime loader for them, and duplicates shared design-system CSS
 * across chunks. Consolidate all emitted CSS into one deduplicated stylesheet
 * referenced by `index.html`.
 */
function deduplicateCssTexts(cssTexts: string[]): string {
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const text of cssTexts) {
    for (const block of splitCssTopLevelBlocks(text)) {
      if (!seen.has(block)) {
        seen.add(block);
        unique.push(block);
      }
    }
  }
  return unique.join("\n");
}

function copyDirContents(srcDir: string, destDir: string): void {
  if (!existsSync(srcDir)) return;
  for (const entry of readdirSync(srcDir, { withFileTypes: true })) {
    const srcPath = join(srcDir, entry.name);
    const destPath = join(destDir, entry.name);
    if (entry.isDirectory()) {
      mkdirSync(destPath, { recursive: true });
      copyDirContents(srcPath, destPath);
    } else if (entry.isFile()) {
      cpSync(srcPath, destPath);
    }
  }
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} kB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

async function runBuild(config: AppConfig, appRoot: string): Promise<void> {
  const start = performance.now();
  const distDir = join(appRoot, "dist");
  rmSync(distDir, { recursive: true, force: true });
  mkdirSync(distDir, { recursive: true });

  const { htmlPath, htmlContent, preservedHeadLinks } = await prepareHtml(config, appRoot, {
    liveReload: false,
  });
  const result = await Bun.build({
    entrypoints: [htmlPath],
    outdir: distDir,
    root: dirname(htmlPath),
    files: { [htmlPath]: htmlContent },
    target: "browser",
    splitting: true,
    minChunkSize: 16384,
    minify: true,
    publicPath: "/",
    naming: {
      entry: "[dir]/[name].[ext]",
      chunk: "static/[name]-[hash].[ext]",
      asset: "static/[name]-[hash].[ext]",
    },
    loader: config.loader,
    define: {
      "import.meta.env": JSON.stringify({ PROD: true, DEV: false }),
      "import.meta.env.PROD": "true",
      "import.meta.env.DEV": "false",
      "process.env.NODE_ENV": '"production"',
      ...config.define,
    },
  });

  if (!result.success) {
    for (const log of result.logs) console.error(log);
    process.exit(1);
  }

  const emittedHtmlPath = join(distDir, "index.html");
  const cssOutputs = result.outputs.filter((out) => out.path.endsWith(".css"));
  let htmlText = existsSync(emittedHtmlPath) ? await Bun.file(emittedHtmlPath).text() : "";

  if (cssOutputs.length > 1 && htmlText) {
    const primaryHrefMatch = htmlText.match(/<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"/);
    const primaryHref = primaryHrefMatch?.[1];
    const ordered = [...cssOutputs].sort((a, b) => {
      const aPrimary = primaryHref ? a.path.endsWith(primaryHref) : a.path.includes("/index-");
      const bPrimary = primaryHref ? b.path.endsWith(primaryHref) : b.path.includes("/index-");
      if (aPrimary !== bPrimary) return aPrimary ? -1 : 1;
      return a.path.localeCompare(b.path);
    });
    const mergedCss = deduplicateCssTexts(await Promise.all(ordered.map((out) => out.text())));
    const hash = createHash("sha256").update(mergedCss).digest("hex").slice(0, 8);
    const mergedRel = `static/index-${hash}.css`;
    for (const out of cssOutputs) rmSync(out.path, { force: true });
    await Bun.write(join(distDir, mergedRel), mergedCss);
    if (primaryHref) {
      htmlText = htmlText.replace(primaryHref, `/${mergedRel}`);
    }
  }

  if (preservedHeadLinks.length > 0 && htmlText) {
    htmlText = await restorePreservedLinks(htmlText, preservedHeadLinks);
  }
  if (htmlText) {
    await Bun.write(emittedHtmlPath, htmlText);
  }

  copyDirContents(join(appRoot, "public"), distDir);
  for (const item of config.copy ?? []) {
    const src = resolve(appRoot, item.from);
    const target = join(distDir, item.to ?? basename(src));
    mkdirSync(dirname(target), { recursive: true });
    cpSync(src, target);
  }

  const elapsed = (performance.now() - start).toFixed(0);
  const pkgName = JSON.parse(await Bun.file(join(appRoot, "package.json")).text()).name as string;
  const totalBytes = result.outputs.reduce((sum, out) => sum + out.size, 0);
  console.log(
    `Built ${pkgName} (${result.outputs.length} bundles, ${formatBytes(totalBytes)}) in ${elapsed}ms`,
  );
}

interface InMemoryBundle {
  assets: Map<string, { data: ArrayBuffer; type: string }>;
  error: string | null;
}

async function buildInMemory(config: AppConfig, appRoot: string): Promise<InMemoryBundle> {
  try {
    const { htmlPath, htmlContent, preservedHeadLinks } = await prepareHtml(config, appRoot, {
      liveReload: true,
    });
    const result = await Bun.build({
      entrypoints: [htmlPath],
      root: dirname(htmlPath),
      files: { [htmlPath]: htmlContent },
      target: "browser",
      splitting: true,
      minify: false,
      sourcemap: "inline",
      publicPath: "/",
      naming: {
        entry: "[dir]/[name].[ext]",
        chunk: "static/[name]-[hash].[ext]",
        asset: "static/[name]-[hash].[ext]",
      },
      loader: config.loader,
      define: {
        "import.meta.env": JSON.stringify({ PROD: false, DEV: true }),
        "import.meta.env.PROD": "false",
        "import.meta.env.DEV": "true",
        "process.env.NODE_ENV": '"development"',
        ...config.define,
      },
    });

    if (!result.success) {
      const msg = result.logs.map((l) => String(l)).join("\n");
      return { assets: new Map(), error: msg || "Build failed" };
    }

    const assets = new Map<string, { data: ArrayBuffer; type: string }>();
    const cssOutputs = result.outputs.filter((out) => out.path.endsWith(".css"));
    let devCssRoute: { routePath: string; data: ArrayBuffer; type: string } | null = null;
    if (cssOutputs.length > 1) {
      const ordered = [...cssOutputs].sort((a, b) => {
        const aPrimary = a.path.includes("/index-");
        const bPrimary = b.path.includes("/index-");
        if (aPrimary !== bPrimary) return aPrimary ? -1 : 1;
        return a.path.localeCompare(b.path);
      });
      const mergedCss = deduplicateCssTexts(await Promise.all(ordered.map((out) => out.text())));
      const hash = createHash("sha256").update(mergedCss).digest("hex").slice(0, 8);
      devCssRoute = {
        routePath: `/static/index-${hash}.css`,
        data: new TextEncoder().encode(mergedCss).buffer as ArrayBuffer,
        type: "text/css;charset=utf-8",
      };
      assets.set(devCssRoute.routePath, { data: devCssRoute.data, type: devCssRoute.type });
    }

    for (const out of result.outputs) {
      const routePath = "/" + out.path.replace(/^\.\//, "");
      if (devCssRoute && routePath.endsWith(".css")) continue;
      if (routePath === "/index.html") {
        let html = await out.text();
        if (devCssRoute) {
          html = html.replace(/href="(\/static\/[^"]+\.css)"/, `href="${devCssRoute.routePath}"`);
        }
        if (preservedHeadLinks.length > 0) {
          html = await restorePreservedLinks(html, preservedHeadLinks);
        }
        assets.set(routePath, {
          data: new TextEncoder().encode(html).buffer as ArrayBuffer,
          type: out.type,
        });
      } else {
        assets.set(routePath, { data: await out.arrayBuffer(), type: out.type });
      }
    }
    return { assets, error: null };
  } catch (err) {
    return { assets: new Map(), error: err instanceof Error ? err.message : String(err) };
  }
}

function resolveCopyMap(config: AppConfig, appRoot: string): Map<string, string> {
  const map = new Map<string, string>();
  for (const item of config.copy ?? []) {
    const src = resolve(appRoot, item.from);
    const destRel = "/" + (item.to ?? basename(src)).replace(/^\/+/, "");
    map.set(destRel, src);
  }
  return map;
}

function resolveStaticDiskFile(
  pathname: string,
  roots: string[],
  copyMap: Map<string, string>,
): string | null {
  const mapped = copyMap.get(pathname);
  if (mapped && existsSync(mapped)) return mapped;

  const rel = pathname.replace(/^\/+/, "");
  if (!rel || rel.includes("..")) return null;
  for (const root of roots) {
    const candidate = join(root, rel);
    if (existsSync(candidate) && statSync(candidate).isFile()) {
      return candidate;
    }
  }
  return null;
}

function isSpaNavigation(pathname: string, accept: string | null): boolean {
  if (pathname === "/") return true;
  if (extnameFromPath(pathname)) return false;
  return !accept || accept.includes("text/html") || accept.includes("*/*");
}

function extnameFromPath(pathname: string): string {
  const last = pathname.split("/").pop() ?? "";
  const dot = last.lastIndexOf(".");
  return dot > 0 ? last.slice(dot) : "";
}

async function runDev(config: AppConfig, appRoot: string): Promise<void> {
  const copyMap = resolveCopyMap(config, appRoot);
  const publicDir = join(appRoot, "public");
  let bundle = await buildInMemory(config, appRoot);
  if (bundle.error) console.error(bundle.error);

  const clients = new Set<Bun.ServerWebSocket<unknown>>();

  const server = Bun.serve({
    port: config.server.port,
    hostname: "127.0.0.1",
    websocket: {
      open(ws) {
        clients.add(ws);
      },
      close(ws) {
        clients.delete(ws);
      },
      message() {},
    },
    fetch(req, srv) {
      const url = new URL(req.url);
      if (url.pathname === "/__bun_hmr") {
        if (srv.upgrade(req)) return undefined;
        return new Response("Upgrade failed", { status: 400 });
      }

      if (bundle.error) {
        return new Response(`<pre>${escapeHtmlText(bundle.error)}</pre>`, {
          status: 500,
          headers: { "Content-Type": "text/html; charset=utf-8" },
        });
      }

      const pathname = url.pathname === "/" ? "/index.html" : url.pathname;
      const inMemory = bundle.assets.get(pathname);
      if (inMemory) {
        return new Response(inMemory.data, {
          headers: {
            "Content-Type": inMemory.type,
            "Cache-Control": "no-store",
          },
        });
      }

      const diskFile = resolveStaticDiskFile(url.pathname, [publicDir], copyMap);
      if (diskFile) {
        return new Response(Bun.file(diskFile), {
          headers: { "Cache-Control": "no-store" },
        });
      }

      if (
        config.server.historyApiFallback &&
        isSpaNavigation(url.pathname, req.headers.get("accept"))
      ) {
        const index = bundle.assets.get("/index.html");
        if (index) {
          return new Response(index.data, {
            headers: {
              "Content-Type": index.type,
              "Cache-Control": "no-store",
            },
          });
        }
      }

      return new Response("Not Found", { status: 404 });
    },
  });

  console.log(`Dev server running at ${server.url}`);

  const watchers: FSWatcher[] = [];
  let timer: ReturnType<typeof setTimeout> | null = null;
  const triggerRebuild = () => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(async () => {
      const next = await buildInMemory(config, appRoot);
      bundle = next;
      if (next.error) {
        console.error(next.error);
      }
      for (const client of clients) {
        client.send("reload");
      }
    }, 80);
  };

  for (const dir of [join(appRoot, "src"), publicDir]) {
    if (existsSync(dir)) {
      watchers.push(watch(dir, { recursive: true }, triggerRebuild));
    }
  }
  if (existsSync(PACKAGES_DIR)) {
    for (const entry of readdirSync(PACKAGES_DIR, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const pkgDist = join(PACKAGES_DIR, entry.name, "dist");
      if (existsSync(pkgDist)) {
        watchers.push(watch(pkgDist, { recursive: true }, triggerRebuild));
      }
    }
  }

  const shutdown = () => {
    for (const w of watchers) w.close();
    server.stop(true);
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

interface PreviewFlags {
  host: string;
  port: number;
  strictPort: boolean;
}

function parsePreviewFlags(argv: string[], defaultPort: number): PreviewFlags {
  let host = "127.0.0.1";
  let port = defaultPort;
  let strictPort = false;

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--strict-port") {
      strictPort = true;
    } else if (arg === "--host" && argv[i + 1]) {
      host = argv[++i];
    } else if (arg.startsWith("--host=")) {
      host = arg.slice("--host=".length);
    } else if (arg === "--port" && argv[i + 1]) {
      port = Number(argv[++i]);
    } else if (arg.startsWith("--port=")) {
      port = Number(arg.slice("--port=".length));
    }
  }
  return { host, port, strictPort };
}

function runPreview(config: AppConfig, appRoot: string, argv: string[]): void {
  const distDir = join(appRoot, "dist");
  if (!existsSync(distDir)) {
    console.error(`Missing ${distDir}. Run \`bun run build\` first.`);
    process.exit(1);
  }

  const flags = parsePreviewFlags(argv, config.server.port);

  const startServer = (port: number) =>
    Bun.serve({
      hostname: flags.host,
      port,
      fetch(req) {
        const url = new URL(req.url);
        const target = url.pathname === "/" ? "/index.html" : url.pathname;
        const rel = target.replace(/^\/+/, "");
        if (!rel.includes("..")) {
          const candidate = join(distDir, rel);
          if (existsSync(candidate) && statSync(candidate).isFile()) {
            const headers: Record<string, string> = {};
            if (target.startsWith("/static/")) {
              headers["Cache-Control"] = "public, max-age=31536000, immutable";
            } else if (target === "/sw.js" || target === "/index.html") {
              headers["Cache-Control"] = "no-store";
            }
            return new Response(Bun.file(candidate), { headers });
          }
        }

        if (
          config.server.historyApiFallback &&
          isSpaNavigation(url.pathname, req.headers.get("accept"))
        ) {
          const indexFile = join(distDir, "index.html");
          if (existsSync(indexFile)) {
            return new Response(Bun.file(indexFile), {
              headers: { "Cache-Control": "no-store" },
            });
          }
        }

        return new Response("Not Found", { status: 404 });
      },
    });

  let server: ReturnType<typeof Bun.serve> | null = null;
  let port = flags.port;
  for (let attempt = 0; attempt < (flags.strictPort ? 1 : 20); attempt += 1) {
    try {
      server = startServer(port);
      break;
    } catch (err) {
      if (flags.strictPort || attempt === 19) throw err;
      port += 1;
    }
  }

  if (server) {
    console.log(`Preview server running at ${server.url}`);
  }

  const shutdown = () => {
    server?.stop(true);
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

if (import.meta.main) {
  const [command, ...rest] = process.argv.slice(2);
  const appRoot = process.cwd();
  const configPath = join(appRoot, "bun.app.ts");
  if (!existsSync(configPath)) {
    console.error(`Missing ${configPath}`);
    process.exit(1);
  }
  const mod = (await import(pathToFileURL(configPath).href)) as { default: AppConfigFactory };
  const appRequire = createRequire(configPath);
  const config =
    typeof mod.default === "function"
      ? mod.default({
          env: process.env,
          resolve: (specifier) => appRequire.resolve(specifier),
          resolveVersion: resolveAppVersion,
        })
      : mod.default;

  if (command === "build") {
    await runBuild(config, appRoot);
  } else if (command === "dev") {
    await runDev(config, appRoot);
  } else if (command === "preview") {
    runPreview(config, appRoot, rest);
  } else {
    console.error(`Unknown command: ${command ?? "(none)"}. Expected build | dev | preview.`);
    process.exit(1);
  }
}

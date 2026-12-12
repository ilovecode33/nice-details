import { classifyWorker, KNOWLEDGE_LINKS, REGISTERED_APPS } from "./registry";

interface Env {
  CF_API_TOKEN?: string;
  CF_ACCOUNT_ID?: string;
}

const GITHUB_REPO = "ilovecode33/nice-details";
const CACHE_TTL_MS = 120_000;

interface PullRequestSummary {
  number: number;
  title: string;
  url: string;
  headRef: string;
  baseRef: string;
  author: string;
  updatedAt: string;
  checks: "passing" | "failing" | "pending" | "none";
}

interface PreviewEntry {
  appId: string;
  label: string;
  kind: "worker" | "pages";
  slug: string;
  url?: string;
  createdAt?: string;
}

interface Summary {
  generatedAt: string;
  production: Array<{
    appId: string;
    label: string;
    kind: string;
    url?: string;
    workflow: string;
  }>;
  previews: PreviewEntry[];
  unknownWorkers: string[];
  pullRequests: PullRequestSummary[];
  githubError?: string;
  cloudflare: {
    configured: boolean;
    error?: string;
    workersTotal?: number;
    d1: Array<{ name: string; createdAt?: string; tables?: number; size?: number }>;
    r2Buckets: string[];
    pages: Array<{
      project: string;
      subdomain?: string;
      domains: string[];
      latestPreview?: { url: string; createdAt?: string; branch?: string };
    }>;
    errors: string[];
  };
  knowledge: typeof KNOWLEDGE_LINKS;
}

let cache: { at: number; data: Summary } | null = null;

async function githubJson<T>(path: string): Promise<T> {
  const response = await fetch(`https://api.github.com/repos/${GITHUB_REPO}${path}`, {
    headers: {
      accept: "application/vnd.github+json",
      "user-agent": "dev-dashboard-worker",
    },
  });
  if (!response.ok) throw new Error(`GitHub ${path} failed with ${response.status}`);
  return (await response.json()) as T;
}

interface GhPull {
  number: number;
  title: string;
  html_url: string;
  head: { ref: string; sha: string };
  base: { ref: string };
  user?: { login: string };
  updated_at: string;
}

async function fetchPullRequests(): Promise<PullRequestSummary[]> {
  const pulls = await githubJson<GhPull[]>("/pulls?state=open&per_page=100");
  return Promise.all(
    pulls.map(async (pr) => {
      let checks: PullRequestSummary["checks"] = "none";
      try {
        const runs = await githubJson<{
          total_count: number;
          check_runs: Array<{ status: string; conclusion: string | null }>;
        }>(`/commits/${pr.head.sha}/check-runs?per_page=100`);
        if (runs.total_count > 0) {
          const failed = runs.check_runs.some(
            (r) =>
              r.status === "completed" &&
              r.conclusion !== "success" &&
              r.conclusion !== "skipped" &&
              r.conclusion !== "neutral",
          );
          const pending = runs.check_runs.some((r) => r.status !== "completed");
          checks = failed ? "failing" : pending ? "pending" : "passing";
        }
      } catch {
        checks = "none";
      }
      return {
        number: pr.number,
        title: pr.title,
        url: pr.html_url,
        headRef: pr.head.ref,
        baseRef: pr.base.ref,
        author: pr.user?.login ?? "",
        updatedAt: pr.updated_at,
        checks,
      };
    }),
  );
}

async function cfJson<T>(env: Env, path: string): Promise<T> {
  const response = await fetch(`https://api.cloudflare.com/client/v4${path}`, {
    headers: {
      authorization: `Bearer ${env.CF_API_TOKEN}`,
      "content-type": "application/json",
    },
  });
  const body = (await response.json()) as {
    success: boolean;
    result: T;
    errors?: Array<{ message: string }>;
  };
  if (!response.ok || !body.success) {
    throw new Error(
      body.errors?.[0]?.message ?? `Cloudflare ${path} failed with ${response.status}`,
    );
  }
  return body.result;
}

interface CfWorkerScript {
  id: string;
}
interface CfD1Db {
  name: string;
  created_at?: string;
  num_tables?: number;
  file_size?: number;
}
interface CfPagesProject {
  name: string;
  subdomain?: string;
  domains?: string[];
}
interface CfPagesDeployment {
  url: string;
  environment?: string;
  created_on?: string;
  deployment_trigger?: { metadata?: { branch?: string } };
}

async function buildSummary(env: Env): Promise<Summary> {
  const errors: string[] = [];
  const section = async <T>(label: string, fn: () => Promise<T>, fallback: T): Promise<T> => {
    try {
      return await fn();
    } catch (err) {
      errors.push(`${label}: ${(err as Error).message}`);
      return fallback;
    }
  };

  const pullRequests = await section("github pulls", fetchPullRequests, [] as PullRequestSummary[]);

  const cloudflare: Summary["cloudflare"] = {
    configured: Boolean(env.CF_API_TOKEN && env.CF_ACCOUNT_ID),
    d1: [],
    r2Buckets: [],
    pages: [],
    errors: [],
  };
  const previews: PreviewEntry[] = [];
  const unknownWorkers: string[] = [];

  if (cloudflare.configured) {
    const account = env.CF_ACCOUNT_ID!;
    const [scripts, subdomainResult] = await Promise.all([
      section(
        "workers list",
        () => cfJson<CfWorkerScript[]>(env, `/accounts/${account}/workers/scripts`),
        [] as CfWorkerScript[],
      ),
      section(
        "workers subdomain",
        () => cfJson<{ subdomain: string }>(env, `/accounts/${account}/workers/subdomain`),
        null,
      ),
    ]);
    const subdomain = subdomainResult?.subdomain;
    cloudflare.workersTotal = scripts.length;
    for (const script of scripts) {
      const classified = classifyWorker(script.id);
      if (classified.kind === "branch-preview" || classified.kind === "shared-preview") {
        previews.push({
          appId: classified.app.id,
          label: classified.app.label,
          kind: "worker",
          slug: classified.kind === "shared-preview" ? "preview" : classified.slug,
          url: subdomain ? `https://${script.id}.${subdomain}.workers.dev` : undefined,
        });
      } else if (classified.kind === "unknown") {
        unknownWorkers.push(script.id);
      }
    }

    cloudflare.d1 = await section(
      "d1 list",
      async () =>
        (await cfJson<CfD1Db[]>(env, `/accounts/${account}/d1/database?per_page=100`)).map(
          (db) => ({
            name: db.name,
            createdAt: db.created_at,
            tables: db.num_tables,
            size: db.file_size,
          }),
        ),
      [],
    );
    cloudflare.r2Buckets = await section(
      "r2 buckets",
      async () =>
        (
          await cfJson<{ buckets: Array<{ name: string }> }>(env, `/accounts/${account}/r2/buckets`)
        ).buckets.map((b) => b.name),
      [],
    );

    const projects = await section(
      "pages projects",
      () => cfJson<CfPagesProject[]>(env, `/accounts/${account}/pages/projects`),
      [] as CfPagesProject[],
    );
    for (const project of projects) {
      const deployments = await section(
        `pages deployments ${project.name}`,
        () =>
          cfJson<CfPagesDeployment[]>(
            env,
            `/accounts/${account}/pages/projects/${project.name}/deployments?per_page=5`,
          ),
        [] as CfPagesDeployment[],
      );
      const latestPreview = deployments.find((d) => d.environment === "preview");
      cloudflare.pages.push({
        project: project.name,
        subdomain: project.subdomain,
        domains: project.domains ?? [],
        latestPreview: latestPreview
          ? {
              url: latestPreview.url,
              createdAt: latestPreview.created_on,
              branch: latestPreview.deployment_trigger?.metadata?.branch,
            }
          : undefined,
      });
      const app = REGISTERED_APPS.find((a) => a.pagesProject === project.name);
      if (latestPreview && app) {
        previews.push({
          appId: app.id,
          label: app.label,
          kind: "pages",
          slug: latestPreview.deployment_trigger?.metadata?.branch ?? "preview",
          url: latestPreview.url,
          createdAt: latestPreview.created_on,
        });
      }
    }
    cloudflare.errors = errors;
  } else {
    cloudflare.error =
      "Cloudflare API token not configured on this deployment (set CF_API_TOKEN / CF_ACCOUNT_ID secrets).";
  }

  const production = REGISTERED_APPS.map((app) => ({
    appId: app.id,
    label: app.label,
    kind: app.kind,
    url: app.prodUrl,
    workflow: app.workflow,
  }));

  return {
    generatedAt: new Date().toISOString(),
    production,
    previews,
    unknownWorkers,
    pullRequests,
    githubError: errors.find((e) => e.startsWith("github pulls"))?.replace("github pulls: ", ""),
    cloudflare,
    knowledge: KNOWLEDGE_LINKS,
  };
}

async function getSummary(env: Env): Promise<Summary> {
  const now = Date.now();
  if (cache && now - cache.at < CACHE_TTL_MS) return cache.data;
  const data = await buildSummary(env);
  cache = { at: now, data };
  return data;
}

const PAGE = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Dev Dashboard — ilovecode33</title>
<style>
:root { color-scheme: light dark; --bg:#f6f6f4; --card:#fff; --ink:#191919; --dim:#5c5c58; --line:#e2e2dc; --accent:#b3541e; --ok:#1a7f37; --bad:#c0392b; --warn:#b07d10; }
@media (prefers-color-scheme: dark) { :root { --bg:#121210; --card:#1c1c1a; --ink:#eceae4; --dim:#a5a29a; --line:#33332f; } }
* { box-sizing: border-box; }
body { margin:0; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; background:var(--bg); color:var(--ink); }
main { max-width:1100px; margin:0 auto; padding: calc(20px + env(safe-area-inset-top)) 16px calc(40px + env(safe-area-inset-bottom)); display:grid; gap:20px; }
header { display:flex; flex-wrap:wrap; gap:8px 16px; align-items:baseline; justify-content:space-between; }
h1 { font-size:22px; margin:0; } h2 { font-size:16px; margin:0 0 10px; }
.meta { color:var(--dim); font-size:13px; }
section { background:var(--card); border:1px solid var(--line); border-radius:12px; padding:16px; }
table { border-collapse:collapse; width:100%; font-size:14px; }
th, td { text-align:left; padding:7px 8px; border-bottom:1px solid var(--line); vertical-align:top; }
th { color:var(--dim); font-weight:600; font-size:12px; text-transform:uppercase; letter-spacing:.04em; }
a { color:var(--accent); } .dim { color:var(--dim); }
.badge { display:inline-block; padding:1px 8px; border-radius:999px; font-size:12px; border:1px solid var(--line); }
.badge.ok { color:var(--ok); } .badge.bad { color:var(--bad); } .badge.pending { color:var(--warn); }
.chips { display:flex; flex-wrap:wrap; gap:6px; margin:0; padding:0; list-style:none; }
.chips li { border:1px solid var(--line); border-radius:999px; padding:3px 10px; font-size:13px; }
.grid { display:grid; gap:10px; grid-template-columns:repeat(auto-fill,minmax(min(100%,260px),1fr)); }
.know { border:1px solid var(--line); border-radius:10px; padding:12px; }
.know p { margin:4px 0 0; color:var(--dim); font-size:13px; }
.err { border:1px solid var(--bad); border-radius:10px; padding:10px 12px; color:var(--bad); font-size:13px; }
button { min-height:44px; padding:0 16px; border-radius:999px; border:1px solid var(--line); background:var(--card); color:var(--ink); font-size:14px; cursor:pointer; }
</style>
</head>
<body>
<main>
<header>
<div><h1>Dev Dashboard</h1><div class="meta" id="generated"></div></div>
<button type="button" id="refresh">Refresh</button>
</header>
<div id="errors"></div>
<section><h2>Production environments</h2><div id="production"></div></section>
<section><h2>Active previews</h2><div id="previews"></div></section>
<section><h2>Open pull requests</h2><div id="pulls"></div></section>
<section><h2>Cloudflare resources</h2><div id="cloudflare"></div></section>
<section><h2>Knowledge</h2><div class="grid" id="knowledge"></div></section>
</main>
<script>
function el(tag, text, cls) { var n = document.createElement(tag); if (text) n.textContent = text; if (cls) n.className = cls; return n; }
function table(heads, rows) {
  var t = document.createElement("table"); var thead = document.createElement("thead"); var hr = document.createElement("tr");
  heads.forEach(function (h) { hr.appendChild(el("th", h)); }); thead.appendChild(hr); t.appendChild(thead);
  var tbody = document.createElement("tbody");
  rows.forEach(function (row) { var tr = document.createElement("tr"); row.forEach(function (cell) { var td = document.createElement("td"); if (cell instanceof Node) td.appendChild(cell); else td.textContent = cell || "-"; tr.appendChild(td); }); tbody.appendChild(tr); });
  t.appendChild(tbody); return t;
}
function link(url, text) { var a = el("a", text || url); a.href = url; a.target = "_blank"; a.rel = "noopener"; return a; }
function render(data) {
  document.getElementById("generated").textContent = "Generated " + data.generatedAt + " · cached 2 min server-side";
  var errors = document.getElementById("errors"); errors.textContent = "";
  if (data.githubError) errors.appendChild(el("div", "GitHub: " + data.githubError, "err"));
  if (data.cloudflare.error) errors.appendChild(el("div", "Cloudflare: " + data.cloudflare.error, "err"));
  (data.cloudflare.errors || []).forEach(function (e) { errors.appendChild(el("div", "Cloudflare: " + e, "err")); });

  var prod = document.getElementById("production"); prod.textContent = "";
  prod.appendChild(table(["App", "Kind", "Production URL", "Deploy workflow"], data.production.map(function (a) {
    return [a.label, a.kind, a.url ? link(a.url) : "-", a.workflow];
  })));

  var previews = document.getElementById("previews"); previews.textContent = "";
  if (data.previews.length === 0) { previews.appendChild(el("p", "No active previews discovered.", "dim")); }
  else {
    previews.appendChild(table(["App", "Slug / branch", "Kind", "Preview URL"], data.previews.map(function (p) {
      return [p.label, p.slug, p.kind, p.url ? link(p.url) : "-"];
    })));
  }
  if (data.unknownWorkers.length) {
    var p = el("p", "", "dim"); p.appendChild(document.createTextNode("Other workers: "));
    var ul = el("ul", "", "chips"); data.unknownWorkers.forEach(function (w) { ul.appendChild(el("li", w)); });
    p.appendChild(ul); previews.appendChild(p);
  }

  var pulls = document.getElementById("pulls"); pulls.textContent = "";
  if (data.pullRequests.length === 0) { pulls.appendChild(el("p", "No open pull requests.", "dim")); }
  else {
    pulls.appendChild(table(["PR", "Title", "Branch", "Checks"], data.pullRequests.map(function (pr) {
      var badge = el("span", pr.checks, "badge " + (pr.checks === "passing" ? "ok" : pr.checks === "failing" ? "bad" : pr.checks === "pending" ? "pending" : ""));
      return [link(pr.url, "#" + pr.number + " " + pr.title), pr.headRef + " → " + pr.baseRef, pr.author, badge];
    })));
  }

  var cf = document.getElementById("cloudflare"); cf.textContent = "";
  if (!data.cloudflare.configured) { cf.appendChild(el("p", "Not configured on this deployment.", "dim")); }
  else {
    cf.appendChild(el("p", "Workers: " + (data.cloudflare.workersTotal ?? "-") + " total · D1: " + data.cloudflare.d1.length + " · R2 buckets: " + data.cloudflare.r2Buckets.length, "dim"));
    if (data.cloudflare.d1.length) cf.appendChild(table(["D1 database", "Created", "Tables"], data.cloudflare.d1.map(function (d) { return [d.name, d.createdAt || "-", String(d.tables ?? "-")]; })));
    if (data.cloudflare.r2Buckets.length) {
      var h = el("p", "", "dim"); h.appendChild(document.createTextNode("R2 buckets: "));
      var ul2 = el("ul", "", "chips"); data.cloudflare.r2Buckets.forEach(function (b) { ul2.appendChild(el("li", b)); });
      h.appendChild(ul2); cf.appendChild(h);
    }
    if (data.cloudflare.pages.length) cf.appendChild(table(["Pages project", "Domains", "Latest preview"], data.cloudflare.pages.map(function (pg) {
      return [pg.project, pg.domains.join(", ") || pg.subdomain || "-", pg.latestPreview ? link(pg.latestPreview.url) : "-"];
    })));
  }

  var know = document.getElementById("knowledge"); know.textContent = "";
  data.knowledge.forEach(function (k) {
    var card = el("div", "", "know");
    card.appendChild(link(k.href, k.title));
    card.appendChild(el("p", k.description));
    know.appendChild(card);
  });
}
async function load() {
  try {
    var r = await fetch("/api/summary", { headers: { accept: "application/json" } });
    if (!r.ok) throw new Error("summary failed: " + r.status);
    render(await r.json());
  } catch (e) {
    document.getElementById("errors").appendChild(el("div", String(e), "err"));
  }
}
document.getElementById("refresh").addEventListener("click", load);
load();
</script>
</body>
</html>`;

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/healthz") return new Response("ok");
    if (url.pathname === "/api/summary") {
      const data = await getSummary(env).catch((err) => {
        cache = null;
        throw err;
      });
      return Response.json(data, {
        headers: { "cache-control": "public, max-age=60" },
      });
    }
    return new Response(PAGE, {
      headers: {
        "content-type": "text/html; charset=utf-8",
        "cache-control": "public, max-age=60",
      },
    });
  },
};

/**
 * Static registry of the repository's deployed surfaces plus the pure
 * helpers that classify live Cloudflare resource names into them.
 * Live state (which previews exist, PR checks, resource counts) is
 * fetched at request time by the Worker; this file is only the stable
 * map from names to apps.
 */

export type AppKind = "worker" | "pages";

export interface RegisteredApp {
  id: string;
  label: string;
  kind: AppKind;
  /** Production URL when it is a stable custom domain. */
  prodUrl?: string;
  /** Cloudflare Worker script name (production) for worker apps. */
  workerBase?: string;
  /** Cloudflare Pages project name for pages apps. */
  pagesProject?: string;
  /** Deploy workflow file that owns this app. */
  workflow: string;
}

export const REGISTERED_APPS: RegisteredApp[] = [
  {
    id: "cat-gallery",
    label: "Cat Gallery",
    kind: "worker",
    prodUrl: "https://cat.ilovecode33.fyi/show",
    workerBase: "cat-gallery",
    workflow: "deploy-cat-gallery.yml",
  },
  {
    id: "auth-gatekeeper",
    label: "Auth Gatekeeper",
    kind: "worker",
    prodUrl: "https://auth.ilovecode33.fyi",
    workerBase: "auth-gatekeeper",
    workflow: "deploy-auth-gatekeeper.yml",
  },
  {
    id: "okr-realtime",
    label: "OKR Realtime",
    kind: "worker",
    workerBase: "ilovecode33-okr-realtime",
    workflow: "deploy-okr-realtime.yml",
  },
  {
    id: "blog-api",
    label: "Blog API",
    kind: "worker",
    workerBase: "ilovecode33-blog-api",
    workflow: "deploy-blog-api.yml",
  },
  {
    id: "ui-landing",
    label: "UI Landing",
    kind: "pages",
    pagesProject: "ilovecode33-ui",
    workflow: "deploy-ui-landing.yml",
  },
  {
    id: "okr-web",
    label: "OKR Web",
    kind: "pages",
    pagesProject: "ilovecode33-okr-web",
    workflow: "deploy-okr-web.yml",
  },
  {
    id: "blog",
    label: "Blog",
    kind: "pages",
    pagesProject: "ilovecode33-blog",
    workflow: "deploy-blog.yml",
  },
  {
    id: "dev-dashboard",
    label: "Dev Dashboard",
    kind: "worker",
    prodUrl: "https://dev-dashboard.ilovecode33.fyi",
    workerBase: "dev-dashboard",
    workflow: "deploy-dev-dashboard.yml",
  },
];

/** Same slug algorithm the preview workflows use for branch names. */
export function slugifyBranch(raw: string): string {
  const slug = raw
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
  return slug || "preview";
}

export type WorkerClass =
  | { kind: "production"; app: RegisteredApp }
  | { kind: "shared-preview"; app: RegisteredApp }
  | { kind: "branch-preview"; app: RegisteredApp; slug: string }
  | { kind: "unknown" };

const WORKER_APPS: Array<RegisteredApp & { workerBase: string }> = REGISTERED_APPS.filter(
  (app): app is RegisteredApp & { workerBase: string } => Boolean(app.workerBase),
).sort((a, b) => b.workerBase.length - a.workerBase.length);

/** Classify a Worker script name against the registry (longest base wins). */
export function classifyWorker(name: string): WorkerClass {
  for (const app of WORKER_APPS) {
    const base = app.workerBase;
    if (name === base) return { kind: "production", app };
    if (name === `${base}-preview`) return { kind: "shared-preview", app };
    if (name.startsWith(`${base}-`)) {
      return { kind: "branch-preview", app, slug: name.slice(base.length + 1) };
    }
  }
  return { kind: "unknown" };
}

export interface KnowledgeLink {
  title: string;
  href: string;
  description: string;
}

const REPO_BLOB = "https://github.com/ilovecode33/nice-details/blob/main";

export const KNOWLEDGE_LINKS: KnowledgeLink[] = [
  {
    title: "AI rules index",
    href: `${REPO_BLOB}/packages/ai-rules/README.md`,
    description: "The rule documents agents and developers work from, grouped by topic.",
  },
  {
    title: "Agent entry point (AGENTS.md)",
    href: `${REPO_BLOB}/AGENTS.md`,
    description: "Design principles, workflow rules, and the definition of done.",
  },
  {
    title: "Releasing & version SOP",
    href: `${REPO_BLOB}/RELEASING.md`,
    description: "Changesets configuration, batching through preview, and the release flow.",
  },
  {
    href: `${REPO_BLOB}/packages/ai-rules/03-architecture/02-data-migrations.md`,
    title: "Data migrations",
    description: "Schema versioning and compatibility rules for every persisted store.",
  },
  {
    href: `${REPO_BLOB}/packages/ai-rules/04-workflow/03-deployment.md`,
    title: "Deployment workflows",
    description: "How preview and production deploys are wired per app.",
  },
  {
    href: `${REPO_BLOB}/packages/ai-rules/04-workflow/08-task-graph.md`,
    title: "Task graphs and parallel waves",
    description: "Why work is scheduled as dependency graphs, with the measured CI verdict.",
  },
];

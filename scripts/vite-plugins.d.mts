import type { HtmlTagDescriptor, Plugin } from "vite";

export function htmlTagsPlugin(tags: HtmlTagDescriptor[]): Plugin;
export function markdownRawPlugin(): Plugin;
export function copyFilesPlugin(entries: Array<{ from: string; to: string }>): Plugin;
export function blogPostsCatalogPlugin(postsDir: string): Plugin;

export interface HtmlTag {
  tag: "meta" | "link" | "script";
  attrs?: Record<string, string>;
  children?: string;
}

export interface CopyEntry {
  from: string;
  to?: string;
}

export interface AppConfig {
  entry: string;
  html: {
    template: string;
    title: string;
    tags?: HtmlTag[];
  };
  define?: Record<string, string>;
  loader?: Record<string, "text" | "file" | "js" | "jsx" | "ts" | "tsx" | "json" | "css">;
  copy?: CopyEntry[];
  server: {
    port: number;
    historyApiFallback?: boolean;
  };
}

export interface AppConfigContext {
  env: Record<string, string | undefined>;
  resolve: (specifier: string) => string;
  resolveVersion: (packageJsonUrl: URL) => string;
}

export type AppConfigFactory = AppConfig | ((context: AppConfigContext) => AppConfig);

export function defineAppConfig(config: AppConfigFactory): AppConfigFactory {
  return config;
}

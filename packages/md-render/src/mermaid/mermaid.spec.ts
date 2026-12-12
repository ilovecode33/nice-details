import { describe, expect, test } from "vitest";
import { renderMarkdown, renderMarkdownDocument } from "../render";
import { layoutMermaidFlowchart, parseMermaidFlowchart, renderMermaidFlowchart } from "./index";

describe("parseMermaidFlowchart", () => {
  test("parses directions, shapes, multi-line labels, tones, subgraphs, and chained edges", () => {
    const graph = parseMermaidFlowchart(`
      %% UIFoundation flow
      flowchart TD
        classDef accent fill:#fff
        Root["UIFoundation<br/>styles.css + reset"]:::primary
        subgraph Providers["Context Providers"]
          Theme("ThemeProvider"):::accent --> Accent(["AccentProvider"]):::accent --> Locale[["LocaleContext"]]
        end
        Locale -.->|useLocale()| App{{"App UI"}}
        Root ==> Theme
    `);

    expect(graph).not.toBeNull();
    expect(graph!.direction).toBe("TD");
    expect(graph!.nodes.map((node) => [node.id, node.shape, node.tone])).toEqual([
      ["Root", "rect", "primary"],
      ["Theme", "rounded", "accent"],
      ["Accent", "stadium", "accent"],
      ["Locale", "subroutine", "default"],
      ["App", "diamond", "default"],
    ]);
    expect(graph!.nodes[0].lines).toEqual(["UIFoundation", "styles.css + reset"]);
    expect(graph!.subgraphs).toEqual([
      { id: "Providers", title: "Context Providers", nodeIds: ["Theme", "Accent", "Locale"] },
    ]);
    expect(graph!.edges).toEqual([
      { from: "Theme", to: "Accent", label: undefined, style: "solid" },
      { from: "Accent", to: "Locale", label: undefined, style: "solid" },
      { from: "Locale", to: "App", label: "useLocale()", style: "dashed" },
      { from: "Root", to: "Theme", label: undefined, style: "thick" },
    ]);
  });

  test("supports semicolons, title-only subgraphs, node redeclarations, class assignments, and edge operators", () => {
    const graph = parseMermaidFlowchart(`
      graph LR
        A(("Start")) ---|step| B["First"]; B -- next --> C[Raw]
        subgraph Extra Layers
          B("Updated"):::accent
          D["Extra"]:::muted
        end
        class C muted
        A -. maybe .-> D
        C == strong ==> D
        @ignored
        A ??? B
    `);

    expect(graph?.direction).toBe("LR");
    expect(graph?.nodes.find((node) => node.id === "A")?.shape).toBe("circle");
    expect(graph?.nodes.find((node) => node.id === "B")).toMatchObject({
      label: "Updated",
      shape: "rounded",
      tone: "accent",
    });
    expect(graph?.nodes.find((node) => node.id === "C")?.tone).toBe("muted");
    expect(graph?.subgraphs).toEqual([
      { id: "subgraph-1", title: "Extra Layers", nodeIds: ["B", "D"] },
    ]);
    expect(graph?.edges.map((edge) => [edge.style, edge.label])).toEqual([
      ["line", "step"],
      ["solid", "next"],
      ["dashed", "maybe"],
      ["thick", "strong"],
    ]);
  });

  test("returns null for non-flowchart, empty, or comment-only blocks", () => {
    expect(parseMermaidFlowchart("")).toBeNull();
    expect(parseMermaidFlowchart("sequenceDiagram\n  Alice->>Bob: Hello")).toBeNull();
    expect(parseMermaidFlowchart("flowchart TD\n%% only comments")).toBeNull();
    expect(parseMermaidFlowchart("flowchart TD\nA[unclosed")).not.toBeNull();
  });
});

describe("layoutMermaidFlowchart", () => {
  test("computes bounded positions with cycles, self-loops, multi-node ranks, diamond/circle shapes, and CJK labels", () => {
    const graph = parseMermaidFlowchart(`
      flowchart TD
        A["主題管理層"] --> B{"Check?"}
        A --> C(("Ring"))
        B --> D["Final"]
        C --> D
        D --> A
        D --> D
        Orphan["Solo"]
    `);
    expect(graph).not.toBeNull();
    const layout = layoutMermaidFlowchart(graph!);

    expect(layout.width).toBeGreaterThan(200);
    expect(layout.height).toBeGreaterThan(150);
    expect(layout.nodes).toHaveLength(5);
    expect(layout.nodes.find((node) => node.id === "B")!.width).toBeGreaterThanOrEqual(140);
    expect(layout.nodes.find((node) => node.id === "C")!.width).toBeGreaterThanOrEqual(76);
  });

  test("bounds a two-back-edge flowchart in TD and LR instead of exploding (#207)", () => {
    const acyclicEdges = `
      Start(["Work surfaces"]) --> Issue["GitHub issue"]
      Issue --> Branch["Branch"]
      Branch --> PR["PR"]
      PR --> Checks{"Checks green?"}
      Checks -->|no| Fix["Fix"]
      Checks -->|yes| MergePrev["Merge to preview"]
      MergePrev --> Promo["Promotion PR"]
      Promo --> Prod(["Production live"])
      Prod --> Observe["Dashboard observes"]
      Observe --> Triage["Triage"]
    `;
    // Two back-edges: Fix loops back to PR and Triage loops back to Issue.
    const cyclicEdges = `${acyclicEdges}
      Fix --> PR
      Triage -.->|next todo| Issue
    `;

    for (const direction of ["TD", "LR"] as const) {
      const graph = parseMermaidFlowchart(`flowchart ${direction}\n${cyclicEdges}`);
      const acyclic = parseMermaidFlowchart(`flowchart ${direction}\n${acyclicEdges}`);
      expect(graph).not.toBeNull();
      expect(acyclic).not.toBeNull();
      const layout = layoutMermaidFlowchart(graph!);
      const acyclicLayout = layoutMermaidFlowchart(acyclic!);

      // The cyclic chart must stay within ~3x of its acyclic equivalent in
      // both dimensions (before the fix it was ~10x taller / ~10x wider).
      expect(layout.width).toBeLessThanOrEqual(acyclicLayout.width * 3);
      expect(layout.height).toBeLessThanOrEqual(acyclicLayout.height * 3);
      expect(Math.max(...layout.nodes.map((node) => node.rank))).toBeLessThan(graph!.nodes.length);

      // Back-edges must not push their targets down the main chain.
      const rankOf = (id: string) => layout.nodes.find((node) => node.id === id)!.rank;
      expect(rankOf("Start")).toBeLessThan(rankOf("Issue"));
      expect(rankOf("Issue")).toBeLessThan(rankOf("Branch"));
      expect(rankOf("Branch")).toBeLessThan(rankOf("PR"));
      expect(rankOf("PR")).toBeLessThan(rankOf("Checks"));
      expect(rankOf("Checks")).toBeLessThan(rankOf("MergePrev"));
      expect(rankOf("MergePrev")).toBeLessThan(rankOf("Triage"));
    }
  });

  test("supports horizontal LR and reversed BT layouts with subgraph bounds", () => {
    const lr = parseMermaidFlowchart(`
      flowchart LR
        subgraph Core["Core"]
          A["Input"] --> B["Mid"]
          A --> C["Alt"]
        end
    `);
    const lrLayout = layoutMermaidFlowchart(lr!);
    expect(lrLayout.nodes.find((n) => n.id === "B")!.x).toBeGreaterThan(
      lrLayout.nodes.find((n) => n.id === "A")!.x,
    );
    expect(lrLayout.subgraphs).toHaveLength(1);

    const bt = parseMermaidFlowchart(`
      flowchart BT
        Bottom["Bottom"] --> Top["Top"]
    `);
    const btLayout = layoutMermaidFlowchart(bt!);
    expect(btLayout.nodes.find((n) => n.id === "Bottom")!.y).toBeGreaterThan(
      btLayout.nodes.find((n) => n.id === "Top")!.y,
    );
  });
});

describe("renderMermaidFlowchart & renderMarkdown integration", () => {
  test("emits theme-tokenized SVG for all shapes, tones, subgraphs, and edge styles while escaping HTML", () => {
    const svg = renderMermaidFlowchart(`
      flowchart TD
        subgraph Box["Layer"]
          A["<script>alert(1)</script>\\nsubtitle"]:::primary ==>|"a & b"| B{"Branch"}:::accent
          B -.-> C(("Done")):::muted
          B --- D[["Sub"]]
        end
    `);

    expect(svg).not.toBeNull();
    expect(svg).toContain('data-md-mermaid="flowchart"');
    expect(svg).toContain('data-md-mermaid-subgraph="Box"');
    expect(svg).toContain("<polygon ");
    expect(svg).toContain("<circle ");
    expect(svg).toContain("<line ");
    expect(svg).toContain('stroke-dasharray="5 4"');
    expect(svg).toContain("var(--accent");
    expect(svg).toContain("var(--accent-ink");
    expect(svg).toContain("var(--accent-soft");
    expect(svg).toContain("var(--accent-tint");
    expect(svg).not.toContain("<script>");
    expect(svg).toContain("&lt;script&gt;alert(1)&lt;/script&gt;");
    expect(svg).toContain("a &amp; b");
  });

  test("renders horizontal LR SVG with right-to-left and back edges", () => {
    const svg = renderMermaidFlowchart(`
      flowchart LR
        Start(["Start"]):::primary --> End("End"):::accent
        End -.-> Start
    `);
    expect(svg).not.toBeNull();
    expect(svg).toContain('data-md-mermaid-edge="Start->End"');
    expect(svg).toContain('data-md-mermaid-edge="End->Start"');
  });

  test("renders mermaid fenced blocks directly in renderMarkdown and falls back for unsupported types", () => {
    const doc = renderMarkdownDocument(
      [
        "# Architecture",
        "",
        "Intro text.",
        "",
        "```mermaid",
        "flowchart TD",
        '  A["UIFoundation"]:::primary --> B["ThemeProvider"]:::accent',
        "```",
        "",
        "```mermaid",
        "pie title Pets",
        '  "Dogs" : 10',
        "```",
      ].join("\n"),
    );

    expect(doc.html).toContain('<figure class="md-mermaid" data-md-mermaid="flowchart">');
    expect(doc.html).toContain("<svg");
    expect(doc.html).toContain('<pre><code class="language-mermaid">pie title Pets');
    expect(doc.excerpt).toBe("Intro text.");
  });

  test("preserves normal and unlabeled code fences unchanged", () => {
    const html = renderMarkdown("```ts\nconst x = 1 < 2;\n```\n\n```\nplain\n```");
    expect(html).toContain('<pre><code class="language-ts">const x = 1 &lt; 2;</code></pre>');
    expect(html).toContain("<pre><code>plain</code></pre>");
  });
});

import { describe, expect, it } from "@jest/globals";
import { renderMarkdown, slugify, toPlainText } from "../src/lib/markdown";
import { neighbours, nav, pages } from "../src/lib/nav";
import { searchDocs } from "../src/lib/search";

describe("renderMarkdown", () => {
  const doc = renderMarkdown(
    [
      "# Routing",
      "Intro with `code`.",
      "## Route options",
      "### Params",
      "## Route options",
      "```ts",
      'const a = "x";',
      "```",
      "> **Warning:** Careful.",
      "| A | B |",
      "| - | - |",
      "| 1 | 2 |",
      "[Out](https://example.com) [In](/docs/x)",
    ].join("\n"),
  );

  it("takes the title from the first h1 and drops it from the body", () => {
    expect(doc.title).toBe("Routing");
    expect(doc.html).not.toContain("<h1");
  });

  it("collects h2 and h3 headings with unique ids", () => {
    expect(doc.headings).toEqual([
      { depth: 2, text: "Route options", id: "route-options" },
      { depth: 3, text: "Params", id: "params" },
      { depth: 2, text: "Route options", id: "route-options-1" },
    ]);
    expect(doc.html).toContain('<h2 id="route-options">');
  });

  it("highlights code and adds a copy button", () => {
    expect(doc.html).toContain('class="hljs-keyword"');
    expect(doc.html).toContain('class="code-copy"');
    expect(doc.html).toContain('<span class="code-lang">ts</span>');
  });

  it("turns tagged quotes into callouts", () => {
    expect(doc.html).toContain('class="callout callout-warning"');
  });

  it("wraps tables and opens external links in a new tab", () => {
    expect(doc.html).toContain('class="table-wrap"');
    expect(doc.html).toContain('href="https://example.com" target="_blank"');
    expect(doc.html).toMatch(/href="\/docs\/x">In/);
  });
});

describe("helpers", () => {
  it("slugifies headings", () => {
    expect(slugify("Endpoints: `api/endpoints.ts`")).toBe("endpoints-apiendpointsts");
    expect(slugify("Validación y errores")).toBe("validación-y-errores");
  });

  it("strips markdown for search", () => {
    expect(toPlainText("## Hi\n```ts\nhidden()\n```\nSee [docs](/x) and `code`.")).toBe("Hi See docs and code.");
  });
});

describe("searchDocs", () => {
  const docs = [
    { slug: "routing", title: "Routing", source: "Pages live in routes.ts. Params reach the page." },
    { slug: "endpoints", title: "Endpoints", source: "Endpoints live in endpoints.ts. Routing of requests." },
  ];

  it("ranks title matches first", () => {
    expect(searchDocs("routing", docs).map((h) => h.slug)).toEqual(["routing", "endpoints"]);
  });

  it("requires every word", () => {
    expect(searchDocs("params page", docs).map((h) => h.slug)).toEqual(["routing"]);
    expect(searchDocs("params nope", docs)).toEqual([]);
    expect(searchDocs("   ", docs)).toEqual([]);
  });
});

describe("nav", () => {
  it("has unique slugs, each with a markdown file", async () => {
    const fs = await import("node:fs");
    const slugs = pages.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) {
      expect(fs.existsSync(new URL(`../src/content/${slug}.md`, import.meta.url))).toBe(true);
    }
    expect(nav.length).toBeGreaterThan(0);
  });

  it("links neighbours in order", () => {
    expect(neighbours(pages[0].slug).prev).toBeUndefined();
    expect(neighbours(pages[0].slug).next).toEqual(pages[1]);
    expect(neighbours("missing")).toEqual({});
  });
});

import { describe, expect, it } from "@jest/globals";
import { useMetadata } from "../src/client/metadata.js";
import { collectPaths, fillPath, injectPage, prerenderPage, robotsTxt, sitemap } from "../src/prerender.js";
import { outputFile } from "../src/vite/prerender.js";
import type { RoutesConfig } from "../src/client/router.js";

function Doc({ params }: { params: { slug: string } }) {
  useMetadata({ description: `About ${params.slug}` });
  return <h1>Doc {params.slug}</h1>;
}

const config: RoutesConfig = {
  titleTemplate: "%s · Site",
  defaultTitle: "Site",
  layout: ({ children }) => <main>{children}</main>,
  routes: [
    { path: "/", page: () => Promise.resolve({ default: () => <p>Home</p>, metadata: { title: "Home" } }) },
    {
      path: "/docs/:slug",
      page: () => Promise.resolve({ default: Doc as never }),
      title: "Docs",
      generateStaticParams: () => [{ slug: "intro" }, { slug: "a b" }],
    },
    { path: "/users/:id", page: () => Promise.resolve({ default: () => <p>User</p> }) },
    { path: "/secret", prerender: false, page: () => Promise.resolve({ default: () => <p>S</p> }) },
  ],
};

const shell = `<!doctype html><html><head><title>Site</title><meta name="description" content="old"></head><body><div id="app"></div></body></html>`;

describe("prerender", () => {
  it("collects static routes and generateStaticParams paths", async () => {
    expect(await collectPaths(config)).toEqual(["/", "/docs/intro", "/docs/a%20b"]);
    expect(fillPath("/docs/:slug*", { slug: "a/b" })).toBe("/docs/a/b");
    expect(() => fillPath("/u/:id", {})).toThrow(/missing "id"/);
  });

  it("renders a page with its layout, title and meta tags", async () => {
    const page = await prerenderPage(config, "/docs/intro", { siteUrl: "https://example.com/" });
    expect(page.html).toMatch(/<main>(<!--\$s-->)?<h1>Doc intro<\/h1>/);
    expect(page.html).toContain('<script type="isodata">');

    const html = injectPage(shell, page);
    expect(html).toContain("<title>Docs · Site</title>");
    expect(html).toContain('<meta name="description" content="About intro">');
    expect(html).not.toContain('content="old"');
    expect(html).toContain('<link rel="canonical" href="https://example.com/docs/intro">');
    expect(html).toContain('<meta property="og:url" content="https://example.com/docs/intro">');
    expect(html.match(/<title>/g)).toHaveLength(1);
    expect(html).toMatch(/<div id="app"><main>(<!--\$s-->)?<h1>Doc intro/);
  });

  it("does not leak metadata between pages", async () => {
    await prerenderPage(config, "/docs/intro");
    const home = await prerenderPage(config, "/");
    const tags = home.head.map((t) => t.html).join("");
    expect(tags).toContain("<title>Home · Site</title>");
    expect(tags).not.toContain("About intro");
  });

  it("writes sitemaps, robots.txt and safe output paths", () => {
    expect(sitemap("https://e.com/", ["/", "/a"])).toContain("<loc>https://e.com/a</loc>");
    expect(robotsTxt("https://e.com")).toContain("Sitemap: https://e.com/sitemap.xml");
    expect(outputFile("/out", "/")).toBe("/out/index.html");
    expect(outputFile("/out", "/docs/a")).toBe("/out/docs/a/index.html");
    expect(() => outputFile("/out", "/../x")).toThrow(/Bad prerender path/);
  });
});

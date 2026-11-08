import { describe, expect, it } from "vitest";
import { buildLlmsTxt, buildSitemapXml, breadcrumbLd, productLd, sitemapEntries, type SeoStore } from "@/lib/seo";
import { isProductionHost, SITE_URL } from "@/lib/site-url";

const stores: SeoStore[] = [
  { slug: "ada", name: "Ada & Co", tagline: "Bold\nprints", created_at: "2026-01-02T00:00:00Z", products: [{ id: "p1", name: "Dress", created_at: "2026-01-03T00:00:00Z" }] },
];

describe("seo generators", () => {
  it("sitemap uses canonical host, escapes and has no duplicates", () => {
    const entries = sitemapEntries([...stores, ...stores]);
    const locs = entries.map((e) => e.loc);
    expect(new Set(locs).size).toBe(locs.length);
    expect(locs.every((l) => l.startsWith(SITE_URL))).toBe(true);
    expect(locs).toContain(`${SITE_URL}/s/ada/p/p1`);
    const xml = buildSitemapXml(entries);
    expect(xml).toContain("<urlset");
    expect(xml).toContain("<lastmod>2026-01-03T00:00:00.000Z</lastmod>");
  });
  it("llms.txt lists stores and products", () => {
    const t = buildLlmsTxt(stores);
    expect(t.startsWith("# Taylo")).toBe(true);
    expect(t).toContain(`[Ada & Co](${SITE_URL}/s/ada): Bold prints`);
    expect(t).toContain(`${SITE_URL}/s/ada/p/p1`);
  });
  it("json-ld is valid and absolute", () => {
    const p = productLd({ name: "Ada", slug: "ada", currency: "NGN" }, { id: "p1", name: "Dress", description: null, price: 100, currency: "NGN" });
    expect(p["@type"]).toBe("Product");
    expect(p.url).toBe(`${SITE_URL}/s/ada/p/p1`);
    expect(breadcrumbLd([{ name: "Home", path: "/" }]).itemListElement[0].item).toBe(`${SITE_URL}/`);
  });
  it("production host matches with and without www", () => {
    expect(isProductionHost("taylo.shop")).toBe(true);
    expect(isProductionHost("www.taylo.shop")).toBe(true);
    expect(isProductionHost("taylo-app.lovable.app")).toBe(false);
  });
});

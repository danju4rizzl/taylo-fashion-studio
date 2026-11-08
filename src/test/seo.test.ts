import { describe, expect, it } from "vitest";
import {
  buildLlmsTxt, buildSitemapXml, breadcrumbLd, pageMeta, productDescription, productLd, productTitle, sitemapEntries,
  absoluteImage, storeDescription, storeFromMatches, storeIndexUrls, storeLd, storeTitle, withSuffix, TITLE_SUFFIX, type SeoStore,
} from "@/lib/seo";
import { isProductionHost, SITE_URL } from "@/lib/site-url";

const stores: SeoStore[] = [
  { slug: "ada", name: "Ada & Co", tagline: "Bold\nprints", created_at: "2026-01-02T00:00:00Z", updated_at: "2026-01-02T00:00:00Z", products: [{ id: "p1", name: "Dress", created_at: "2026-01-03T00:00:00Z", updated_at: "2026-02-10T00:00:00Z" }] },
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
    expect(xml).toContain("<lastmod>2026-02-10T00:00:00.000Z</lastmod>");
  });
  it("sitemap lastmod follows edits, and a product edit also moves its store page", () => {
    const byLoc = Object.fromEntries(sitemapEntries(stores).map((e) => [e.loc, e.lastmod]));
    expect(byLoc[`${SITE_URL}/s/ada/p/p1`]).toBe("2026-02-10T00:00:00.000Z");
    expect(byLoc[`${SITE_URL}/s/ada`]).toBe("2026-02-10T00:00:00.000Z");
    const edited = [{ ...stores[0]!, updated_at: "2026-03-01T00:00:00Z" }];
    expect(Object.fromEntries(sitemapEntries(edited).map((e) => [e.loc, e.lastmod]))[`${SITE_URL}/s/ada`]).toBe("2026-03-01T00:00:00.000Z");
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
    expect(breadcrumbLd([{ name: "Home", path: "/" }]).itemListElement[0]?.item).toBe(`${SITE_URL}/`);
  });
  it("production host matches with and without www", () => {
    expect(isProductionHost("taylo.shop")).toBe(true);
    expect(isProductionHost("www.taylo.shop")).toBe(true);
    expect(isProductionHost("taylo-app.lovable.app")).toBe(false);
  });

  describe("storefront head", () => {
    const store = { name: "Adire House", slug: "adirehouse", tagline: "Hand-dyed pieces from Abeokuta", logo_url: "https://img/logo.png", currency: "NGN" };
    const products = [
      { id: "p1", name: "Indigo Wrap Dress", description: "Soft cotton wrap dress in hand-dyed indigo adire.", price: 45000, currency: "NGN", product_images: [{ url: "https://img/b.jpg", position: 2 }, { url: "https://img/a.jpg", position: 1 }] },
      { id: "p2", name: "Tee", description: null, price: 9000, currency: "NGN", product_images: [] },
    ];
    it("store and product titles end with the Taylo.shop suffix", () => {
      expect(TITLE_SUFFIX).toBe(" - on Taylo.shop");
      expect(storeTitle(store)).toBe("Adire House - on Taylo.shop");
      expect(productTitle(store, products[0]!)).toBe("Indigo Wrap Dress by Adire House - on Taylo.shop");
    });
    it("shortens long labels but never the suffix", () => {
      const t = withSuffix("A".repeat(200));
      expect(t.endsWith(TITLE_SUFFIX)).toBe(true);
      expect(t.length).toBeLessThanOrEqual(70);
    });
    it("descriptions use the owner's words and stay short", () => {
      const d = storeDescription(store, products);
      expect(d).toContain("Hand-dyed pieces from Abeokuta");
      expect(d).toContain("Indigo Wrap Dress");
      expect(d.length).toBeLessThanOrEqual(155);
      expect(productDescription(store, products[1]!)).toContain("Tee by Adire House");
      expect(productDescription(store, products[0]!)).toContain("indigo adire");
    });
    it("pageMeta has og/twitter tags, image and optional noindex", () => {
      const m = pageMeta({ title: "T", description: "D", path: "/s/x", image: "https://img/a.jpg", noindex: true });
      const has = (k: string, v: string) => m.some((e) => (e["property"] === k || e["name"] === k) && (e["content"] === v || e["title"] === v));
      expect(m.some((e) => e["title"] === "T")).toBe(true);
      expect(has("og:image", "https://img/a.jpg")).toBe(true);
      expect(has("twitter:image", "https://img/a.jpg")).toBe(true);
      expect(has("og:url", `${SITE_URL}/s/x`)).toBe(true);
      expect(has("robots", "noindex, nofollow")).toBe(true);
      expect(pageMeta({ title: "T", description: "D", path: "/s/x" }).some((e) => e["name"] === "robots")).toBe(false);
    });
    it("store json-ld and parent lookup work", () => {
      const ld = storeLd(store, products);
      expect(ld["@type"]).toBe("Store");
      expect(ld.url).toBe(`${SITE_URL}/s/adirehouse`);
      expect(ld.image).toBe("https://img/a.jpg");
      expect(storeFromMatches([{ routeId: "/" }, { routeId: "/s/$slug", loaderData: { store, products } }])?.store.slug).toBe("adirehouse");
      expect(storeFromMatches([{ routeId: "/" }])).toBeUndefined();
    });
    it("makes site-relative images absolute and avoids a double period", () => {
      expect(absoluteImage("/images/a.jpg")).toBe(`${SITE_URL}/images/a.jpg`);
      expect(absoluteImage("https://img/a.jpg")).toBe("https://img/a.jpg");
      expect(absoluteImage(undefined)).toBeUndefined();
      expect(storeDescription({ name: "X", tagline: "Made in Lagos." }, [{ name: "Tee" }])).toBe("Made in Lagos. Shop Tee from X.");
    });
    it("indexnow urls include the store and are capped", () => {
      const urls = storeIndexUrls("adirehouse", ["p1", "p2"]);
      expect(urls).toEqual([`${SITE_URL}/s/adirehouse`, `${SITE_URL}/s/adirehouse/p/p1`, `${SITE_URL}/s/adirehouse/p/p2`]);
      expect(storeIndexUrls("a", Array.from({ length: 500 }, (_, i) => `p${i}`)).length).toBe(100);
    });
  });
});

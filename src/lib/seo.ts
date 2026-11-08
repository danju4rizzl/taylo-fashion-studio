import { BUSINESS, ORGANIZATION_ID, WEBSITE_ID } from "./business-info";
import { absoluteUrl, SITE_URL } from "./site-url";

export type SitemapEntry = { loc: string; lastmod?: string };

export const STATIC_PAGES = [
  { path: "/", title: "Home" },
  { path: "/gallery", title: "Photoshoot Gallery" },
  { path: "/terms", title: "Terms of Service" },
  { path: "/privacy", title: "Privacy Policy" },
];

export type SeoStore = {
  slug: string;
  name: string;
  tagline: string | null;
  created_at: string;
  products: { id: string; name: string; created_at: string }[];
};

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

export function storePath(slug: string) { return `/s/${encodeURIComponent(slug)}`; }
export function productPath(slug: string, id: string) { return `${storePath(slug)}/p/${encodeURIComponent(id)}`; }

export function sitemapEntries(stores: SeoStore[]): SitemapEntry[] {
  const seen = new Set<string>();
  const out: SitemapEntry[] = [];
  const add = (path: string, lastmod?: string) => {
    const loc = absoluteUrl(path);
    if (seen.has(loc)) return;
    seen.add(loc);
    out.push({ loc, lastmod: lastmod ? new Date(lastmod).toISOString() : undefined });
  };
  STATIC_PAGES.forEach((p) => add(p.path));
  for (const s of stores) {
    add(storePath(s.slug), s.created_at);
    for (const p of s.products) add(productPath(s.slug, p.id), p.created_at);
  }
  return out;
}

export function buildSitemapXml(entries: SitemapEntry[]): string {
  const urls = entries
    .map((e) => `  <url>\n    <loc>${esc(e.loc)}</loc>${e.lastmod ? `\n    <lastmod>${e.lastmod}</lastmod>` : ""}\n  </url>`)
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

export function buildLlmsTxt(stores: SeoStore[]): string {
  const lines = [
    `# ${BUSINESS.name}`,
    "",
    `> ${BUSINESS.description}`,
    "",
    "Taylo is a platform where designers publish a fashion storefront (with products, sizes and prices) and generate AI photoshoots of their garments. Each designer's store lives at /s/<store-name>.",
    "",
    `- Website: ${SITE_URL}`,
    `- Contact: ${BUSINESS.email}`,
    `- Area served: ${BUSINESS.areaServed}`,
    "- Languages: English",
    "",
    "## Company",
    ...STATIC_PAGES.map((p) => `- [${p.title}](${absoluteUrl(p.path)})`),
  ];
  if (stores.length) {
    lines.push("", "## Designer stores");
    for (const s of stores) {
      lines.push(`- [${s.name}](${absoluteUrl(storePath(s.slug))})${s.tagline ? `: ${s.tagline.replace(/\s+/g, " ").trim()}` : ""}`);
    }
    const products = stores.flatMap((s) => s.products.map((p) => ({ s, p })));
    if (products.length) {
      lines.push("", "## Products");
      for (const { s, p } of products) lines.push(`- [${p.name} — ${s.name}](${absoluteUrl(productPath(s.slug, p.id))})`);
    }
  }
  return lines.join("\n") + "\n";
}

// ---- Head helpers / JSON-LD ----
export function jsonLdScript(data: unknown) {
  return { type: "application/ld+json", children: JSON.stringify(data).replace(/</g, "\\u003c") };
}

export const canonicalLink = (path: string) => ({ rel: "canonical", href: absoluteUrl(path) });

export function organizationLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": ORGANIZATION_ID,
    name: BUSINESS.name,
    url: SITE_URL,
    logo: BUSINESS.logo,
    description: BUSINESS.description,
    email: BUSINESS.email,
    areaServed: BUSINESS.areaServed,
    knowsAbout: BUSINESS.knowsAbout,
    ...(BUSINESS.sameAs.length ? { sameAs: BUSINESS.sameAs } : {}),
  };
}

export function websiteLd() {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    url: SITE_URL,
    name: BUSINESS.name,
    inLanguage: BUSINESS.inLanguage,
    publisher: { "@id": ORGANIZATION_ID },
  };
}

export function breadcrumbLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({ "@type": "ListItem", position: i + 1, name: it.name, item: absoluteUrl(it.path) })),
  };
}

export function productLd(
  store: { name: string; slug: string; currency: string },
  p: { id: string; name: string; description: string | null; price: number; currency: string; product_images?: { url: string; position: number }[] },
) {
  const images = [...(p.product_images ?? [])].sort((a, b) => a.position - b.position).map((i) => i.url);
  const url = absoluteUrl(productPath(store.slug, p.id));
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    ...(p.description ? { description: p.description } : {}),
    url,
    ...(images.length ? { image: images } : {}),
    brand: { "@type": "Brand", name: store.name },
    offers: {
      "@type": "Offer",
      price: p.price,
      priceCurrency: p.currency || store.currency,
      url,
      seller: { "@type": "Organization", name: store.name },
    },
  };
}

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
  updated_at: string;
  products: { id: string; name: string; created_at: string; updated_at: string }[];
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
    out.push(lastmod ? { loc, lastmod: new Date(lastmod).toISOString() } : { loc });
  };
  STATIC_PAGES.forEach((p) => add(p.path));
  for (const s of stores) {
    // The store page lists its products, so it changes whenever a product does.
    const storeMod = [s.updated_at, ...s.products.map((p) => p.updated_at)].reduce((a, b) => (new Date(b) > new Date(a) ? b : a));
    add(storePath(s.slug), storeMod);
    for (const p of s.products) add(productPath(s.slug, p.id), p.updated_at);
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
  p: { id: string; name: string; description: string | null; price: number; currency: string; product_images?: { url: string; position: number }[] | null },
) {
  const images = [...(p.product_images ?? [])].sort((a, b) => a.position - b.position).map((i) => absoluteImage(i.url)!);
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
      availability: "https://schema.org/InStock",
      url,
      seller: { "@type": "Organization", name: store.name },
    },
  };
}

// ---- Storefront (per-store and per-product) head helpers ----
export const TITLE_SUFFIX = " - on Taylo.shop";
const MAX_TITLE = 70;
const MAX_DESCRIPTION = 155;

const clean = (s: string | null | undefined) => (s ?? "").replace(/\s+/g, " ").trim();

function truncate(s: string, max: number) {
  return s.length <= max ? s : `${s.slice(0, Math.max(0, max - 3)).trimEnd()}...`;
}

/** "<label> - on Taylo.shop", shortening the label (never the suffix) to fit a search-result title. */
export function withSuffix(label: string) {
  return `${truncate(clean(label), MAX_TITLE - TITLE_SUFFIX.length)}${TITLE_SUFFIX}`;
}

type SeoImage = { url: string; position: number };
type SeoProduct = { id: string; name: string; description: string | null; price: number; currency: string; product_images?: SeoImage[] | null };
export type StoreSeoInfo = { name: string; slug: string; tagline: string | null; logo_url?: string | null; currency: string };

export function firstImageUrl(images?: SeoImage[] | null) {
  return [...(images ?? [])].sort((a, b) => a.position - b.position)[0]?.url;
}

export function storeTitle(store: Pick<StoreSeoInfo, "name">) {
  return withSuffix(store.name);
}

export function storeDescription(store: Pick<StoreSeoInfo, "name" | "tagline">, products: Pick<SeoProduct, "name">[]) {
  const tagline = clean(store.tagline).replace(/[.!?\s]+$/, "");
  const names = products.slice(0, 4).map((p) => clean(p.name)).filter(Boolean);
  const range = names.length ? `Shop ${names.join(", ")}${products.length > names.length ? " and more" : ""} from ${store.name}.` : `Shop original African fashion from ${store.name}.`;
  return truncate(tagline ? `${tagline}. ${range}` : range, MAX_DESCRIPTION);
}

export function storeImage(store: Pick<StoreSeoInfo, "logo_url">, products: SeoProduct[]) {
  for (const p of products) {
    const url = firstImageUrl(p.product_images);
    if (url) return url;
  }
  return store.logo_url ?? undefined;
}

export function productTitle(store: Pick<StoreSeoInfo, "name">, p: Pick<SeoProduct, "name">) {
  return withSuffix(`${clean(p.name)} by ${clean(store.name)}`);
}

export function productDescription(store: Pick<StoreSeoInfo, "name" | "currency">, p: SeoProduct) {
  const price = `${p.currency || store.currency} ${Number(p.price).toLocaleString("en-US")}`;
  const own = clean(p.description);
  return truncate(own ? `${own} ${price} from ${store.name}.` : `${p.name} by ${store.name}, ${price}. See photos and available sizes.`, MAX_DESCRIPTION);
}

/** Social and search images must be absolute URLs; seeded demo images are site-relative. */
export function absoluteImage(url: string | undefined | null) {
  if (!url) return undefined;
  return /^https?:\/\//i.test(url) ? url : absoluteUrl(url);
}

/** Title, description, Open Graph and Twitter tags in one consistent block. */
export function pageMeta(o: { title: string; description: string; path: string; image?: string | undefined; type?: "website" | "product"; noindex?: boolean }) {
  const meta: Record<string, string>[] = [
    { title: o.title },
    { name: "description", content: o.description },
    { property: "og:title", content: o.title },
    { property: "og:description", content: o.description },
    { property: "og:type", content: o.type ?? "website" },
    { property: "og:url", content: absoluteUrl(o.path) },
    { property: "og:site_name", content: BUSINESS.name },
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:title", content: o.title },
    { name: "twitter:description", content: o.description },
  ];
  const image = absoluteImage(o.image);
  if (image) meta.push({ property: "og:image", content: image }, { name: "twitter:image", content: image });
  if (o.noindex) meta.push({ name: "robots", content: "noindex, nofollow" });
  return meta;
}

export function storeLd(store: StoreSeoInfo, products: SeoProduct[]) {
  const url = absoluteUrl(storePath(store.slug));
  const image = absoluteImage(storeImage(store, products));
  const logo = absoluteImage(store.logo_url);
  return {
    "@context": "https://schema.org",
    "@type": "Store",
    "@id": `${url}#store`,
    name: store.name,
    url,
    description: storeDescription(store, products),
    ...(logo ? { logo } : {}),
    ...(image ? { image } : {}),
    areaServed: BUSINESS.areaServed,
    parentOrganization: { "@id": ORGANIZATION_ID },
  };
}

export function productListLd(store: StoreSeoInfo, products: SeoProduct[]) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `${store.name} designs`,
    itemListElement: products.map((p, i) => ({ "@type": "ListItem", position: i + 1, name: p.name, url: absoluteUrl(productPath(store.slug, p.id)) })),
  };
}

type StoreMatch = { routeId: string; loaderData?: { store: StoreSeoInfo; products: SeoProduct[] } };
/** The parent /s/$slug loader data, from a child route's head({ matches }). */
export function storeFromMatches(matches: unknown) {
  return (matches as StoreMatch[]).find((m) => m.routeId === "/s/$slug")?.loaderData;
}

/** URLs to announce to IndexNow for one store (the store page plus its visible products, capped). */
export function storeIndexUrls(slug: string, productIds: string[], limit = 100) {
  return [absoluteUrl(storePath(slug)), ...productIds.slice(0, limit - 1).map((id) => absoluteUrl(productPath(slug, id)))];
}

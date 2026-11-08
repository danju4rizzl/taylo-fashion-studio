# Storefront SEO

Every published store and product is meant to be found by name in Google, Bing and AI assistants. Stores are server-rendered, so crawlers see the full page without running JavaScript.

## What each page emits

| Page | Title | Description | Structured data |
|---|---|---|---|
| Store home `/s/<slug>` | `<Store name> - on Taylo.shop` | Owner's tagline + the first four product names | `Store`, `ItemList` (products), `BreadcrumbList` |
| Product `/s/<slug>/p/<id>` | `<Product> by <Store> - on Taylo.shop` | Owner's product description + price, or a fallback | `Product` (with `Offer`), `BreadcrumbList` |
| Checkout `/s/<slug>/checkout` | `Checkout - <Store> - on Taylo.shop` | Generic | none, and `noindex, nofollow` |

- The `- on Taylo.shop` suffix is `TITLE_SUFFIX` in `src/lib/seo.ts`. `withSuffix()` shortens the label (never the suffix) so titles stay under 70 characters.
- All pages also get `og:*` and `twitter:*` tags, with an absolute image: the first product photo, then the store logo. `absoluteImage()` turns site-relative demo images into absolute URLs.
- Each page sets its **own** canonical link (store home, product). The parent `/s/$slug` layout sets the default title and meta only, so there is never more than one canonical.
- Head code lives in `src/lib/seo.ts` (`pageMeta`, `storeTitle`, `productTitle`, `storeLd`, ...) and the routes `s.$slug.tsx`, `s.$slug.index.tsx`, `s.$slug.p.$productId.tsx` and `s.$slug.checkout.tsx`.

## Discovery
- `sitemap.xml` and `llms.txt` list every published store and visible product, automatically, so new stores are included with no setup.
- If the database call fails, both return **503 with `Retry-After`** (not an empty file), so a temporary error is never cached as "no stores".
- **IndexNow** (Bing, Yandex and others): `announceStore` (`src/lib/indexnow.functions.ts`) tells search engines about the owner's store and visible products. It runs when a store is created and when a design is added or edited. It only sends from the production host, never throws, and is capped at 100 URLs.
- `.github/workflows/indexnow.yml` submits the whole sitemap to IndexNow on every push to `main` (after a 5 minute wait for the deploy), once a day, on a successful `Production` deployment event, and on manual run. The sitemap is generated live, so no regeneration step is needed.
- Google does not use IndexNow. Submit `https://www.taylo.shop/sitemap.xml` once in Google Search Console. New stores then get picked up as Google recrawls the sitemap.

## Owner guidance
Dashboard -> Store has a "Get found on Google" checklist: store open, a tagline of 20+ characters, a logo, at least one visible design, descriptions of 30+ characters, and a photo on every design. It also shows the title the store will have in search.

## Known limits and ideas
- Nobody can promise a ranking or a timeline. A store's own name usually shows up within days to weeks. Generic searches ("African dresses") depend on competition and content quality.
- Product photos are long-lived signed links from the private bucket. They work for og:image and JSON-LD, but stable public image URLs would be better for image search.
- `llms.txt` lists every store. Cap or paginate it when the number of stores grows large.
- Sitemap `lastmod` uses `updated_at` (migration `0008_updated_at.sql`, set by a trigger on `stores` and `products`). A store page also takes the newest `updated_at` of its products. The trigger ignores `visits` and `live_email_sent_at`, so page views never move it. Not covered: product photo changes (`product_images`), and removing or hiding a product, which does not touch any remaining row.
- Not built yet: per-store sitemaps, a custom `seo_description` field (today the tagline is used), and custom domains for Pro.

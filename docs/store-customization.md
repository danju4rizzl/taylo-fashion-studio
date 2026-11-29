# Store customisation

The Store page (`/dashboard/store`) is where a designer decides how their storefront looks and what is for sale, with a live preview beside the controls (a sheet on phones).

## What a designer can change

| Setting | Column | Plan |
| --- | --- | --- |
| Layout: Gallery (`grid`), Editorial, Simple (`minimal`) | `stores.layout` | Free |
| Layout: Boutique, Lookbook, Magazine | `stores.layout` | Pro |
| Brand name, tagline | `stores.name`, `stores.tagline` | Free |
| Announcement bar (120 characters) | `stores.announcement` | Free |
| Our story (600 characters) | `stores.about` | Free |
| Light or dark mode (moved here from Settings) | `stores.theme` | Free |
| Shown first (one starred design) | `stores.featured_product_id` | Free |
| Which designs are for sale | `products.hidden` | Free |

All edits are a draft until **Save changes**. The preview never writes anything.

## How the pieces fit

- `src/lib/store-layouts.ts` lists the layouts and holds the rules (`effectiveLayout`, `orderWithFeatured`).
- `src/components/storefront/StorefrontHome.tsx` renders the store home for both the real storefront and the preview. It uses **container queries** (`@3xl:` and so on), not screen breakpoints, so a narrow preview box on a wide screen looks like the phone or computer view it claims to be.
- `src/components/storefront/StorePreview.tsx` draws the store at a real phone (390px) or computer (1200px) width and scales it to fit.
- `src/components/UpgradeDialog.tsx` is the upgrade prompt. Free users who pick a Pro layout see it and can **try it in the preview**; saving keeps their current layout and saves everything else.

## Pro enforcement (migration 0009)

The client hides Pro layouts, but the database is the real gate:

- The `validate_store_customization` trigger rejects switching to a Pro layout unless the owner's subscription is `pro`, and rejects a featured design from another store.
- If a Pro owner later downgrades, the saved layout stays, but `storefront_layout(store_id)` returns `grid`, so shoppers see Gallery. The Store page tells the owner. Upgrading again brings the layout back with no extra step.
- `getStorefront` calls `storefront_layout`; if that call fails it treats the owner as free.

Adding a layout: add it to `LAYOUTS`, render it in `StorefrontHome`, add a sketch in the Store page, and add a migration that updates `stores_layout_check` (and `is_pro_layout` if it's Pro). `src/test/store-layouts.test.ts` fails if the code and the SQL disagree.

## Design photos and covers

Each design's photos are `product_images` rows; the lowest `position` is the cover. The **Photos** sheet (`src/components/DesignPhotos.tsx`), opened from the Store page ("Photos (n)" or the thumbnail) and from each Designs card, lets the owner:

- make any photo the cover, remove photos, or upload new ones;
- add the design's Photo Studio pictures, as the cover or at the end. Private studio photos are shown locked; they must be made public first (the 0004 trigger enforces this).

These changes save immediately, unlike the store draft. Helpers live in `src/lib/product-photos.ts`.

## AI photo label

Any photo with `product_images.is_ai = true` shows a small "AI photo" label (`src/components/AiBadge.tsx`) on the store home in every layout, on the product page and its thumbnails, and in the dashboard. Migration 0010 keeps the flag honest: Photo Studio images are always marked AI, a photo marked AI can't be unmarked, and existing studio photos were corrected. Photos uploaded by the designer are never labelled; Taylo can't tell if those were made with AI elsewhere.

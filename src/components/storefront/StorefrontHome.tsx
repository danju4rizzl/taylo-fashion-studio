import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Shirt } from "lucide-react";
import { money } from "@/lib/format";
import { orderWithFeatured, type LayoutId } from "@/lib/store-layouts";
import { coverPhoto } from "@/lib/product-photos";
import { AiBadge } from "@/components/AiBadge";

export type StorefrontProduct = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  currency: string;
  product_images: { url: string; position: number; is_ai?: boolean }[];
};

export type StorefrontStore = {
  name: string;
  slug: string;
  tagline: string | null;
  about: string | null;
  featured_product_id: string | null;
};

type Props = {
  store: StorefrontStore;
  products: readonly StorefrontProduct[];
  layout: LayoutId;
  /** Dashboard preview: nothing navigates. */
  preview?: boolean;
};

function photo(p: StorefrontProduct) {
  return coverPhoto(p.product_images)?.url;
}

/**
 * The store home page. Uses container queries (@3xl etc.) instead of screen breakpoints so the
 * dashboard preview, which is a narrow box on a wide screen, looks exactly like the real store.
 */
export function StorefrontHome({ store, products, layout, preview = false }: Props) {
  const list = orderWithFeatured(products, store.featured_product_id);
  const body =
    list.length === 0 ? <Intro store={store} /> :
    layout === "boutique" ? <Boutique store={store} list={list} preview={preview} /> :
    layout === "lookbook" ? <Lookbook store={store} list={list} preview={preview} /> :
    layout === "magazine" ? <Magazine store={store} list={list} preview={preview} /> :
    <Classic store={store} list={list} preview={preview} layout={layout} />;
  return (
    <main className="@container page-enter mx-auto max-w-6xl px-4 pt-8">
      {body}
      {list.length === 0 && <p className="py-20 text-center text-muted-foreground">New pieces are coming soon.</p>}
      {store.about && (
        <section className="mx-auto mt-16 max-w-2xl text-center">
          <h2 className="text-sm uppercase tracking-[0.2em] text-muted-foreground">Our story</h2>
          <p className="mt-4 whitespace-pre-line text-lg leading-relaxed @3xl:text-xl">{store.about}</p>
        </section>
      )}
    </main>
  );
}

function ProductLink({ p, slug, preview, className, children }: { p: StorefrontProduct; slug: string; preview: boolean; className?: string; children: ReactNode }) {
  if (preview) return <div className={className}>{children}</div>;
  return <Link to="/s/$slug/p/$productId" params={{ slug, productId: p.id }} className={className}>{children}</Link>;
}

function Photo({ p, className = "aspect-[4/5]" }: { p: StorefrontProduct; className?: string }) {
  const cover = coverPhoto(p.product_images);
  const src = cover?.url;
  return (
    <div className={`relative overflow-hidden rounded-3xl bg-muted ${className}`}>
      {cover?.is_ai && <AiBadge />}
      {src
        ? <img src={src} alt={p.name} loading="lazy" className="h-full w-full object-cover transition duration-700 group-hover:scale-105" />
        : <div className="grid h-full place-items-center text-muted-foreground"><Shirt /></div>}
    </div>
  );
}

function Caption({ p }: { p: StorefrontProduct }) {
  return (
    <div className="mt-3 flex justify-between gap-2 px-1 text-sm">
      <p className="font-medium">{p.name}</p>
      <p className="shrink-0 text-muted-foreground">{money(Number(p.price), p.currency)}</p>
    </div>
  );
}

function Intro({ store }: { store: StorefrontStore }) {
  return (
    <div className="mb-10 text-center">
      <h1 className="text-4xl @3xl:text-5xl">{store.name}</h1>
      {store.tagline && <p className="mt-2 text-muted-foreground">{store.tagline}</p>}
    </div>
  );
}

type LayoutProps = { store: StorefrontStore; list: StorefrontProduct[]; preview: boolean };

/** Free layouts: Gallery, Editorial and Simple. */
function Classic({ store, list, preview, layout }: LayoutProps & { layout: LayoutId }) {
  if (layout === "minimal") {
    return (
      <>
        <Intro store={store} />
        <div className="mx-auto grid max-w-md gap-10">
          {list.map((p) => (
            <ProductLink key={p.id} p={p} slug={store.slug} preview={preview} className="group block">
              <Photo p={p} />
              <Caption p={p} />
              {p.description && <p className="mt-1 line-clamp-2 px-1 text-sm text-muted-foreground">{p.description}</p>}
            </ProductLink>
          ))}
        </div>
      </>
    );
  }
  const editorial = layout === "editorial";
  return (
    <>
      <Intro store={store} />
      <div className="grid grid-cols-2 gap-3 @3xl:grid-cols-3 @3xl:gap-5">
        {list.map((p, i) => {
          const hero = editorial && i === 0;
          return (
            <ProductLink key={p.id} p={p} slug={store.slug} preview={preview} className={`group block ${hero ? "col-span-2 @3xl:col-span-3" : ""}`}>
              <Photo p={p} className={hero ? "aspect-[4/5] @3xl:aspect-[21/9]" : "aspect-[4/5]"} />
              <Caption p={p} />
            </ProductLink>
          );
        })}
      </div>
    </>
  );
}

/** Pro: full-width cover photo with the brand on top, then a four-across grid. */
function Boutique({ store, list, preview }: LayoutProps) {
  const [cover, ...rest] = list;
  const coverImg = cover ? coverPhoto(cover.product_images) : undefined;
  const src = coverImg?.url;
  return (
    <>
      <section className="relative -mx-4 overflow-hidden @3xl:mx-0 @3xl:rounded-3xl">
        <div className="aspect-[4/5] bg-inverse @xl:aspect-[16/10] @3xl:aspect-[21/9]">
          {src && <img src={src} alt={cover!.name} className="h-full w-full object-cover" />}
        </div>
        <div className="bg-image-scrim-up absolute inset-0" />
        {coverImg?.is_ai && <AiBadge className="!bottom-auto top-3" />}
        <div className="text-on-image absolute inset-x-0 bottom-0 p-6 @3xl:p-10">
          <h1 className="text-5xl @3xl:text-7xl">{store.name}</h1>
          {store.tagline && <p className="mt-2 max-w-lg opacity-85 @3xl:text-lg">{store.tagline}</p>}
          <a href={preview ? undefined : "#collection"} className="mt-5 inline-flex h-11 items-center gap-2 rounded-full bg-background px-5 text-sm font-medium text-foreground">
            Shop the collection <ArrowRight className="h-4 w-4" />
          </a>
        </div>
      </section>
      {cover && (
        <ProductLink p={cover} slug={store.slug} preview={preview} className="group mt-6 flex items-center justify-between gap-3 rounded-full border border-border px-5 py-3 text-sm">
          <span><span className="text-muted-foreground">On the cover · </span><span className="font-medium">{cover.name}</span></span>
          <span className="shrink-0">{money(Number(cover.price), cover.currency)}</span>
        </ProductLink>
      )}
      {rest.length > 0 && (
        <section id="collection" className="mt-12">
          <h2 className="mb-5 text-2xl">The collection</h2>
          <div className="grid grid-cols-2 gap-3 @3xl:grid-cols-4 @3xl:gap-5">
            {rest.map((p) => (
              <ProductLink key={p.id} p={p} slug={store.slug} preview={preview} className="group block">
                <Photo p={p} className="aspect-[3/4]" />
                <Caption p={p} />
              </ProductLink>
            ))}
          </div>
        </section>
      )}
    </>
  );
}

/** Pro: one large photo per design with its story, alternating sides. */
function Lookbook({ store, list, preview }: LayoutProps) {
  return (
    <>
      <div className="mb-14 text-center">
        <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Lookbook</p>
        <h1 className="mt-3 text-5xl @3xl:text-7xl">{store.name}</h1>
        {store.tagline && <p className="mx-auto mt-3 max-w-xl text-muted-foreground">{store.tagline}</p>}
      </div>
      <div className="space-y-16 @3xl:space-y-24">
        {list.map((p, i) => (
          <ProductLink key={p.id} p={p} slug={store.slug} preview={preview} className="group grid items-center gap-6 @3xl:grid-cols-2 @3xl:gap-12">
            <Photo p={p} className={`aspect-[4/5] ${i % 2 ? "@3xl:order-2" : ""}`} />
            <div className="px-1">
              <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Look {String(i + 1).padStart(2, "0")}</p>
              <h2 className="mt-2 text-3xl @3xl:text-4xl">{p.name}</h2>
              <p className="mt-2 text-lg">{money(Number(p.price), p.currency)}</p>
              {p.description && <p className="mt-4 line-clamp-4 text-muted-foreground">{p.description}</p>}
              <span className="mt-6 inline-flex items-center gap-2 text-sm font-medium underline-offset-4 group-hover:underline">View this piece <ArrowRight className="h-4 w-4" /></span>
            </div>
          </ProductLink>
        ))}
      </div>
    </>
  );
}

/** Pro: split cover with a huge brand name, then a mixed-size grid. */
function Magazine({ store, list, preview }: LayoutProps) {
  const [cover, ...rest] = list;
  return (
    <>
      <section className="grid items-end gap-6 @3xl:grid-cols-2 @3xl:gap-10">
        <div className="@3xl:pb-6">
          <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">{list.length} {list.length === 1 ? "piece" : "pieces"}</p>
          <h1 className="mt-3 break-words text-6xl leading-[0.9] @3xl:text-8xl">{store.name}</h1>
          {store.tagline && <p className="mt-5 max-w-md text-lg text-muted-foreground">{store.tagline}</p>}
        </div>
        {cover && (
          <ProductLink p={cover} slug={store.slug} preview={preview} className="group block">
            <Photo p={cover} />
            <Caption p={cover} />
          </ProductLink>
        )}
      </section>
      {rest.length > 0 && (
        <div className="mt-14 grid grid-flow-dense grid-cols-2 gap-3 @3xl:grid-cols-4 @3xl:gap-5">
          {rest.map((p, i) => {
            const big = i % 5 === 0;
            return (
              <ProductLink key={p.id} p={p} slug={store.slug} preview={preview} className={`group block ${big ? "col-span-2 @3xl:row-span-2" : ""}`}>
                <Photo p={p} className={big ? "aspect-[4/5] @3xl:aspect-auto @3xl:h-[calc(100%-2.25rem)]" : "aspect-[4/5]"} />
                <Caption p={p} />
              </ProductLink>
            );
          })}
        </div>
      )}
    </>
  );
}

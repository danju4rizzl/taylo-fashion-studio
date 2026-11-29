import { breadcrumbLd, canonicalLink, firstImageUrl, jsonLdScript, pageMeta, productDescription, productLd, productPath, productTitle, storeFromMatches, storePath } from "@/lib/seo";
import { createFileRoute, getRouteApi, Link, notFound } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, Minus, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart";
import { money } from "@/lib/format";
import { sortPhotos } from "@/lib/product-photos";
import { AiBadge } from "@/components/AiBadge";

const parent = getRouteApi("/s/$slug");

export const Route = createFileRoute("/s/$slug/p/$productId")({
  head: ({ params, matches }) => {
    const data = storeFromMatches(matches);
    const prod = data?.products.find((x) => x.id === params.productId);
    const path = productPath(params.slug, params.productId);
    if (!data || !prod) return { links: [canonicalLink(path)], meta: [{ title: "Design - on Taylo.shop" }, { name: "robots", content: "noindex" }] };
    return {
      links: [canonicalLink(path)],
      scripts: [
        jsonLdScript(productLd(data.store, prod)),
        jsonLdScript(breadcrumbLd([{ name: "Taylo", path: "/" }, { name: data.store.name, path: storePath(params.slug) }, { name: prod.name, path }])),
      ],
      meta: pageMeta({ title: productTitle(data.store, prod), description: productDescription(data.store, prod), path, image: firstImageUrl(prod.product_images) ?? data.store.logo_url ?? undefined, type: "product" }),
    };
  },
  component: ProductPage,
});

function ProductPage() {
  const { store, products } = parent.useLoaderData();
  const { productId } = Route.useParams();
  const p = products.find((x) => x.id === productId);
  const cart = useCart();
  const [active, setActive] = useState(0);
  // A design sold in one size only (such as "One size") needs no choice.
  const [size, setSize] = useState<string | null>(p?.sizes.length === 1 ? p.sizes[0]! : null);
  const [qty, setQty] = useState(1);
  if (!p) throw notFound();
  const photos = sortPhotos(p.product_images);
  const imgs = photos.map((i) => i.url);

  const add = () => {
    if (!size) { toast("Pick a size first"); return; }
    cart.add({ productId: p.id, storeSlug: store.slug, name: p.name, price: Number(p.price), currency: p.currency, size, quantity: qty, image: imgs[0] });
  };

  return (
    <main className="page-enter mx-auto grid max-w-6xl gap-8 px-4 pt-6 md:grid-cols-2 md:pt-10">
      <div>
        <Link to="/s/$slug" params={{ slug: store.slug }} className="mb-4 inline-flex h-11 items-center gap-2 rounded-full pr-4 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />All designs</Link>
        <div className="relative overflow-hidden rounded-3xl bg-muted">
          {photos[active]?.is_ai && <AiBadge />}
          {imgs[active] && <img src={imgs[active]} alt={p.name} className="aspect-[4/5] w-full object-cover" />}
        </div>
        {imgs.length > 1 && (
          <div className="mt-3 flex gap-2">
            {imgs.map((u, i) => (
              <button key={u} onClick={() => setActive(i)} aria-label={`Photo ${i + 1}${photos[i]?.is_ai ? ", made with AI" : ""}`} className={`relative h-20 w-16 overflow-hidden rounded-xl transition ${i === active ? "ring-2 ring-ring" : "opacity-60"}`}>
                {photos[i]?.is_ai && <AiBadge compact />}
                <img src={u} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="md:pt-16">
        <h1 className="text-4xl">{p.name}</h1>
        <p className="mt-2 text-2xl">{money(Number(p.price), p.currency)}</p>
        {p.description && <p className="mt-6 text-muted-foreground">{p.description}</p>}
        <p className="mt-8 text-sm font-medium">Size</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {p.sizes.map((s) => (
            <button key={s} onClick={() => setSize(s)} aria-pressed={size === s} className={`h-11 min-w-11 rounded-full border px-4 text-sm transition active:scale-95 ${size === s ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-accent"}`}>{s}</button>
          ))}
        </div>
        <p className="mt-6 text-sm font-medium">Quantity</p>
        <div className="glass mt-3 inline-flex items-center rounded-full p-1">
          <button aria-label="Less" onClick={() => setQty(Math.max(1, qty - 1))} className="grid h-11 w-11 place-items-center rounded-full hover:bg-accent"><Minus className="h-4 w-4" /></button>
          <span className="w-10 text-center">{qty}</span>
          <button aria-label="More" onClick={() => setQty(qty + 1)} className="grid h-11 w-11 place-items-center rounded-full hover:bg-accent"><Plus className="h-4 w-4" /></button>
        </div>
        <Button size="lg" className="mt-8 w-full" onClick={add}>Add to bag</Button>
      </div>
    </main>
  );
}

import { breadcrumbLd, canonicalLink, jsonLdScript, productLd, productPath, storePath } from "@/lib/seo";
import { createFileRoute, getRouteApi, Link, notFound } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, Minus, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useCart } from "@/lib/cart";
import { money } from "@/lib/format";

const parent = getRouteApi("/s/$slug");

export const Route = createFileRoute("/s/$slug/p/$productId")({ head: ({ params, matches }) => {
  const parentData = (matches as unknown as { routeId: string; loaderData?: { store: { name: string; slug: string; currency: string }; products: Parameters<typeof productLd>[1][] } }[]).find((m) => m.routeId === "/s/$slug")?.loaderData;
  const prod = parentData?.products.find((x) => x.id === params.productId);
  const path = productPath(params.slug, params.productId);
  return { links: [canonicalLink(path)], scripts: parentData && prod ? [jsonLdScript(productLd(parentData.store, prod)), jsonLdScript(breadcrumbLd([{ name: "Taylo", path: "/" }, { name: parentData.store.name, path: storePath(params.slug) }, { name: prod.name, path }]))] : [], meta: [{ title: "Fashion design \u2014 Taylo" }, { name: "description", content: "Explore design photos, prices and sizes on Taylo." }, { property: "og:title", content: "Fashion design \u2014 Taylo" }, { property: "og:description", content: "Explore design photos, prices and sizes on Taylo." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }; }, component: ProductPage });

function ProductPage() {
  const { store, products } = parent.useLoaderData();
  const { productId } = Route.useParams();
  const p = products.find((x) => x.id === productId);
  const cart = useCart();
  const [active, setActive] = useState(0);
  const [size, setSize] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  if (!p) throw notFound();
  const imgs = [...p.product_images].sort((a, b) => a.position - b.position).map((i) => i.url);

  const add = () => {
    if (!size) { toast("Pick a size first"); return; }
    cart.add({ productId: p.id, storeSlug: store.slug, name: p.name, price: Number(p.price), currency: p.currency, size, quantity: qty, image: imgs[0] });
  };

  return (
    <main className="page-enter mx-auto grid max-w-6xl gap-8 px-4 pt-6 md:grid-cols-2 md:pt-10">
      <div>
        <Link to="/s/$slug" params={{ slug: store.slug }} className="mb-4 inline-flex h-11 items-center gap-2 rounded-full pr-4 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="h-4 w-4" />All designs</Link>
        <div className="overflow-hidden rounded-3xl bg-muted">
          {imgs[active] && <img src={imgs[active]} alt={p.name} className="aspect-[4/5] w-full object-cover" />}
        </div>
        {imgs.length > 1 && (
          <div className="mt-3 flex gap-2">
            {imgs.map((u, i) => (
              <button key={u} onClick={() => setActive(i)} aria-label={`Photo ${i + 1}`} className={`h-20 w-16 overflow-hidden rounded-xl transition ${i === active ? "ring-2 ring-ring" : "opacity-60"}`}>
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

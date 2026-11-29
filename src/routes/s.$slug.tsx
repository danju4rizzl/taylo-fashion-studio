import { pageMeta, storeDescription, storeImage, storePath, storeTitle } from "@/lib/seo";
import { StorefrontSkeleton } from "@/components/PageSkeletons";
import { createFileRoute, Link, notFound, Outlet } from "@tanstack/react-router";
import { ShoppingBag, Minus, Plus, X, LayoutDashboard } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { myStoreQuery } from "@/lib/data";
import { getStorefront } from "@/lib/storefront.functions";
import { useCart } from "@/lib/cart";
import { money } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { storeThemeScript } from "@/lib/theme";
import { useEffect } from "react";

export const Route = createFileRoute("/s/$slug")({
  loader: async ({ params }) => {
    const data = await getStorefront({ data: { slug: params.slug } });
    if (!data) throw notFound();
    return data;
  },
  head: ({ loaderData, params }) => {
    if (!loaderData) return { meta: [{ title: "Store - on Taylo.shop" }, { name: "robots", content: "noindex" }] };
    const { store, products } = loaderData;
    // Canonical links are set per page (store home, product) so they never conflict.
    return {
      scripts: [{ children: storeThemeScript(store.theme) }],
      meta: pageMeta({ title: storeTitle(store), description: storeDescription(store, products), path: storePath(store.slug ?? params.slug), image: storeImage(store, products) }),
    };
  },
  notFoundComponent: () => (
    <div className="grid min-h-screen place-items-center p-6 text-center">
      <div><h1 className="text-3xl">This store isn't open</h1><p className="mt-2 text-muted-foreground">Check the link and try again.</p><Button asChild className="mt-6"><Link to="/">Go to Taylo</Link></Button></div>
    </div>
  ),
  pendingComponent: StorefrontSkeleton, component: StoreLayout,
});

function StoreLayout() {
  const { store } = Route.useLoaderData();
  const cart = useCart();
  // Shoppers always see the theme the owner chose; revert to the default when leaving.
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", store.theme === "dark");
    return () => root.classList.remove("dark");
  }, [store.theme]);
  // Client-only owner check: public SSR stays identical for everyone.
  const { data: myStore } = useQuery({ ...myStoreQuery, staleTime: 60_000 });
  const isOwner = !!myStore && myStore.id === store.id;
  const items = cart.items.filter((i) => i.storeSlug === store.slug);
  const count = items.reduce((s, i) => s + i.quantity, 0);
  const total = items.reduce((s, i) => s + i.price * i.quantity, 0);

  return (
    <div className="relative min-h-screen">
      {store.announcement && <p className="bg-inverse px-4 py-2 text-center text-xs text-inverse-foreground sm:text-sm">{store.announcement}</p>}
      <header className="sticky top-0 z-30 px-3 pt-3">
        <div className="glass-strong mx-auto flex max-w-6xl items-center justify-between rounded-full py-1.5 pl-5 pr-1.5">
          <Link to="/s/$slug" params={{ slug: store.slug }} className="flex items-center gap-2 font-semibold tracking-tight">
            {store.logo_url && <img src={store.logo_url} alt="" className="h-8 w-8 rounded-full object-cover" />}
            {store.name}
          </Link>
          <div className="flex items-center">
            {isOwner && (
              <Button asChild variant="outline" size="sm" className="mr-1 rounded-full">
                <Link to="/dashboard"><LayoutDashboard className="h-4 w-4" /><span className="hidden sm:inline">Back to dashboard</span><span className="sm:hidden">Dashboard</span></Link>
              </Button>
            )}
            <button onClick={() => cart.setOpen(true)} aria-label={`Bag, ${count} items`} className="relative grid h-11 w-11 place-items-center rounded-full bg-primary text-primary-foreground active:scale-95">
              <ShoppingBag className="h-4 w-4" />
              {count > 0 && <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full border-2 border-background bg-primary px-1 text-[10px]">{count}</span>}
            </button>
          </div>
        </div>
      </header>

      <Outlet />

      <footer className="mx-auto max-w-6xl px-5 py-12 text-center text-xs text-muted-foreground">
        {store.name} · Powered by <Link to="/" className="underline">Taylo</Link>
      </footer>

      {/* Slide-in bag */}
      <div className={`fixed inset-0 z-40 bg-ink/40 transition-opacity ${cart.open ? "opacity-100" : "pointer-events-none opacity-0"}`} onClick={() => cart.setOpen(false)} />
      <aside aria-label="Your bag" className={`glass-strong fixed inset-y-2 right-2 z-50 flex w-[calc(100%-1rem)] max-w-sm flex-col rounded-3xl p-5 transition-transform duration-500 ease-out ${cart.open ? "translate-x-0" : "translate-x-[110%]"}`}>
        <div className="flex items-center justify-between">
          <h2 className="text-2xl">Your bag</h2>
          <button aria-label="Close bag" onClick={() => cart.setOpen(false)} className="grid h-11 w-11 place-items-center rounded-full hover:bg-accent"><X className="h-5 w-5" /></button>
        </div>
        <div className="mt-4 flex-1 space-y-3 overflow-y-auto">
          {items.length === 0 && <p className="py-16 text-center text-sm text-muted-foreground">Your bag is empty.<br />Find something you love.</p>}
          {cart.items.map((it, idx) => it.storeSlug !== store.slug ? null : (
            <div key={idx} className="flex gap-3 rounded-2xl border border-border p-2">
              {it.image && <img src={it.image} alt="" className="h-20 w-16 rounded-xl object-cover" />}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{it.name}</p>
                <p className="text-xs text-muted-foreground">Size {it.size} · {money(it.price, it.currency)}</p>
                <div className="mt-2 flex items-center gap-1">
                  <button aria-label="Less" onClick={() => cart.update(idx, it.quantity - 1)} className="grid h-9 w-9 place-items-center rounded-full border border-border"><Minus className="h-3 w-3" /></button>
                  <span className="w-6 text-center text-sm">{it.quantity}</span>
                  <button aria-label="More" onClick={() => cart.update(idx, it.quantity + 1)} className="grid h-9 w-9 place-items-center rounded-full border border-border"><Plus className="h-3 w-3" /></button>
                  <button onClick={() => cart.remove(idx)} className="ml-auto h-9 rounded-full px-3 text-xs text-muted-foreground hover:bg-accent">Remove</button>
                </div>
              </div>
            </div>
          ))}
        </div>
        {items.length > 0 && (
          <div className="border-t border-border pt-4">
            <div className="flex justify-between text-sm"><span>Total</span><span className="font-semibold">{money(total, store.currency)}</span></div>
            <Button asChild size="lg" className="mt-4 w-full" onClick={() => cart.setOpen(false)}>
              <Link to="/s/$slug/checkout" params={{ slug: store.slug }}>Checkout</Link>
            </Button>
          </div>
        )}
      </aside>
    </div>
  );
}

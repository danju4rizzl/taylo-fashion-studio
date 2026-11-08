import { breadcrumbLd, canonicalLink, jsonLdScript, productListLd, storeFromMatches, storeLd, storePath } from "@/lib/seo";
import { createFileRoute, getRouteApi, Link } from "@tanstack/react-router";
import { money } from "@/lib/format";

const parent = getRouteApi("/s/$slug");

export const Route = createFileRoute("/s/$slug/")({
  head: ({ params, matches }) => {
    const data = storeFromMatches(matches);
    const path = storePath(params.slug);
    return {
      links: [canonicalLink(path)],
      scripts: data
        ? [
            jsonLdScript(storeLd(data.store, data.products)),
            ...(data.products.length ? [jsonLdScript(productListLd(data.store, data.products))] : []),
            jsonLdScript(breadcrumbLd([{ name: "Taylo", path: "/" }, { name: data.store.name, path }])),
          ]
        : [],
    };
  },
  component: StoreHome,
});

function img(p: { product_images: { url: string; position: number }[] }) {
  return [...p.product_images].sort((a, b) => a.position - b.position)[0]?.url;
}

function StoreHome() {
  const { store, products } = parent.useLoaderData();
  const grid =
    store.layout === "minimal" ? "mx-auto max-w-md grid-cols-1" :
    store.layout === "editorial" ? "grid-cols-2 [&>*:first-child]:col-span-2" :
    "grid-cols-2 md:grid-cols-3";
  return (
    <main className="page-enter mx-auto max-w-6xl px-4 pt-10">
      <div className="mb-10 text-center">
        <h1 className="text-4xl sm:text-5xl">{store.name}</h1>
        {store.tagline && <p className="mt-2 text-muted-foreground">{store.tagline}</p>}
      </div>
      {products.length === 0 ? (
        <p className="py-20 text-center text-muted-foreground">New pieces are coming soon.</p>
      ) : (
        <div className={`grid gap-3 sm:gap-5 ${grid}`}>
          {products.map((p) => (
            <Link key={p.id} to="/s/$slug/p/$productId" params={{ slug: store.slug, productId: p.id }} className="group block">
              <div className="overflow-hidden rounded-3xl bg-muted">
                {img(p) && <img src={img(p)} alt={p.name} loading="lazy" className="aspect-[4/5] w-full object-cover transition duration-700 group-hover:scale-105" />}
              </div>
              <div className="mt-3 flex justify-between gap-2 px-1 text-sm">
                <p className="font-medium">{p.name}</p>
                <p className="text-muted-foreground">{money(Number(p.price), p.currency)}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}

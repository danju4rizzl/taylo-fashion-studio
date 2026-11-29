import { breadcrumbLd, canonicalLink, jsonLdScript, productListLd, storeFromMatches, storeLd, storePath } from "@/lib/seo";
import { createFileRoute, getRouteApi } from "@tanstack/react-router";
import { StorefrontHome } from "@/components/storefront/StorefrontHome";
import { layoutInfo } from "@/lib/store-layouts";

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

function StoreHome() {
  const { store, products } = parent.useLoaderData();
  return <StorefrontHome store={store} products={products} layout={layoutInfo(store.layout).id} />;
}

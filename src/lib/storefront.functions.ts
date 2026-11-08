import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

function publicClient() {
  const url = process.env["SUPABASE_URL"]!;
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  return createClient<Database>(url, key, {
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
}

export const getStorefront = createServerFn({ method: "GET" })
  .inputValidator((d: { slug: string }) => ({ slug: String(d.slug).toLowerCase().slice(0, 40) }))
  .handler(async ({ data }) => {
    const sb = publicClient();
    const { data: store } = await sb
      .from("stores")
      .select("id, name, slug, tagline, logo_url, layout, currency, theme")
      .eq("slug", data.slug)
      .eq("published", true)
      .maybeSingle();
    if (!store) return null;
    const { data: products } = await sb
      .from("products")
      .select("id, name, description, price, currency, sizes, category, product_images(url, position)")
      .eq("store_id", store.id)
      .eq("hidden", false)
      .order("created_at", { ascending: true });
    return { store, products: products ?? [] };
  });

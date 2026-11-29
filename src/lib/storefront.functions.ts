import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { effectiveLayout } from "@/lib/store-layouts";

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
    const base = "id, name, slug, tagline, logo_url, layout, currency, theme";
    const full = await sb
      .from("stores")
      .select(`${base}, announcement, about, featured_product_id`)
      .eq("slug", data.slug)
      .eq("published", true)
      .maybeSingle();
    // Until migration 0009 is applied the new columns don't exist; keep stores online without them.
    const store = full.error
      ? await sb.from("stores").select(base).eq("slug", data.slug).eq("published", true).maybeSingle()
          .then((r) => (r.data ? { ...r.data, announcement: null, about: null, featured_product_id: null } : null))
      : full.data;
    if (!store) return null;
    // Shoppers can't read plans, so the database decides whether a Pro layout is shown.
    const { data: shown, error: layoutError } = await sb.rpc("storefront_layout", { _store: store.id });
    // If the check is unavailable, treat the owner as free so Pro layouts are never shown unpaid.
    const layout = effectiveLayout(layoutError ? store.layout : (shown ?? store.layout), layoutError ? null : "pro");
    const { data: products } = await sb
      .from("products")
      .select("id, name, description, price, currency, sizes, category, product_images(url, position, is_ai)")
      .eq("store_id", store.id)
      .eq("hidden", false)
      .order("created_at", { ascending: true });
    return { store: { ...store, layout }, products: products ?? [] };
  });

import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import type { SeoStore } from "./seo";

/** Published stores and visible products, via the publishable (RLS) client. */
export async function loadSeoStores(): Promise<SeoStore[]> {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) throw new Error("Supabase is not configured");
  const sb = createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
  const { data: stores, error: storesError } = await sb.from("stores").select("id, name, slug, tagline, created_at, updated_at").eq("published", true).order("created_at");
  if (storesError) throw new Error(storesError.message);
  if (!stores?.length) return [];
  const { data: products, error: productsError } = await sb
    .from("products")
    .select("id, name, store_id, created_at, updated_at")
    .in("store_id", stores.map((s) => s.id))
    .eq("hidden", false)
    .order("created_at");
  if (productsError) throw new Error(productsError.message);
  return stores.map((s) => ({
    slug: s.slug,
    name: s.name,
    tagline: s.tagline,
    created_at: s.created_at,
    updated_at: s.updated_at,
    products: (products ?? []).filter((p) => p.store_id === s.id).map((p) => ({ id: p.id, name: p.name, created_at: p.created_at, updated_at: p.updated_at })),
  }));
}

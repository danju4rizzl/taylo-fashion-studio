import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import type { SeoStore } from "./seo";

/** Published stores and visible products, via the publishable (RLS) client. */
export async function loadSeoStores(): Promise<SeoStore[]> {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!url || !key) return [];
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
  const { data: stores } = await sb.from("stores").select("id, name, slug, tagline, created_at").eq("published", true).order("created_at");
  if (!stores?.length) return [];
  const { data: products } = await sb
    .from("products")
    .select("id, name, store_id, created_at")
    .in("store_id", stores.map((s) => s.id))
    .eq("hidden", false)
    .order("created_at");
  return stores.map((s) => ({
    slug: s.slug,
    name: s.name,
    tagline: s.tagline,
    created_at: s.created_at,
    products: (products ?? []).filter((p) => p.store_id === s.id).map((p) => ({ id: p.id, name: p.name, created_at: p.created_at })),
  }));
}

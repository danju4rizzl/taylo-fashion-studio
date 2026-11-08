import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { storeIndexUrls } from "@/lib/seo";

/** Owner-only: announce their published store and visible products to search engines. Best effort, safe to call often. */
export const announceStore = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    // RLS limits both reads to the caller's own store.
    const { data: store } = await context.supabase.from("stores").select("id, slug, published").eq("owner_id", context.userId).maybeSingle();
    if (!store?.published) return { sent: false };
    const { data: products } = await context.supabase.from("products").select("id").eq("store_id", store.id).eq("hidden", false);
    const { pingIndexNow } = await import("@/lib/indexnow.server");
    return pingIndexNow(storeIndexUrls(store.slug, (products ?? []).map((p) => p.id)));
  });

import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import { resolveVisibility, settingsPrompt, type StudioSettings } from "@/lib/studio-settings";

export const getPublicPhotos = createServerFn({ method: "GET" }).handler(async () => {
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  const sb = createClient<Database>(process.env["SUPABASE_URL"]!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => { const h = new Headers(init?.headers); if (h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization"); h.set("apikey", key); return fetch(input, { ...init, headers: h }); } },
  });
  const { data, error } = await sb.from("ai_generations").select("id, result_url, storage_path, design_name, settings, created_at").eq("visibility", "public").eq("status", "done").order("created_at", { ascending: false }).limit(100);
  if (error) throw error;
  return (data ?? []).map(p => ({ id: p.id, name: p.design_name ?? "Fashion photoshoot", url: p.storage_path ? `/api/public/studio/image/${p.id}` : p.result_url, created_at: p.created_at }));
});

export const saveStudioPhoto = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((data: { id: string; productId: string; image: string; settings: StudioSettings; custom: string; visibility: string }) => data)
  .handler(async ({ data, context }) => {
    const sb = context.supabase;
    const { data: existing } = await sb.from("ai_generations").select("id").eq("id", data.id).eq("designer_id", context.userId).maybeSingle();
    if (existing) return { id: existing.id };
    const { data: product, error: productError } = await sb.from("products").select("id, name, store_id").eq("id", data.productId).maybeSingle();
    if (productError || !product) throw new Error("Design not found.");
    const { data: store } = await sb.from("stores").select("owner_id").eq("id", product.store_id).maybeSingle();
    if (store?.owner_id !== context.userId) throw new Error("That design isn't yours.");
    const { data: sub } = await sb.from("subscriptions").select("plan").eq("designer_id", context.userId).maybeSingle();
    const visibility = resolveVisibility(sub?.plan, data.visibility);
    const prompt = settingsPrompt(data.settings, data.custom);
    const match = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(data.image);
    if (!match?.[2] || match[2].length > 14000000) throw new Error("Invalid photo.");
    const bytes = Uint8Array.from(atob(match[2]), c => c.charCodeAt(0));
    const path = `${context.userId}/studio/${data.id}.${match[1]}`;
    const { error: uploadError } = await sb.storage.from("designs").upload(path, bytes, { contentType: `image/${match[1]}`, upsert: false });
    if (uploadError && uploadError.message !== "The resource already exists") throw uploadError;
    const { error } = await sb.from("ai_generations").insert({ id: data.id, designer_id: context.userId, product_id: product.id, design_name: product.name, prompt, settings: { ...data.settings, custom: data.custom.slice(0, 1000) }, storage_path: path, visibility, status: "done" });
    if (error) throw error;
    return { id: data.id };
  });
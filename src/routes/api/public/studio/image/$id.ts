import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

export const Route = createFileRoute("/api/public/studio/image/$id")({ server: { handlers: {
  GET: async ({ params }) => {
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
    const sb = createClient<Database>(process.env["SUPABASE_URL"]!, key, {
      auth: { persistSession: false, autoRefreshToken: false },
      global: { fetch: (input, init) => { const headers = new Headers(init?.headers); if (headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization"); headers.set("apikey", key); return fetch(input, { ...init, headers }); } },
    });
    const { data: photo } = await sb.from("ai_generations").select("storage_path").eq("id", params.id).eq("visibility", "public").eq("status", "done").maybeSingle();
    if (!photo?.storage_path) return new Response("Photo not found", { status: 404 });
    const { data, error } = await sb.storage.from("designs").download(photo.storage_path);
    if (error || !data) return new Response("Photo not found", { status: 404 });
    return new Response(data, { headers: { "Content-Type": data.type || "image/png", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
  },
} } });
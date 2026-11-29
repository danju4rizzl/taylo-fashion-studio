import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import {
  buildPhotoshootPrompt,
  completedEventSse,
  fetchImageAsBase64,
  generateWithGateway,
  generateWithGeminiDirect,
} from "@/lib/studio-generate.server";

function userClient(token: string) {
  const url = process.env["SUPABASE_URL"]!;
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"]!;
  return createClient<Database>(url, key, {
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`) headers.delete("Authorization");
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
      headers: { Authorization: `Bearer ${token}` },
    },
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
  });
}

const jsonError = (status: number, message: string) =>
  new Response(JSON.stringify({ error: message }), { status, headers: { "Content-Type": "application/json" } });

export const Route = createFileRoute("/api/studio/generate")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const token = request.headers.get("authorization")?.replace(/^Bearer /i, "");
        if (!token) return jsonError(401, "Please log in again.");
        const sb = userClient(token);
        const { data: claims, error: authError } = await sb.auth.getClaims(token);
        if (authError || !claims?.claims?.sub) return jsonError(401, "Please log in again.");

        let body: { productId?: string; sourceUrl?: string; prompt?: string; stream?: boolean };
        try {
          body = await request.json();
        } catch {
          return jsonError(400, "Bad request.");
        }
        const { productId, sourceUrl, prompt: styleNote } = body;
        const stream = body.stream !== false;
        if (!productId || !sourceUrl) return jsonError(400, "Pick a design first.");

        // RLS only returns the row when the designer owns the store it belongs to.
        const { data: product } = await sb.from("products").select("id, store_id, product_images(url)").eq("id", productId).maybeSingle();
        if (!product) return jsonError(403, "That design isn't yours.");
        const { data: store } = await sb.from("stores").select("owner_id").eq("id", product.store_id).maybeSingle();
        if (store?.owner_id !== claims.claims.sub) return jsonError(403, "That design isn't yours.");
        if (!product.product_images.some(photo => photo.url === sourceUrl)) return jsonError(400, "Choose a photo from this design.");

        const { data: remaining } = await sb.rpc("spend_ai_credit");
        if (typeof remaining !== "number" || remaining < 0) {
          return jsonError(402, "You're out of AI photos. Upgrade to Pro for 200 every month.");
        }
        const refund = () => sb.rpc("refund_ai_credit");

        let image;
        try {
          image = await fetchImageAsBase64(sourceUrl);
        } catch {
          await refund();
          return jsonError(400, "We couldn't load that design photo. Try re-uploading it.");
        }
        const prompt = buildPhotoshootPrompt(styleNote);

        // 1) The workspace's own Google Gemini key, when configured.
        const googleKey = process.env["GOOGLE_API_KEY"] || process.env["GEMINI_API_KEY"];
        let geminiUnavailable = false;
        if (googleKey) {
          const result = await generateWithGeminiDirect(googleKey, prompt, image);
          if (result.ok) {
            return new Response(completedEventSse(result.b64), {
              status: 200,
              headers: { "Content-Type": "text/event-stream", "Cache-Control": "no-cache, no-transform" },
            });
          }
          geminiUnavailable = result.unavailable;
          // Any failure falls through to the gateway.
        }

        // 2) Lovable AI Gateway fallback.
        const lovableKey = process.env["LOVABLE_API_KEY"];
        if (!lovableKey) {
          await refund();
          if (!googleKey) return jsonError(500, "The photo studio isn't configured yet.");
          return geminiUnavailable
            ? jsonError(503, "The photo studio is temporarily unavailable. Your credit was returned — please try again later.")
            : jsonError(502, "The photo studio couldn't create that photo. Your credit was returned — please try again.");
        }
        let upstream: Response;
        try {
          upstream = await generateWithGateway(lovableKey, prompt, image, stream, request.signal);
        } catch (error) {
          if (request.signal.aborted || (error instanceof Error && error.name === "AbortError")) {
            return new Response(null, { status: 499 });
          }
          await refund();
          return jsonError(502, "The photo studio is unreachable. Your credit was returned.");
        }
        if (!upstream.ok || !upstream.body) {
          await refund();
          const message = await upstream.text().catch(() => "");
          return jsonError(
            upstream.status === 429 ? 429 : 502,
            "The photo studio is busy right now. Your credit was returned — please try again.",
          );
        }
        return new Response(upstream.body, {
          status: 200,
          headers: {
            "Content-Type": upstream.headers.get("Content-Type") ?? "text/event-stream",
            "Cache-Control": "no-cache, no-transform",
          },
        });
      },
    },
  },
});

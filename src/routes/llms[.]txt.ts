import { createFileRoute } from "@tanstack/react-router";
import { buildLlmsTxt } from "@/lib/seo";

export const Route = createFileRoute("/llms.txt")({ server: { handlers: {
  GET: async () => {
    try {
      const { loadSeoStores } = await import("@/lib/seo-data.server");
      const body = buildLlmsTxt(await loadSeoStores());
      return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=600" } });
    } catch (e) {
      console.error("llms.txt failed", e);
      return new Response("Temporarily unavailable", { status: 503, headers: { "Retry-After": "300", "Cache-Control": "no-store" } });
    }
  },
} } });

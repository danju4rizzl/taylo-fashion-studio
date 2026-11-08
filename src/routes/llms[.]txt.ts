import { createFileRoute } from "@tanstack/react-router";
import { buildLlmsTxt } from "@/lib/seo";

export const Route = createFileRoute("/llms.txt")({ server: { handlers: {
  GET: async () => {
    const { loadSeoStores } = await import("@/lib/seo-data.server");
    const body = buildLlmsTxt(await loadSeoStores().catch(() => []));
    return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=600" } });
  },
} } });

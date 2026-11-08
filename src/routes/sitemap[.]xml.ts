import { createFileRoute } from "@tanstack/react-router";
import { buildSitemapXml, sitemapEntries } from "@/lib/seo";

export const Route = createFileRoute("/sitemap.xml")({ server: { handlers: {
  GET: async () => {
    const { loadSeoStores } = await import("@/lib/seo-data.server");
    const xml = buildSitemapXml(sitemapEntries(await loadSeoStores().catch(() => [])));
    return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=600" } });
  },
} } });

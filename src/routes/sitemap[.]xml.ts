import { createFileRoute } from "@tanstack/react-router";
import { buildSitemapXml, sitemapEntries } from "@/lib/seo";

export const Route = createFileRoute("/sitemap.xml")({ server: { handlers: {
  GET: async () => {
    try {
      const { loadSeoStores } = await import("@/lib/seo-data.server");
      const xml = buildSitemapXml(sitemapEntries(await loadSeoStores()));
      return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=600" } });
    } catch (e) {
      // Never serve (and cache) an empty sitemap because of a temporary database error: crawlers retry a 503.
      console.error("sitemap failed", e);
      return new Response("Sitemap temporarily unavailable", { status: 503, headers: { "Retry-After": "300", "Cache-Control": "no-store" } });
    }
  },
} } });

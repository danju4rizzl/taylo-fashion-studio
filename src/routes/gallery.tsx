import { canonicalLink } from "@/lib/seo";
import { GallerySkeleton } from "@/components/PageSkeletons";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { ArrowLeft, Sparkles } from "lucide-react";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { publicPhotosQuery } from "@/lib/studio-gallery";

export const Route = createFileRoute("/gallery")({
  loader: ({ context }) => context.queryClient.ensureQueryData(publicPhotosQuery),
  head: () => ({
    links: [canonicalLink("/gallery")], meta: [
    { title: "Photoshoot Gallery — Taylo" },
    { name: "description", content: "Explore public fashion photoshoots created by designers on Taylo." },
    { property: "og:title", content: "Photoshoot Gallery — Taylo" },
    { property: "og:description", content: "Fashion designs brought to life by the Taylo community." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }),
  pendingComponent: GallerySkeleton, component: Gallery,
});
function Gallery() {
  const { data: photos } = useSuspenseQuery(publicPhotosQuery);
  return <div className="min-h-screen">
    <header className="border-b"><div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-4"><Logo /><div className="flex items-center gap-2"><Button asChild variant="outline"><Link to="/dashboard/studio"><Sparkles />AI Studio</Link></Button></div></div></header>
    <main className="mx-auto max-w-6xl px-5 py-10">
      <Button asChild variant="ghost" className="mb-6"><Link to="/"><ArrowLeft />Home</Link></Button>
      <div className="mb-8"><p className="mb-2 text-sm text-muted-foreground">Made by the Taylo community</p><h1 className="text-4xl sm:text-5xl">Photoshoot gallery</h1></div>
      {photos.length ? <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">{photos.filter(p => p.url).map(p => <figure key={p.id} className="overflow-hidden rounded-3xl border bg-card"><a href={p.url ?? undefined} target="_blank" rel="noreferrer" aria-label={`Open ${p.name}`}><img src={p.url ?? undefined} alt={p.name} className="aspect-[4/5] w-full object-cover" loading="lazy" /></a><figcaption className="p-4"><h2 className="truncate text-sm">{p.name}</h2><p className="mt-1 text-xs text-muted-foreground">{new Date(p.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" })}</p></figcaption></figure>)}</div> : <div className="border-y py-20 text-center"><Sparkles className="mx-auto mb-4 h-8 w-8" /><h2 className="text-xl">The first looks are on their way</h2><Button asChild className="mt-5"><Link to="/dashboard/studio">Create a photoshoot</Link></Button></div>}
    </main>
  </div>;
}
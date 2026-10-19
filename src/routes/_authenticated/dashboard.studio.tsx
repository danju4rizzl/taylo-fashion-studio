import { createFileRoute, Link } from "@tanstack/react-router";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/Help";

export const Route = createFileRoute("/_authenticated/dashboard/studio")({ component: Studio });

function Studio() {
  return (
    <div className="page-enter">
      <h1 className="text-3xl sm:text-4xl">AI Studio</h1>
      <p className="mt-1 text-muted-foreground">Turn a photo of your design into a full model photoshoot.</p>
      <div className="mt-8 grid grid-cols-2 gap-3">
        {[["/images/garment-flat.jpg", "Your photo"], ["/images/product-1.jpg", "AI model"]].map(([src, l]) => (
          <figure key={l} className="relative overflow-hidden rounded-3xl">
            <img src={src} alt={l} loading="lazy" className="aspect-[4/5] w-full object-cover" />
            <figcaption className="glass-dark absolute bottom-3 left-3 rounded-full px-3 py-1 text-xs">{l}</figcaption>
          </figure>
        ))}
      </div>
      <div className="mt-6">
        <EmptyState icon={<Sparkles className="h-6 w-6" />} title="Photoshoots are almost here" text="Soon you'll pick a design, choose a model and get studio photos in about a minute. Make sure your designs have a clear photo."
          action={<Button asChild><Link to="/dashboard/designs">Check my designs</Link></Button>} />
      </div>
    </div>
  );
}

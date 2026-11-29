import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ImagePlus, Loader2, Lock, Plus, Sparkles, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { AiBadge } from "@/components/AiBadge";
import { uploadImage } from "@/lib/data";
import { myPhotosQuery } from "@/lib/studio-gallery";
import { coverOrder, isStudioImage, nextPosition, sortPhotos, studioImageUrl } from "@/lib/product-photos";

export type DesignWithPhotos = {
  id: string;
  name: string;
  product_images: { id: string; url: string; position: number; is_ai: boolean }[];
};

type Props = { design: DesignWithPhotos | null; storeId: string; onOpenChange: (open: boolean) => void };

const message = (e: unknown) => (e as { message?: string })?.message ?? "Something went wrong. Please try again.";

/** Pick a design's cover, add or remove photos, and bring in its Photo Studio pictures. Changes save straight away. */
export function DesignPhotos({ design, storeId, onOpenChange }: Props) {
  const qc = useQueryClient();
  const [busy, setBusy] = useState<string | null>(null);
  const { data: studio = [], isLoading: studioLoading } = useQuery({ ...myPhotosQuery, enabled: !!design });
  const photos = sortPhotos(design?.product_images);
  const inStore = (g: { id: string; result_url: string | null }) => photos.some((p) => isStudioImage(p.url, g.id, g.result_url));
  const studioForDesign = design ? studio.filter((g) => g.product_id === design.id && g.url && !inStore(g)) : [];

  const run = async (key: string, work: () => Promise<void>, done: string) => {
    if (busy) return;
    setBusy(key);
    try {
      await work();
      await qc.invalidateQueries({ queryKey: ["products", storeId] });
      toast.success(done);
    } catch (e) { toast.error(message(e)); }
    finally { setBusy(null); }
  };

  const makeCover = (id: string) => run(`cover-${id}`, async () => {
    const results = await Promise.all(coverOrder(photos, id).map((u) => supabase.from("product_images").update({ position: u.position }).eq("id", u.id)));
    const failed = results.find((r) => r.error);
    if (failed?.error) throw failed.error;
  }, "Cover photo changed");

  const remove = (id: string) => {
    if (!confirm(photos.length === 1 ? "Remove the only photo? Shoppers will see a blank card." : "Remove this photo from the design?")) return;
    return run(`remove-${id}`, async () => {
      const { error } = await supabase.from("product_images").delete().eq("id", id);
      if (error) throw error;
    }, "Photo removed");
  };

  const upload = (file: File | undefined) => {
    if (!file || !design) return;
    if (!file.type.startsWith("image/")) { toast.error("Please choose a photo"); return; }
    return run("upload", async () => {
      const url = await uploadImage(file);
      const { error } = await supabase.from("product_images").insert({ product_id: design.id, url, position: nextPosition(photos), is_ai: false });
      if (error) throw error;
    }, "Photo added");
  };

  const addStudio = (g: (typeof studio)[number], asCover: boolean) => run(`studio-${g.id}`, async () => {
    const url = g.storage_path ? studioImageUrl(window.location.origin, g.id) : g.result_url;
    if (!url || !design) throw new Error("This photo isn't ready yet.");
    const position = asCover ? Math.min(0, ...photos.map((p) => p.position)) - 1 : nextPosition(photos);
    const { error } = await supabase.from("product_images").insert({ product_id: design.id, url, position, is_ai: true });
    if (error) throw error;
  }, asCover ? "AI photo is now the cover" : "AI photo added");

  return (
    <Sheet open={!!design} onOpenChange={onOpenChange}>
      <SheetContent className="glass-strong w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader>
          <SheetTitle className="text-2xl">Photos</SheetTitle>
          <SheetDescription>{design?.name}. The first photo is the cover shoppers see in your store.</SheetDescription>
        </SheetHeader>
        <div className="space-y-8 px-4 pb-8">
          <section>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-medium">In your store · {photos.length}</h3>
              <label className={`inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border border-border px-3 text-sm hover:bg-accent ${busy ? "pointer-events-none opacity-50" : ""}`}>
                {busy === "upload" ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}Upload
                <input type="file" accept="image/*" className="sr-only" onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = ""; }} />
              </label>
            </div>
            {photos.length === 0 ? (
              <p className="mt-3 rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">No photos yet. Upload one or add an AI photo below.</p>
            ) : (
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {photos.map((p, i) => (
                  <figure key={p.id} className={`overflow-hidden rounded-2xl border ${i === 0 ? "border-primary ring-2 ring-primary" : "border-border"}`}>
                    <div className="relative aspect-[4/5] bg-muted">
                      <img src={p.url} alt="" loading="lazy" className="h-full w-full object-cover" />
                      {i === 0 && <span className="absolute left-2 top-2 rounded-full bg-primary px-2 py-0.5 text-[11px] font-medium text-primary-foreground">Cover</span>}
                      {p.is_ai && <AiBadge />}
                    </div>
                    <figcaption className="flex">
                      {i === 0 ? (
                        <span className="flex h-11 flex-1 items-center justify-center gap-1 text-xs text-muted-foreground"><Star className="h-3.5 w-3.5 fill-current" />Cover</span>
                      ) : (
                        <button type="button" disabled={!!busy} onClick={() => makeCover(p.id)} className="flex h-11 flex-1 items-center justify-center gap-1 text-xs hover:bg-accent disabled:opacity-50">
                          {busy === `cover-${p.id}` ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Star className="h-3.5 w-3.5" />}Make cover
                        </button>
                      )}
                      <button type="button" disabled={!!busy} onClick={() => remove(p.id)} aria-label="Remove photo" title="Remove photo" className="grid h-11 w-11 place-items-center border-l border-border hover:bg-accent disabled:opacity-50">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </figcaption>
                  </figure>
                ))}
              </div>
            )}
          </section>

          <section>
            <div className="flex items-center justify-between gap-2">
              <h3 className="flex items-center gap-1.5 text-sm font-medium"><Sparkles className="h-4 w-4" />From Photo Studio</h3>
              <Button asChild variant="ghost" size="sm"><Link to="/dashboard/studio">Make more</Link></Button>
            </div>
            <p className="mt-1 text-xs text-muted-foreground">AI photos always show a small "AI photo" label in your store, so shoppers know.</p>
            {studioLoading ? (
              <p className="mt-3 flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" />Loading your AI photos…</p>
            ) : studioForDesign.length === 0 ? (
              <p className="mt-3 rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">No other AI photos for this design. Make some in Photo Studio.</p>
            ) : (
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {studioForDesign.map((g) => {
                  const locked = g.visibility === "private";
                  return (
                    <figure key={g.id} className="overflow-hidden rounded-2xl border border-border">
                      <div className="relative aspect-[4/5] bg-muted">
                        <img src={g.url!} alt="" loading="lazy" className={`h-full w-full object-cover ${locked ? "opacity-60" : ""}`} />
                        <AiBadge />
                      </div>
                      {locked ? (
                        <figcaption className="flex min-h-11 items-center gap-1 px-2 text-[11px] text-muted-foreground"><Lock className="h-3 w-3 shrink-0" />Private. Make it public in Photo Studio to use it.</figcaption>
                      ) : (
                        <figcaption className="flex">
                          <button type="button" disabled={!!busy} onClick={() => addStudio(g, true)} className="flex h-11 flex-1 items-center justify-center gap-1 text-xs hover:bg-accent disabled:opacity-50">
                            {busy === `studio-${g.id}` ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Star className="h-3.5 w-3.5" />}Use as cover
                          </button>
                          <button type="button" disabled={!!busy} onClick={() => addStudio(g, false)} aria-label="Add to photos" title="Add to photos" className="grid h-11 w-11 place-items-center border-l border-border hover:bg-accent disabled:opacity-50">
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </figcaption>
                      )}
                    </figure>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </SheetContent>
    </Sheet>
  );
}

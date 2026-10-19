import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { Check, Loader2, Shirt, Sparkles, Square, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/Help";
import { firstImage, myStoreQuery, productsQuery, subscriptionQuery, uploadImage } from "@/lib/data";
import { streamImage } from "@/lib/stream-image";

export const Route = createFileRoute("/_authenticated/dashboard/studio")({
  loader: async ({ context }) => {
    const store = (await context.queryClient.ensureQueryData(myStoreQuery))!;
    await Promise.all([
      context.queryClient.ensureQueryData(productsQuery(store.id)),
      context.queryClient.ensureQueryData(subscriptionQuery),
    ]);
  },
  head: () => ({
    meta: [
      { title: "AI Studio — Taylo" },
      { name: "description", content: "Turn a photo of your design into a full AI model photoshoot." },
    ],
  }),
  component: Studio,
});

type Phase = "idle" | "working" | "done";

function Studio() {
  const qc = useQueryClient();
  const { data: store } = useSuspenseQuery(myStoreQuery);
  const { data: products } = useSuspenseQuery(productsQuery(store!.id));
  const { data: sub } = useSuspenseQuery(subscriptionQuery);

  const withPhotos = products.filter((p) => firstImage(p));
  const [selected, setSelected] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [preview, setPreview] = useState<string | null>(null);
  const [isFinal, setIsFinal] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const credits = sub?.ai_credits ?? 0;
  const product = withPhotos.find((p) => p.id === selected);
  const working = phase === "working";

  const generate = async () => {
    if (!product) {
      toast.error("Pick a design first");
      return;
    }
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;
    if (!token) {
      toast.error("Please log in again");
      return;
    }
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setPhase("working");
    setPreview(null);
    setIsFinal(false);
    setSaved(false);
    try {
      await streamImage(
        "/api/studio/generate",
        { productId: product.id, sourceUrl: firstImage(product), prompt: note },
        (url, final) => {
          setPreview(url);
          setIsFinal(final);
          if (final) setPhase("done");
        },
        ctrl.signal,
        { Authorization: `Bearer ${token}` },
      );
      qc.invalidateQueries({ queryKey: ["subscription"] });
    } catch (error) {
      if (ctrl.signal.aborted) {
        setPhase("idle");
        toast("Photoshoot stopped");
      } else {
        setPhase("idle");
        toast.error(error instanceof Error ? error.message : "The photoshoot failed. Please try again.");
      }
    }
  };

  const stop = () => abortRef.current?.abort();

  const save = async () => {
    if (!preview || !product) return;
    setSaving(true);
    try {
      const blob = await (await fetch(preview)).blob();
      const file = new File([blob], "photoshoot.png", { type: "image/png" });
      const url = await uploadImage(file);
      const { data: userData } = await supabase.auth.getUser();
      await supabase.from("product_images").insert({ product_id: product.id, url, is_ai: true, position: 10 });
      await supabase.from("ai_generations").insert({
        designer_id: userData.user!.id,
        product_id: product.id,
        prompt: note.trim() || null,
        source_url: firstImage(product) ?? null,
        result_url: url,
        status: "done",
      });
      await qc.invalidateQueries({ queryKey: ["products", store!.id] });
      setSaved(true);
      toast.success("Saved to your design — it's now in your store's gallery");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save the photo");
    } finally {
      setSaving(false);
    }
  };

  if (withPhotos.length === 0) {
    return (
      <div className="page-enter">
        <h1 className="text-3xl sm:text-4xl">AI Studio</h1>
        <p className="mt-1 text-muted-foreground">Turn a photo of your design into a full model photoshoot.</p>
        <div className="mt-8">
          <EmptyState
            icon={<Shirt className="h-6 w-6" />}
            title="Add a design with a photo first"
            text="The studio needs a clear photo of your garment — a phone photo is enough. Add a design, then come back here."
            action={<Button asChild><Link to="/dashboard/designs" search={{ add: true }}>Add a design</Link></Button>}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="page-enter">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl sm:text-4xl">AI Studio</h1>
          <p className="mt-1 text-muted-foreground">Turn a photo of your design into a full model photoshoot.</p>
        </div>
        <span className="glass rounded-full px-4 py-2 text-sm">
          {credits} AI {credits === 1 ? "photo" : "photos"} left
        </span>
      </div>

      {/* Step 1 — pick a design */}
      <h2 className="mt-8 text-lg">1. Pick a design</h2>
      <div className="mt-3 grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-5">
        {withPhotos.map((p) => {
          const img = firstImage(p)!;
          const active = selected === p.id;
          return (
            <button
              key={p.id}
              onClick={() => setSelected(p.id)}
              aria-pressed={active}
              className={`relative overflow-hidden rounded-3xl border-2 transition ${active ? "border-foreground" : "border-transparent opacity-70 hover:opacity-100"}`}
            >
              <img src={img} alt={p.name} loading="lazy" className="aspect-[4/5] w-full object-cover" />
              {active && (
                <span className="glass-dark absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full">
                  <Check className="h-4 w-4" />
                </span>
              )}
              <span className="glass-dark absolute inset-x-2 bottom-2 truncate rounded-full px-2 py-1 text-xs">{p.name}</span>
            </button>
          );
        })}
      </div>

      {/* Step 2 — style note */}
      <h2 className="mt-8 text-lg">2. Add a styling note <span className="text-sm font-normal text-muted-foreground">(optional)</span></h2>
      <div className="glass mt-3 flex items-center gap-2 rounded-full px-4">
        <Wand2 className="h-4 w-4 shrink-0 text-muted-foreground" />
        <input
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="e.g. Lagos street style, golden hour, denim jacket"
          className="h-12 flex-1 bg-transparent text-sm outline-none"
          maxLength={200}
        />
      </div>

      {/* Step 3 — generate */}
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <Button size="lg" disabled={working || !product || credits <= 0} onClick={generate}>
          {working ? <><Loader2 className="animate-spin" />Creating your photoshoot…</> : <><Sparkles />Generate photoshoot</>}
        </Button>
        {working && (
          <Button size="lg" variant="outline" onClick={stop}><Square />Stop</Button>
        )}
        {credits <= 0 && !working && (
          <p className="text-sm text-muted-foreground">You're out of AI photos. Upgrade to Pro for 200 every month.</p>
        )}
      </div>

      {/* Progress + result */}
      {(working || preview) && (
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <figure className="relative overflow-hidden rounded-3xl">
            <img src={firstImage(product!)!} alt="Your original photo" className="aspect-[4/5] w-full object-cover" />
            <figcaption className="glass-dark absolute bottom-3 left-3 rounded-full px-3 py-1 text-xs">Your photo</figcaption>
          </figure>
          <figure className="glass relative grid place-items-center overflow-hidden rounded-3xl">
            {preview ? (
              <>
                <img
                  src={preview}
                  alt="AI photoshoot result"
                  className={`aspect-[4/5] w-full object-cover transition-[filter] duration-500 ${isFinal ? "blur-0" : "blur-2xl"}`}
                />
                <figcaption className="glass-dark absolute bottom-3 left-3 rounded-full px-3 py-1 text-xs">
                  {isFinal ? "AI model photo" : "Painting your photoshoot…"}
                </figcaption>
              </>
            ) : (
              <div className="flex aspect-[4/5] flex-col items-center justify-center gap-3 p-6 text-center">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                <p className="text-sm text-muted-foreground">Creating your photoshoot — this takes about a minute.</p>
              </div>
            )}
          </figure>
        </div>
      )}

      {phase === "done" && preview && (
        <div className="mt-6 flex flex-wrap gap-3">
          <Button size="lg" onClick={save} disabled={saving || saved}>
            {saving ? <><Loader2 className="animate-spin" />Saving…</> : saved ? <><Check />Saved to your design</> : "Save to this design"}
          </Button>
          <Button size="lg" variant="outline" onClick={generate} disabled={credits <= 0}>
            <Sparkles />Try another one
          </Button>
        </div>
      )}
    </div>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Check, Circle, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Help } from "@/components/Help";
import { myStoreQuery, productsQuery } from "@/lib/data";
import { storeTitle } from "@/lib/seo";

export const Route = createFileRoute("/_authenticated/dashboard/store")({ head: () => ({ meta: [{ title: "Store settings \u2014 Taylo" }, { name: "description", content: "Update your brand and storefront layout on Taylo." }, { property: "og:title", content: "Store settings \u2014 Taylo" }, { property: "og:description", content: "Update your brand and storefront layout on Taylo." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }), component: StorePage });

function StorePage() {
  const qc = useQueryClient();
  const { data: store } = useSuspenseQuery(myStoreQuery);
  const [name, setName] = useState(store!.name);
  const [tagline, setTagline] = useState(store!.tagline ?? "");
  const [layout, setLayout] = useState(store!.layout);
  const { data: products } = useSuspenseQuery(productsQuery(store!.id));
  const visible = products.filter((p) => !p.hidden);
  const seoChecks = [
    { ok: store!.published, label: "Your store is open to the public", fix: "Turn on \"Store is open\" above." },
    { ok: (store!.tagline ?? "").trim().length >= 20, label: "Your tagline describes your brand (20+ characters)", fix: "Add a short line about what you make and where." },
    { ok: !!store!.logo_url, label: "You have a logo", fix: "A logo is used when a design has no photo." },
    { ok: visible.length > 0, label: "At least one design is showing", fix: "Add a design so there is something to find." },
    { ok: visible.length > 0 && visible.every((p) => (p.description ?? "").trim().length >= 30), label: "Every design has a description (30+ characters)", fix: "Describe fabric, fit and colours. People search for these words." },
    { ok: visible.length > 0 && visible.every((p) => (p.product_images?.length ?? 0) > 0), label: "Every design has a photo", fix: "Designs with photos show up in image results and when shared." },
  ];
  const save = async (patch: { published?: boolean; name?: string; tagline?: string; layout?: string }) => {
    const { error } = await supabase.from("stores").update(patch).eq("id", store!.id);
    if (error) { toast.error(error.message); return; }
    qc.invalidateQueries({ queryKey: ["my-store"] });
    toast.success("Saved");
  };
  return (
    <div className="page-enter">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl sm:text-4xl">Store</h1>
        <Button asChild variant="glass"><a href={`/s/${store!.slug}`} target="_blank" rel="noreferrer">View <ExternalLink /></a></Button>
      </div>
      <div className="glass mt-6 space-y-5 rounded-3xl p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1"><p className="font-medium">Store is open</p><Help text="Turn off to hide your store while you prepare a new collection." /></div>
          <Switch checked={store!.published} onCheckedChange={(v) => save({ published: v })} aria-label="Store is open" />
        </div>
        <div className="space-y-1.5"><Label htmlFor="sn">Brand name</Label><Input id="sn" className="h-11 rounded-xl" value={name} onChange={(e) => setName(e.target.value)} /></div>
        <div className="space-y-1.5"><Label htmlFor="tg">Tagline</Label><Input id="tg" className="h-11 rounded-xl" value={tagline} onChange={(e) => setTagline(e.target.value)} placeholder="Hand-dyed in Abeokuta" /></div>
        <div className="space-y-1.5">
          <Label>Layout</Label>
          <div className="flex gap-2">{["grid", "editorial", "minimal"].map((l) => (
            <button key={l} onClick={() => setLayout(l)} className={`h-11 flex-1 rounded-full border text-sm capitalize ${layout === l ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>{l === "grid" ? "Gallery" : l}</button>
          ))}</div>
        </div>
        <Button onClick={() => save({ name, tagline, layout })}>Save changes</Button>
      </div>
      <div className="glass mt-6 space-y-3 rounded-3xl p-6">
        <div className="flex items-center gap-1"><h2 className="text-lg">Get found on Google</h2><Help text="Google and AI assistants read your brand name, tagline and design descriptions. The more you add, the easier you are to find." /></div>
        <p className="text-sm text-muted-foreground">Your store appears in search as <span className="font-medium text-foreground">{storeTitle({ name })}</span>. Most stores take a few days to a few weeks to show up after they open.</p>
        <ul className="space-y-2 text-sm">
          {seoChecks.map((c) => (
            <li key={c.label} className="flex gap-2">
              <span aria-hidden className="mt-0.5">{c.ok ? <Check className="h-4 w-4" /> : <Circle className="h-4 w-4 text-muted-foreground" />}</span>
              <span><span className={c.ok ? "" : "font-medium"}>{c.label}</span>{!c.ok && <span className="block text-muted-foreground">{c.fix}</span>}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

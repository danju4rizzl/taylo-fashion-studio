import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Help } from "@/components/Help";
import { myStoreQuery } from "@/lib/data";

export const Route = createFileRoute("/_authenticated/dashboard/store")({ head: () => ({ meta: [{ title: "Store settings \u2014 Taylo" }, { name: "description", content: "Update your brand and storefront layout on Taylo." }, { property: "og:title", content: "Store settings \u2014 Taylo" }, { property: "og:description", content: "Update your brand and storefront layout on Taylo." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }), component: StorePage });

function StorePage() {
  const qc = useQueryClient();
  const { data: store } = useSuspenseQuery(myStoreQuery);
  const [name, setName] = useState(store!.name);
  const [tagline, setTagline] = useState(store!.tagline ?? "");
  const [layout, setLayout] = useState(store!.layout);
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
    </div>
  );
}

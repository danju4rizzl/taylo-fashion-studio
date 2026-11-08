import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Eye, EyeOff, Pencil, Plus, Search, Trash2, Shirt, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { EmptyState } from "@/components/Help";
import { DesignForm, emptyDesign, type DesignValues } from "@/components/DesignForm";
import { firstImage, myStoreQuery, productsQuery } from "@/lib/data";
import { money } from "@/lib/format";
import { announceStore } from "@/lib/indexnow.functions";

export const Route = createFileRoute("/_authenticated/dashboard/designs")({
  validateSearch: (s: Record<string, unknown>): { add?: boolean } => (s["add"] === true || s["add"] === "true" ? { add: true } : {}),
  loader: async ({ context }) => {
    const store = (await context.queryClient.ensureQueryData(myStoreQuery))!;
    await context.queryClient.ensureQueryData(productsQuery(store.id));
  },
  head: () => ({ meta: [{ title: "Your designs \u2014 Taylo" }, { name: "description", content: "Manage the designs and photos in your Taylo store." }, { property: "og:title", content: "Your designs \u2014 Taylo" }, { property: "og:description", content: "Manage the designs and photos in your Taylo store." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }), component: Designs,
});

const FILTERS = ["All", "Showing", "Hidden"] as const;

function Designs() {
  const { add } = Route.useSearch();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: store } = useSuspenseQuery(myStoreQuery);
  const { data: products } = useSuspenseQuery(productsQuery(store!.id));
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("All");
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<DesignValues>(emptyDesign);
  const [saving, setSaving] = useState(false);
  const open = !!add || editing !== null;

  const list = products.filter(
    (p) => p.name.toLowerCase().includes(q.toLowerCase()) && (filter === "All" || (filter === "Hidden" ? p.hidden : !p.hidden)),
  );
  const refresh = () => qc.invalidateQueries({ queryKey: ["products", store!.id] });
  const close = () => { setEditing(null); setForm(emptyDesign); navigate({ to: "/dashboard/designs", search: {} }); };

  const startEdit = (p: (typeof products)[number]) => {
    setEditing(p.id);
    setForm({ name: p.name, price: String(p.price), currency: p.currency, sizes: p.sizes, description: p.description ?? "", ...(firstImage(p) ? { image: firstImage(p)! } : {}) });
  };

  const save = async (): Promise<void> => {
    if (!form.name.trim() || !Number(form.price)) { toast.error("Add a name and price first"); return; }
    setSaving(true);
    const row = { name: form.name, price: Number(form.price), currency: form.currency, sizes: form.sizes, description: form.description };
    let id = editing;
    if (editing) {
      await supabase.from("products").update(row).eq("id", editing);
    } else {
      const { data, error } = await supabase.from("products").insert({ ...row, store_id: store!.id }).select().single();
      if (error) { setSaving(false); toast.error(error.message); return; }
      id = data.id;
    }
    const existing = products.find((p) => p.id === id);
    if (form.image && id && firstImage(existing ?? {}) !== form.image) {
      await supabase.from("product_images").insert({ product_id: id, url: form.image, position: -1 });
    }
    await refresh();
    announceStore().catch((err) => console.error(err));
    setSaving(false);
    toast.success(editing ? "Design updated" : "Design added");
    close();
  };

  const toggleHide = async (id: string, hidden: boolean) => {
    await supabase.from("products").update({ hidden: !hidden }).eq("id", id);
    refresh();
    toast(hidden ? "Now showing in your store" : "Hidden from your store");
  };
  const remove = async (id: string) => {
    if (!confirm("Delete this design? This can't be undone.")) return;
    await supabase.from("products").delete().eq("id", id);
    refresh();
    toast("Design deleted");
  };

  return (
    <div className="page-enter">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-3xl sm:text-4xl">Designs</h1>
        <Button onClick={() => navigate({ to: "/dashboard/designs", search: { add: true } })}><Plus />Add a design</Button>
      </div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <div className="glass flex h-11 flex-1 items-center gap-2 rounded-full px-4">
          <Search className="h-4 w-4 text-muted-foreground" />
          <input aria-label="Search designs" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search designs" className="flex-1 bg-transparent text-sm outline-none" />
        </div>
        <div className="glass flex rounded-full p-1">
          {FILTERS.map((f) => (
            <button key={f} onClick={() => setFilter(f)} className={`h-9 flex-1 rounded-full px-4 text-sm transition ${filter === f ? "bg-primary text-primary-foreground" : "text-muted-foreground"}`}>{f}</button>
          ))}
        </div>
      </div>

      {products.length === 0 ? (
        <div className="mt-8">
          <EmptyState icon={<Shirt className="h-6 w-6" />} title="Your rail is empty" text="Add your first design — a phone photo is enough. You can make AI model photos after."
            action={<Button onClick={() => navigate({ to: "/dashboard/designs", search: { add: true } })}><Plus />Add a design</Button>} />
        </div>
      ) : list.length === 0 ? (
        <p className="mt-10 text-center text-sm text-muted-foreground">No designs match. Try a different search.</p>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3">
          {list.map((p) => {
            const img = firstImage(p);
            return (
              <div key={p.id} className={`glass lift overflow-hidden rounded-3xl ${p.hidden ? "opacity-60" : ""}`}>
                <div className="relative aspect-[4/5] bg-muted">
                  {img ? <img src={img} alt={p.name} loading="lazy" className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center text-muted-foreground"><Shirt /></div>}
                  {p.hidden && <span className="glass-strong absolute left-2 top-2 rounded-full px-2.5 py-1 text-xs">Hidden</span>}
                </div>
                <div className="p-3">
                  <p className="truncate text-sm font-medium">{p.name}</p>
                  <p className="text-sm text-muted-foreground">{money(Number(p.price), p.currency)}</p>
                  <div className="mt-2 flex gap-1">
                    <button aria-label="Edit" onClick={() => startEdit(p)} className="grid h-11 w-11 place-items-center rounded-full hover:bg-accent"><Pencil className="h-4 w-4" /></button>
                    <button aria-label={p.hidden ? "Show" : "Hide"} onClick={() => toggleHide(p.id, p.hidden)} className="grid h-11 w-11 place-items-center rounded-full hover:bg-accent">{p.hidden ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}</button>
                    <button aria-label="Delete" onClick={() => remove(p.id)} className="grid h-11 w-11 place-items-center rounded-full hover:bg-accent"><Trash2 className="h-4 w-4" /></button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Sheet open={open} onOpenChange={(o) => !o && close()}>
        <SheetContent className="glass-strong w-full overflow-y-auto sm:max-w-md">
          <SheetHeader><SheetTitle className="text-2xl">{editing ? "Edit design" : "Add a design"}</SheetTitle></SheetHeader>
          <div className="px-4 pb-6">
            <DesignForm value={form} onChange={setForm} />
            <Button className="mt-6 w-full" size="lg" disabled={saving} onClick={save}>{saving ? <><Loader2 className="animate-spin" />Saving…</> : "Save design"}</Button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

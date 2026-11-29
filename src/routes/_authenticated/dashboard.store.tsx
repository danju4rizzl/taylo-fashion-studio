import { createFileRoute, Link } from "@tanstack/react-router";
import { StoreSkeleton } from "@/components/PageSkeletons";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useMemo, useState, type ReactNode } from "react";
import { Check, Circle, ExternalLink, Eye, Images, Loader2, Lock, Moon, Plus, Shirt, Star, Sun } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Help } from "@/components/Help";
import { UpgradeDialog } from "@/components/UpgradeDialog";
import { DesignPhotos } from "@/components/DesignPhotos";
import { AiBadge } from "@/components/AiBadge";
import { coverPhoto } from "@/lib/product-photos";
import { StorePreview } from "@/components/storefront/StorePreview";
import { myStoreQuery, productsQuery, subscriptionQuery } from "@/lib/data";
import { money } from "@/lib/format";
import { storeTitle } from "@/lib/seo";
import { announceStore } from "@/lib/indexnow.functions";
import { ABOUT_MAX, ANNOUNCEMENT_MAX, LAYOUTS, cleanText, isProLayout, isProPlan, layoutInfo, type LayoutId } from "@/lib/store-layouts";

export const Route = createFileRoute("/_authenticated/dashboard/store")({ head: () => ({ meta: [{ title: "Your store — Taylo" }, { name: "description", content: "Choose a layout, pick what's for sale and preview your Taylo store." }, { property: "og:title", content: "Your store — Taylo" }, { property: "og:description", content: "Choose a layout, pick what's for sale and preview your Taylo store." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }), pendingComponent: StoreSkeleton, component: StorePage });

type Store = Tables<"stores">;
type Draft = { name: string; tagline: string; announcement: string; about: string; layout: LayoutId; theme: string; featured: string | null };

const fromStore = (s: Store): Draft => ({
  name: s.name, tagline: s.tagline ?? "", announcement: s.announcement ?? "", about: s.about ?? "",
  layout: layoutInfo(s.layout).id, theme: s.theme === "dark" ? "dark" : "light", featured: s.featured_product_id,
});

function StorePage() {
  const qc = useQueryClient();
  const { data: storeRow } = useSuspenseQuery(myStoreQuery);
  const store = storeRow!;
  const { data: sub } = useSuspenseQuery(subscriptionQuery);
  const { data: products } = useSuspenseQuery(productsQuery(store.id));
  const pro = isProPlan(sub?.plan);

  const saved = useMemo(() => fromStore(store), [store]);
  const [draft, setDraft] = useState<Draft>(saved);
  const [baseline, setBaseline] = useState(saved);
  // A refetched store (after saving, or edited elsewhere) becomes the new starting point.
  if (baseline !== saved) { setBaseline(saved); setDraft(saved); }
  const [hiddenEdits, setHiddenEdits] = useState<Record<string, boolean>>({});
  const [upgradeFor, setUpgradeFor] = useState<LayoutId | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [photosFor, setPhotosFor] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }));
  const isHidden = (p: (typeof products)[number]) => hiddenEdits[p.id] ?? p.hidden;
  const visibilityChanges = products.filter((p) => isHidden(p) !== p.hidden);
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved) || visibilityChanges.length > 0;
  const onSale = products.filter((p) => !isHidden(p));
  const lockedLayout = isProLayout(draft.layout) && !pro;
  const pausedLayout = isProLayout(store.layout) && !pro;

  // The storefront lists designs oldest first; the dashboard lists newest first.
  const previewProducts = [...onSale].sort((a, b) => a.created_at.localeCompare(b.created_at));
  const previewStore = {
    name: draft.name.trim() || store.name, slug: store.slug, tagline: cleanText(draft.tagline, 200), logo_url: store.logo_url,
    announcement: cleanText(draft.announcement, ANNOUNCEMENT_MAX), about: cleanText(draft.about, ABOUT_MAX),
    featured_product_id: draft.featured,
  };

  const pickLayout = (id: LayoutId) => {
    if (isProLayout(id) && !pro) { setUpgradeFor(id); return; }
    set("layout", id);
  };
  const toggleSale = (id: string, show: boolean) => {
    const original = products.find((p) => p.id === id)!.hidden;
    setHiddenEdits((h) => {
      const next = { ...h };
      if (!show === original) delete next[id]; else next[id] = !show;
      return next;
    });
    if (!show && draft.featured === id) set("featured", null);
  };
  const toggleFeatured = (id: string) => {
    set("featured", draft.featured === id ? null : id);
    if (isHidden(products.find((p) => p.id === id)!)) toggleSale(id, true);
  };
  const discard = () => { setDraft(saved); setHiddenEdits({}); };

  const save = async () => {
    if (!draft.name.trim()) { toast.error("Add your brand name first"); return; }
    // A free user trying a Pro layout keeps their current one; everything else still saves.
    const blockedLayout = lockedLayout && draft.layout !== saved.layout ? layoutInfo(draft.layout) : null;
    setSaving(true);
    const { error } = await supabase.from("stores").update({
      name: draft.name.trim(), tagline: cleanText(draft.tagline, 200), layout: blockedLayout ? saved.layout : draft.layout, theme: draft.theme,
      announcement: cleanText(draft.announcement, ANNOUNCEMENT_MAX), about: cleanText(draft.about, ABOUT_MAX),
      featured_product_id: draft.featured,
    }).eq("id", store.id);
    if (error) { setSaving(false); toast.error(error.message); return; }
    const hide = visibilityChanges.filter((p) => !p.hidden).map((p) => p.id);
    const show = visibilityChanges.filter((p) => p.hidden).map((p) => p.id);
    for (const [ids, hidden] of [[hide, true], [show, false]] as const) {
      if (!ids.length) continue;
      const { error: e } = await supabase.from("products").update({ hidden }).in("id", ids);
      if (e) { setSaving(false); toast.error(e.message); return; }
    }
    setHiddenEdits({});
    await Promise.all([qc.invalidateQueries({ queryKey: ["my-store"] }), qc.invalidateQueries({ queryKey: ["products", store.id] })]);
    if (store.published) announceStore().catch((err) => console.error(err));
    setSaving(false);
    if (blockedLayout) {
      toast.success(`Saved. Your store keeps the ${layoutInfo(saved.layout).name} layout until you upgrade.`);
      setUpgradeFor(blockedLayout.id);
    } else toast.success("Your store is updated");
  };

  const setOpen = async (published: boolean) => {
    const { error } = await supabase.from("stores").update({ published }).eq("id", store.id);
    if (error) { toast.error(error.message); return; }
    await qc.invalidateQueries({ queryKey: ["my-store"] });
    toast.success(published ? "Your store is open" : "Your store is closed for now");
  };

  const seoChecks = [
    { ok: store.published, label: "Your store is open to the public", fix: "Turn on \"Store is open\" at the top." },
    { ok: (store.tagline ?? "").trim().length >= 20, label: "Your tagline describes your brand (20+ characters)", fix: "Add a short line about what you make and where." },
    { ok: !!store.logo_url, label: "You have a logo", fix: "A logo is used when a design has no photo." },
    { ok: onSale.length > 0, label: "At least one design is for sale", fix: "Turn on a design under \"What's for sale\"." },
    { ok: onSale.length > 0 && onSale.every((p) => (p.description ?? "").trim().length >= 30), label: "Every design for sale has a description (30+ characters)", fix: "Describe fabric, fit and colours. People search for these words." },
    { ok: onSale.length > 0 && onSale.every((p) => (p.product_images?.length ?? 0) > 0), label: "Every design for sale has a photo", fix: "Designs with photos show up in image results and when shared." },
  ];

  const preview = <StorePreview store={previewStore} products={previewProducts} layout={draft.layout} theme={draft.theme} proPreview={lockedLayout} />;
  const upgradeInfo = upgradeFor ? layoutInfo(upgradeFor) : null;

  return (
    <>
    <div className="page-enter">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl sm:text-4xl">Your store</h1>
          <p className="mt-1 text-sm text-muted-foreground">Choose how it looks and what's for sale. The preview updates as you go.</p>
        </div>
        <Button asChild variant="glass"><a href={`/s/${store.slug}`} target="_blank" rel="noreferrer">Open store <ExternalLink /></a></Button>
      </div>

      <div className="glass mt-6 flex items-center justify-between gap-4 rounded-3xl p-5">
        <div>
          <div className="flex items-center gap-1"><p className="font-medium">Store is open</p><Help text="Turn off to hide your store while you prepare a new collection." /></div>
          <p className="text-sm text-muted-foreground">{store.published ? `Shoppers can visit taylo.shop/${store.slug}` : "Only you can see it right now"}</p>
        </div>
        <Switch checked={store.published} onCheckedChange={setOpen} aria-label="Store is open" />
      </div>

      {pausedLayout && (
        <div className="glass mt-4 flex flex-wrap items-center justify-between gap-3 rounded-3xl p-5 text-sm">
          <p><span className="font-medium">{layoutInfo(store.layout).name} is a Pro layout.</span> Shoppers see Gallery until you upgrade again.</p>
          <Button asChild size="sm"><Link to="/" hash="pricing">Upgrade to Pro</Link></Button>
        </div>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
        <div className="min-w-0 space-y-6">
          <section className="glass rounded-3xl p-6" aria-labelledby="layout-h">
            <div className="flex items-center justify-between gap-2">
              <h2 id="layout-h" className="text-lg">1. Layout</h2>
              {!pro && <span className="text-xs text-muted-foreground"><Lock className="mr-1 inline h-3 w-3" />3 more with Pro</span>}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3" role="radiogroup" aria-label="Store layout">
              {LAYOUTS.map((l) => {
                const active = draft.layout === l.id;
                const locked = l.pro && !pro;
                return (
                  <button key={l.id} type="button" role="radio" aria-checked={active} onClick={() => pickLayout(l.id)}
                    className={`relative rounded-2xl border p-3 text-left transition active:scale-[0.98] ${active ? "border-primary ring-2 ring-primary" : "border-border hover:bg-accent"}`}>
                    {l.pro && <span className={`absolute right-2 top-2 flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${locked ? "bg-muted text-muted-foreground" : "bg-primary text-primary-foreground"}`}>{locked && <Lock className="h-2.5 w-2.5" />}Pro</span>}
                    <LayoutSketch id={l.id} />
                    <p className="mt-2 text-sm font-medium">{l.name}</p>
                    <p className="text-xs text-muted-foreground">{l.blurb}</p>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="glass space-y-5 rounded-3xl p-6" aria-labelledby="brand-h">
            <h2 id="brand-h" className="text-lg">2. Your brand</h2>
            <div className="space-y-1.5"><Label htmlFor="sn">Brand name</Label><Input id="sn" className="h-11 rounded-xl" value={draft.name} onChange={(e) => set("name", e.target.value)} /></div>
            <div className="space-y-1.5"><Label htmlFor="tg">Tagline</Label><Input id="tg" className="h-11 rounded-xl" maxLength={200} value={draft.tagline} onChange={(e) => set("tagline", e.target.value)} placeholder="Hand-dyed adire, made in Abeokuta" /></div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between"><div className="flex items-center gap-1"><Label htmlFor="an">Announcement bar</Label><Help text="A short line across the top of every page. Leave empty to hide it." /></div><span className="text-xs text-muted-foreground">{draft.announcement.length}/{ANNOUNCEMENT_MAX}</span></div>
              <Input id="an" className="h-11 rounded-xl" maxLength={ANNOUNCEMENT_MAX} value={draft.announcement} onChange={(e) => set("announcement", e.target.value)} placeholder="Free delivery in Lagos this week" />
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center justify-between"><div className="flex items-center gap-1"><Label htmlFor="ab">Our story</Label><Help text="Shown at the bottom of your store. Who you are, how you make things. Leave empty to hide it." /></div><span className="text-xs text-muted-foreground">{draft.about.length}/{ABOUT_MAX}</span></div>
              <Textarea id="ab" className="min-h-28 rounded-xl" maxLength={ABOUT_MAX} value={draft.about} onChange={(e) => set("about", e.target.value)} placeholder="We started in my mother's workshop in 2019. Every piece is cut and sewn by hand." />
            </div>
            <div className="space-y-1.5">
              <Label>Colour mode</Label>
              <div className="flex gap-2" role="radiogroup" aria-label="Colour mode">
                {(["light", "dark"] as const).map((t) => (
                  <button key={t} type="button" role="radio" aria-checked={draft.theme === t} onClick={() => set("theme", t)}
                    className={`flex h-11 flex-1 items-center justify-center gap-2 rounded-full border text-sm capitalize ${draft.theme === t ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>
                    {t === "light" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}{t}
                  </button>
                ))}
              </div>
            </div>
          </section>

          <section className="glass rounded-3xl p-6" aria-labelledby="sale-h">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 id="sale-h" className="text-lg">3. What's for sale</h2>
                <p className="text-sm text-muted-foreground">{onSale.length} of {products.length} designs in your store. Star one to put it first, or tap a photo to change its cover.</p>
              </div>
              <Button asChild variant="outline" size="sm"><Link to="/dashboard/designs" search={{ add: true }}><Plus />Add a design</Link></Button>
            </div>
            {products.length === 0 ? (
              <div className="mt-5 rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                <Shirt className="mx-auto mb-2 h-6 w-6" />No designs yet. Add one and it will appear here.
              </div>
            ) : (
              <ul className="mt-4 divide-y divide-border">
                {products.map((p) => {
                  const cover = coverPhoto(p.product_images);
                  const img = cover?.url;
                  const showing = !isHidden(p);
                  const featured = draft.featured === p.id;
                  return (
                    <li key={p.id} className="flex items-center gap-3 py-3">
                      <button type="button" onClick={() => setPhotosFor(p.id)} aria-label={`Change photos for ${p.name}`} title="Change photos"
                        className={`group relative h-14 w-11 shrink-0 overflow-hidden rounded-lg bg-muted ${showing ? "" : "opacity-50"}`}>
                        {img ? <img src={img} alt="" className="h-full w-full object-cover" /> : <span className="grid h-full place-items-center text-muted-foreground"><Shirt className="h-4 w-4" /></span>}
                        {cover?.is_ai && <AiBadge compact />}
                        <span className="absolute inset-0 grid place-items-center bg-inverse/50 text-inverse-foreground opacity-0 transition group-hover:opacity-100"><Images className="h-4 w-4" /></span>
                      </button>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{p.name}</p>
                        <p className="text-xs text-muted-foreground">{money(Number(p.price), p.currency)}{featured ? " · Shown first" : ""}{!img ? " · No photo yet" : ""}</p>
                        <button type="button" onClick={() => setPhotosFor(p.id)} className="text-xs font-medium underline-offset-4 hover:underline">Photos ({p.product_images?.length ?? 0})</button>
                      </div>
                      <button type="button" onClick={() => toggleFeatured(p.id)} aria-pressed={featured} aria-label={featured ? `Stop showing ${p.name} first` : `Show ${p.name} first`} title={featured ? "Shown first" : "Show first"}
                        className="grid h-11 w-11 place-items-center rounded-full hover:bg-accent">
                        <Star className={`h-4 w-4 ${featured ? "fill-current" : "text-muted-foreground"}`} />
                      </button>
                      <label className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span className="hidden w-14 text-right sm:inline">{showing ? "For sale" : "Hidden"}</span>
                        <Switch checked={showing} onCheckedChange={(v) => toggleSale(p.id, v)} aria-label={`Sell ${p.name} in your store`} />
                      </label>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="glass space-y-3 rounded-3xl p-6">
            <div className="flex items-center gap-1"><h2 className="text-lg">Get found on Google</h2><Help text="Google and AI assistants read your brand name, tagline and design descriptions. The more you add, the easier you are to find." /></div>
            <p className="text-sm text-muted-foreground">Your store appears in search as <span className="font-medium text-foreground">{storeTitle({ name: draft.name || store.name })}</span>. Most stores take a few days to a few weeks to show up after they open.</p>
            <ul className="space-y-2 text-sm">
              {seoChecks.map((c) => (
                <li key={c.label} className="flex gap-2">
                  <span aria-hidden className="mt-0.5">{c.ok ? <Check className="h-4 w-4" /> : <Circle className="h-4 w-4 text-muted-foreground" />}</span>
                  <span><span className={c.ok ? "" : "font-medium"}>{c.label}</span>{!c.ok && <span className="block text-muted-foreground">{c.fix}</span>}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="hidden lg:block">
          <div className="glass sticky top-6 rounded-3xl p-4">{preview}</div>
        </aside>
      </div>

    </div>

      {/* Outside page-enter: its animation transform would pin fixed elements to the page, not the screen. */}
      {/* Phones: the preview opens on demand; save stays in reach above the tab bar. */}
      <div className="fixed inset-x-3 bottom-24 z-30 flex justify-end gap-2 lg:inset-x-auto lg:bottom-6 lg:right-10">
        <Button variant="glass" className="shadow-lg lg:hidden" onClick={() => setPreviewOpen(true)}><Eye />Preview</Button>
        {dirty && (
          <div className="glass-strong flex items-center gap-1 rounded-full p-1 shadow-lg">
            <Button variant="ghost" size="sm" className="rounded-full" onClick={discard} disabled={saving}>Discard</Button>
            <Button size="sm" className="rounded-full" onClick={save} disabled={saving}>{saving ? <><Loader2 className="animate-spin" />Saving…</> : "Save changes"}</Button>
          </div>
        )}
      </div>

      <Sheet open={previewOpen} onOpenChange={setPreviewOpen}>
        <SheetContent side="bottom" className="glass-strong h-[92vh] rounded-t-3xl">
          <SheetHeader><SheetTitle>Your store</SheetTitle></SheetHeader>
          <div className="px-4 pb-6"><StorePreview store={previewStore} products={previewProducts} layout={draft.layout} theme={draft.theme} proPreview={lockedLayout} height={560} /></div>
        </SheetContent>
      </Sheet>

      <DesignPhotos design={products.find((p) => p.id === photosFor) ?? null} storeId={store.id} onOpenChange={(o) => !o && setPhotosFor(null)} />

      <UpgradeDialog
        open={!!upgradeInfo}
        onOpenChange={(o) => !o && setUpgradeFor(null)}
        title={upgradeInfo ? `${upgradeInfo.name} is a Pro layout` : ""}
        text={upgradeInfo ? `${upgradeInfo.blurb} Upgrade to Pro to use it on your store. You can try it in the preview first; it won't change your live store.` : ""}
        {...(upgradeInfo && draft.layout !== upgradeInfo.id ? { onPreview: () => set("layout", upgradeInfo.id) } : {})}
      />
    </>
  );
}

/** Small drawings of each layout, so the choice is visual. */
function LayoutSketch({ id }: { id: LayoutId }) {
  const box = "fill-current opacity-15";
  const ink = "fill-current opacity-60";
  const shapes: Record<LayoutId, ReactNode> = {
    grid: <>{[0, 1, 2].flatMap((r) => [0, 1].map((c) => <rect key={`${r}${c}`} x={6 + c * 30} y={12 + r * 22} width="26" height="18" rx="3" className={box} />))}</>,
    editorial: <><rect x="6" y="12" width="56" height="30" rx="3" className={box} /><rect x="6" y="46" width="26" height="22" rx="3" className={box} /><rect x="36" y="46" width="26" height="22" rx="3" className={box} /></>,
    minimal: <><rect x="18" y="10" width="32" height="34" rx="3" className={box} /><rect x="18" y="48" width="20" height="3" rx="1.5" className={ink} /><rect x="18" y="56" width="32" height="20" rx="3" className={box} /></>,
    boutique: <><rect x="0" y="0" width="68" height="42" className={ink} /><rect x="6" y="30" width="30" height="5" rx="2" className="fill-background" /><rect x="6" y="48" width="12" height="16" rx="2" className={box} /><rect x="22" y="48" width="12" height="16" rx="2" className={box} /><rect x="38" y="48" width="12" height="16" rx="2" className={box} /><rect x="54" y="48" width="10" height="16" rx="2" className={box} /></>,
    lookbook: <><rect x="6" y="8" width="28" height="30" rx="3" className={box} /><rect x="38" y="16" width="22" height="4" rx="2" className={ink} /><rect x="38" y="24" width="16" height="3" rx="1.5" className={box} /><rect x="34" y="44" width="28" height="30" rx="3" className={box} /><rect x="8" y="52" width="22" height="4" rx="2" className={ink} /><rect x="8" y="60" width="16" height="3" rx="1.5" className={box} /></>,
    magazine: <><rect x="6" y="10" width="26" height="9" rx="2" className={ink} /><rect x="6" y="22" width="20" height="9" rx="2" className={ink} /><rect x="36" y="8" width="26" height="30" rx="3" className={box} /><rect x="6" y="44" width="28" height="30" rx="3" className={box} /><rect x="38" y="44" width="24" height="13" rx="3" className={box} /><rect x="38" y="61" width="24" height="13" rx="3" className={box} /></>,
  };
  return (
    <svg viewBox="0 0 68 80" aria-hidden className="h-auto w-full overflow-hidden rounded-xl border border-border bg-background text-foreground">
      {shapes[id]}
    </svg>
  );
}

import { createFileRoute, Link } from "@tanstack/react-router";
import { StudioSkeleton } from "@/components/PageSkeletons";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { Check, Download, Eye, Globe, ImagePlus, Loader2, Lock, Shirt, Sparkles, Square } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { GarmentAssistant } from "@/components/GarmentAssistant";
import { Switch } from "@/components/ui/switch";
import { LivePreview } from "@/components/studio/LivePreview";
import { OptionBuilder } from "@/components/studio/OptionBuilder";
import { ConfirmShoot, StudioGuide } from "@/components/studio/StudioDialogs";
import { SimpleOptions } from "@/components/studio/SimpleOptions";
import { firstImage, myStoreQuery, productsQuery, subscriptionQuery } from "@/lib/data";
import { streamImage } from "@/lib/stream-image";
import { composeOfflinePhoto } from "@/lib/offline-photo";
import { allOptions, canUsePrivatePhotos, defaultStudioSettings, settingsPrompt, simpleSettings, type SettingKey, type StudioSettings } from "@/lib/studio-settings";
import { myPhotosQuery } from "@/lib/studio-gallery";
import { saveStudioPhoto } from "@/lib/studio-gallery.functions";

export const Route = createFileRoute("/_authenticated/dashboard/studio")({
  loader: async ({ context }) => {
    const store = await context.queryClient.ensureQueryData(myStoreQuery);
    if (!store) return;
    await Promise.all([context.queryClient.ensureQueryData(productsQuery(store.id)), context.queryClient.ensureQueryData(subscriptionQuery), context.queryClient.ensureQueryData(myPhotosQuery)]);
  },
  head: () => ({
    meta: [
      { title: "Photo Studio — Taylo" }, { name: "description", content: "Create fashion photoshoots with your choice of model, pose and setting. Keep every look in your photo library." },
      { property: "og:title", content: "Photo Studio — Taylo" }, { property: "og:description", content: "Bring your designs to life with personalised fashion photoshoots." },
      { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
    ]
  }), pendingComponent: StudioSkeleton, component: Studio,
});
function Studio() {
  const { data: store } = useSuspenseQuery(myStoreQuery);
  if (!store) return <Button asChild><Link to="/onboarding">Set up your store</Link></Button>;
  return <StudioWorkspace storeId={store.id} />;
}
type PendingPhoto = { id: string; productId: string; image: string; settings: StudioSettings; custom: string; visibility: string };
function StudioWorkspace({ storeId }: { storeId: string }) {
  const qc = useQueryClient();
  const persistPhoto = useServerFn(saveStudioPhoto);
  const { data: products } = useSuspenseQuery(productsQuery(storeId));
  const { data: sub } = useSuspenseQuery(subscriptionQuery);
  const { data: photos } = useSuspenseQuery(myPhotosQuery);
  const designs = products.filter(p => firstImage(p));
  const [selected, setSelected] = useState<string | null>(null);
  const [settings, setSettings] = useState<StudioSettings>({ ...defaultStudioSettings });
  const [confirming, setConfirming] = useState(false);
  const [view, setView] = useState<"simple" | "pro">("simple");
  // Read after mount: storage doesn't exist during server rendering.
  useEffect(() => { try { if (localStorage.getItem("taylo.studio.view") === "pro") setView("pro"); } catch { /* starts simple */ } }, []);
  const chooseView = (next: "simple" | "pro") => { setView(next); setShowLive(true); try { localStorage.setItem("taylo.studio.view", next); } catch { /* not remembered */ } };
  const [showLive, setShowLive] = useState(true);
  const [note, setNote] = useState("");
  const [visibility, setVisibility] = useState("public");
  const [phase, setPhase] = useState<"idle" | "working" | "saving" | "done">("idle");
  const [preview, setPreview] = useState<string | null>(null);
  const [original, setOriginal] = useState<string | undefined>();
  const [final, setFinal] = useState(false);
  const [pending, setPending] = useState<PendingPhoto | null>(null);
  const [tab, setTab] = useState("create");
  const [busyId, setBusyId] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const working = phase === "working" || phase === "saving";
  const pro = canUsePrivatePhotos(sub?.plan);
  const credits = sub?.ai_credits ?? 0;
  const product = designs.find(p => p.id === selected);
  const sourceUrl = product ? firstImage(product) : undefined;
  const [onDevicePhoto, setOnDevicePhoto] = useState(false);
  const previewRef = useRef<HTMLElement>(null);
  const sources = useRef(new Map<string, Blob>());
  const loadSource = async (url: string) => {
    const cached = sources.current.get(url);
    if (cached) return cached;
    const res = await fetch(url);
    if (!res.ok) throw new Error("We couldn't load that design photo.");
    const blob = await res.blob();
    sources.current.set(url, blob);
    return blob;
  };
  // Fetch the chosen design right away, so it is still to hand if the connection drops.
  useEffect(() => { if (sourceUrl) void loadSource(sourceUrl).catch(() => { }); }, [sourceUrl]);
  const makeOnDevice = async (url: string, background: string, reason: string) => {
    try {
      setPreview(await composeOfflinePhoto(await loadSource(url), background));
      setFinal(true); setOnDevicePhoto(true); setPhase("done");
      toast.info("Made a studio preview on your device instead", { description: reason });
    } catch {
      setPhase("idle"); setPreview(null);
      toast.error(reason);
    }
  };
  const saveToLibrary = async (photo: PendingPhoto) => {
    setPhase("saving");
    try {
      await persistPhoto({ data: photo });
      setPending(null);
      setPhase("done");
      await qc.invalidateQueries({ queryKey: ["studio-history"] });
      await qc.invalidateQueries({ queryKey: ["public-photos"] });
      toast.success("Saved to your photos");
    } catch (error) {
      setPending(photo); setPhase("done");
      toast.error(error instanceof Error ? error.message : "Your photo couldn't be saved. Please retry saving.");
    }
  };
  const shown = view === "pro" ? settings : simpleSettings(settings);
  const generate = async () => {
    if (!product || working) return;
    setOnDevicePhoto(false); setShowLive(false);
    previewRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    if (!navigator.onLine) {
      setPhase("working"); setPreview(null); setOriginal(firstImage(product));
      await makeOnDevice(firstImage(product)!, shown.background, "You're offline. No AI photo credit was used.");
      return;
    }
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) { toast.error("Please log in again"); return; }
    const snapshot = { ...shown };
    const direction = view === "pro" ? note.trim() : "";
    const privacy = pro ? visibility : "public";
    const ctrl = new AbortController(); abortRef.current = ctrl;
    setPhase("working"); setPreview(null); setFinal(false); setOriginal(firstImage(product));
    let completed: string | null = null;
    try {
      await streamImage("/api/studio/generate", { productId: product.id, sourceUrl: firstImage(product), prompt: settingsPrompt(snapshot, direction) }, (url, isFinal) => { setPreview(url); setFinal(isFinal); if (isFinal) completed = url; }, ctrl.signal, { Authorization: `Bearer ${token}` });
      if (completed) await saveToLibrary({ id: crypto.randomUUID(), productId: product.id, image: completed, settings: snapshot, custom: direction, visibility: privacy });
      else setPhase("idle");
    } catch (error) {
      if (ctrl.signal.aborted) {
        setPhase("idle"); setPreview(null);
        toast.error("Photoshoot stopped");
      } else {
        // fetch() throws a TypeError when the server can't be reached.
        const reason = error instanceof TypeError ? "We couldn't reach the photo studio." : error instanceof Error ? error.message : "The photoshoot failed.";
        await makeOnDevice(firstImage(product)!, snapshot.background, reason);
      }
    } finally {
      abortRef.current = null;
      await qc.invalidateQueries({ queryKey: ["subscription"] });
    }
  };
  const changePrivacy = async (photo: typeof photos[number]) => {
    if (busyId) return;
    setBusyId(photo.id);
    try {
      const next = photo.visibility === "private" ? "public" : "private";
      const { error } = await supabase.from("ai_generations").update({ visibility: next }).eq("id", photo.id);
      if (error) throw error;
      await qc.invalidateQueries({ queryKey: ["studio-history"] });
      await qc.invalidateQueries({ queryKey: ["public-photos"] });
      toast.success(next === "private" ? "Photo is now private" : "Photo is now public");
    } catch (error) { toast.error(error instanceof Error ? error.message : (error as { message?: string }).message ?? "Could not change privacy"); }
    finally { setBusyId(null); }
  };
  const attach = async (photo: typeof photos[number]) => {
    if (!photo.product_id || !photo.url || photo.visibility === "private") return;
    setBusyId(photo.id);
    try {
      const url = photo.storage_path ? `${window.location.origin}/api/public/studio/image/${photo.id}` : photo.url;
      const { data: existing, error: readError } = await supabase.from("product_images").select("id").eq("product_id", photo.product_id).eq("url", url);
      if (readError) throw readError;
      if (!existing?.length) {
        const { error } = await supabase.from("product_images").insert({ product_id: photo.product_id, url, is_ai: true, position: 10 });
        if (error) throw error;
      }
      await qc.invalidateQueries({ queryKey: ["products", storeId] });
      toast.success("Added to your design's gallery");
    } catch (error) { toast.error((error as { message?: string }).message ?? "Could not add photo"); }
    finally { setBusyId(null); }
  };
  const download = async (url: string, name: string) => {
    try { const res = await fetch(url); if (!res.ok) throw new Error("Could not download photo"); const blob = await res.blob(); const local = URL.createObjectURL(blob); const link = document.createElement("a"); link.href = local; link.download = `${name}.${blob.type.split("/")[1]?.replace("jpeg", "jpg") || "png"}`; link.click(); URL.revokeObjectURL(local); }
    catch { toast.error("Could not download photo"); }
  };
  return <div className="page-enter">
    <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="mb-2 text-xs uppercase tracking-widest text-muted-foreground">Your creative workspace</p><h1 className="text-3xl sm:text-4xl">Photo Studio</h1></div><div className="flex flex-wrap items-center gap-2"><StudioGuide /><Button asChild variant="outline"><Link to="/gallery"><Globe />Public gallery</Link></Button></div></div>
    <div className="my-7 flex gap-2 border-b pb-4" role="tablist" aria-label="Studio views">{([{ value: "create", label: "Create a photoshoot" }, { value: "photos", label: `My photos · ${photos.length}` }]).map(({ value, label }) => <Button key={value} role="tab" aria-selected={tab === value} variant={tab === value ? "default" : "ghost"} onClick={() => setTab(value)}>{label}</Button>)}</div>
    {tab === "create" ? <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(280px,0.8fr)]">
      <div className="min-w-0">
        <div className="mb-4 flex items-center justify-between"><h2 className="text-lg">01 / Your design</h2><Button asChild variant="ghost"><Link to="/dashboard/designs" search={{ add: true }}><ImagePlus />Add a design</Link></Button></div>
        {designs.length ? <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">{designs.map(p => <Button key={p.id} variant="ghost" disabled={working || Boolean(pending)} onClick={() => { setSelected(p.id); setShowLive(true); }} aria-label={`Select ${p.name}`} aria-pressed={selected === p.id} className={`relative block h-auto overflow-hidden whitespace-normal rounded-2xl border-2 p-0 ${selected === p.id ? "border-foreground" : "border-transparent"}`}><img src={firstImage(p)} alt={p.name} className="aspect-[4/5] w-full object-cover" /><span className="glass-dark absolute inset-x-1 bottom-1 truncate rounded-full px-2 py-1 text-xs">{p.name}</span>{selected === p.id && <span className="glass-dark absolute right-2 top-2 rounded-full p-1"><Check /></span>}</Button>)}</div> : <div className="border-y py-10 text-center"><Shirt className="mx-auto mb-3 h-7 w-7" /><p>Add a design with a photo to get started.</p></div>}
        {!product && designs.length > 0 && <p className="mt-3 text-sm text-muted-foreground">Tap a design to choose it for your photoshoot.</p>}
        {product && <div className="mt-4"><GarmentAssistant key={product.id} source={firstImage(product)!} /></div>}
        <div className="mb-4 mt-8 flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg">02 / Build your scene</h2><div className="glass flex gap-1 rounded-full p-1" role="group" aria-label="Studio view">{(["simple", "pro"] as const).map(mode => <Button key={mode} type="button" size="sm" variant={view === mode ? "default" : "ghost"} aria-pressed={view === mode} disabled={working || Boolean(pending)} onClick={() => chooseView(mode)} className="rounded-full px-5">{mode === "simple" ? "Simple" : "Pro"}</Button>)}</div></div>
        <p className="mb-4 text-sm text-muted-foreground">{view === "simple" ? "Quick: three choices and you're done." : "Full control over model, scene, shot and styling. Free to use on every plan."}</p>
        {view === "simple" ? <SimpleOptions settings={settings} onChange={next => { setSettings(next); setShowLive(true); }} disabled={working || Boolean(pending)} /> : <OptionBuilder settings={settings} onChange={next => { setSettings(next); setShowLive(true); }} note={note} onNote={setNote} disabled={working || Boolean(pending)} />}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-y py-5 px-3"><div className="flex items-center gap-3">{visibility === "private" && pro ? <Lock className="h-5 w-5" /> : <Globe className="h-5 w-5" />}<div><p className="text-sm font-medium">{visibility === "private" && pro ? "Private photoshoot" : "Public photoshoot"}</p><p className="mt-1 text-xs text-muted-foreground">{pro ? "Only you can see private photos." : "Private photos are available on Pro."}</p></div></div><label className="flex items-center gap-2 text-sm"><Switch aria-label="Private photoshoot" disabled={!pro || working || Boolean(pending)} checked={visibility === "private" && pro} onCheckedChange={v => setVisibility(v ? "private" : "public")} />Private</label></div>
        <div className="glass-strong sticky bottom-24 z-10 mt-6 flex w-fit max-w-full flex-wrap gap-2 rounded-full p-1.5 lg:bottom-3"><Button size="lg" className="max-w-full" disabled={working || !product || credits <= 0 || Boolean(pending)} onClick={() => (navigator.onLine ? setConfirming(true) : void generate())}>{working ? <><Loader2 className="animate-spin" />{phase === "saving" ? "Saving your photo…" : "Creating your photo…"}</> : <><Sparkles />Generate photoshoot</>}</Button>{phase === "working" && <Button variant="outline" size="lg" onClick={() => abortRef.current?.abort()}><Square />Stop</Button>}</div>
        {credits <= 0 && <p className="mt-3 text-sm text-muted-foreground">You're out of AI photos.</p>}
      </div>
      <aside ref={previewRef} className="order-first min-w-0 scroll-mb-28 xl:sticky xl:top-6 xl:order-none">{preview && !working && <div className="mb-3 flex gap-2" role="group" aria-label="Preview type"><Button type="button" variant={showLive ? "default" : "outline"} aria-pressed={showLive} onClick={() => setShowLive(true)}><Eye />Live preview</Button><Button type="button" variant={showLive ? "outline" : "default"} aria-pressed={!showLive} onClick={() => setShowLive(false)}><Sparkles />Your photo</Button></div>}{!working && (showLive || !preview) ? <LivePreview src={sourceUrl} name={product?.name} settings={shown} /> : <><div className="relative overflow-hidden rounded-3xl border bg-muted">{preview ? <img src={preview} alt="AI photoshoot result" className={`aspect-[4/5] max-h-[70vh] w-full object-contain transition-[filter] ${final ? "blur-0" : "blur-2xl"}`} /> : <div className="grid aspect-[4/5] max-h-[70vh] w-full place-items-center"><Loader2 className="h-8 w-8 animate-spin" /></div>}{working && <div role="status" className="glass-strong absolute inset-x-3 bottom-3 flex items-center gap-3 rounded-2xl p-4"><Loader2 className="h-5 w-5 shrink-0 animate-spin" /><span className="text-sm">{phase === "saving" ? "Keeping this look in your photos…" : "Creating your photoshoot…"}</span></div>}</div>{onDevicePhoto && preview && <p role="status" className="glass mt-3 rounded-2xl p-3 text-xs">Studio preview made on your device: your own photo on a {shown.background.toLowerCase()} backdrop, with no AI model. A plain photo background is cut out; a busy one stays. It is not saved to your photos, so download it to keep it.</p>}{original && preview && <div className="mt-3 flex items-center gap-3"><img src={original} alt="Original design" className="h-16 w-12 rounded-lg object-cover" /><span className="text-xs text-muted-foreground">Your garment, a new look.</span></div>}{phase === "done" && <div className="mt-4 flex flex-wrap gap-2">{pending ? <Button onClick={() => saveToLibrary(pending)}><Check />Retry saving photo</Button> : !onDevicePhoto && <Button variant="outline" onClick={() => setTab("photos")}><Check />Saved — view my photos</Button>}{preview && <Button variant="outline" size={onDevicePhoto ? "default" : "icon"} aria-label="Download new photo" title="Download photo" onClick={() => download(preview, "photoshoot")}><Download />{onDevicePhoto && "Download"}</Button>}</div>}</>}</aside>
      <ConfirmShoot open={confirming} onOpenChange={setConfirming} onConfirm={() => { setConfirming(false); void generate(); }} image={sourceUrl} name={product?.name} summary={(Object.keys(allOptions) as SettingKey[]).flatMap(key => shown[key] ?? [])} credits={credits} isPrivate={pro && visibility === "private"} />
    </div> : <div>{photos.length ? <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">{photos.map(photo => <figure key={photo.id} className="overflow-hidden rounded-3xl border bg-card">{photo.url ? <img src={photo.url} alt={photo.design_name ?? "Generated photoshoot"} className="aspect-[4/5] w-full object-cover" loading="lazy" /> : <div className="grid aspect-[4/5] place-items-center bg-muted"><Shirt /></div>}<figcaption className="p-3 sm:p-4"><div className="mb-1 flex items-center justify-between gap-2"><h2 className="truncate text-sm">{photo.design_name ?? products.find(p => p.id === photo.product_id)?.name ?? "Photoshoot"}</h2>{photo.visibility === "private" ? <Lock className="h-4 w-4 shrink-0" /> : <Globe className="h-4 w-4 shrink-0" />}</div><p className="mb-3 text-xs text-muted-foreground">{photo.visibility === "private" ? "Private" : "Public"} · {new Date(photo.created_at).toLocaleDateString("en-GB")}</p><div className="flex flex-wrap gap-1"><Button variant="ghost" size="icon" title="Download photo" aria-label="Download photo" disabled={!photo.url} onClick={() => photo.url && download(photo.url, photo.design_name ?? "photoshoot")}><Download /></Button><Button variant="ghost" size="icon" title={photo.visibility === "private" ? "Make public" : "Make private (Pro)"} aria-label={photo.visibility === "private" ? "Make public" : "Make private"} disabled={busyId === photo.id || (photo.visibility !== "private" && (!pro || !photo.storage_path))} onClick={() => changePrivacy(photo)}>{photo.visibility === "private" ? <Globe /> : <Lock />}</Button><Button variant="outline" className="max-w-full px-3 text-xs" disabled={!photo.product_id || photo.visibility === "private" || busyId === photo.id} onClick={() => attach(photo)}><ImagePlus />Add to design</Button></div></figcaption></figure>)}</div> : <div className="border-y py-16 text-center"><Sparkles className="mx-auto mb-4 h-7 w-7" /><h2 className="text-xl">Your looks live here</h2><Button className="mt-5" onClick={() => setTab("create")}>Create your first photoshoot</Button></div>}</div>}
  </div>;
}

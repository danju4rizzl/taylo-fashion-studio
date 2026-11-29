import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useRef, useState } from "react";
import { Check, Download, Globe, ImagePlus, Loader2, Lock, Shirt, Sparkles, Square, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { GarmentAssistant } from "@/components/GarmentAssistant";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { firstImage, myStoreQuery, productsQuery, subscriptionQuery } from "@/lib/data";
import { streamImage } from "@/lib/stream-image";
import { composeOfflinePhoto } from "@/lib/offline-photo";
import { canUsePrivatePhotos, defaultStudioSettings, settingsPrompt, studioOptions, type StudioSettings } from "@/lib/studio-settings";
import { myPhotosQuery } from "@/lib/studio-gallery";
import { saveStudioPhoto } from "@/lib/studio-gallery.functions";

export const Route = createFileRoute("/_authenticated/dashboard/studio")({
  loader: async ({ context }) => {
    const store = await context.queryClient.ensureQueryData(myStoreQuery);
    if (!store) return;
    await Promise.all([context.queryClient.ensureQueryData(productsQuery(store.id)), context.queryClient.ensureQueryData(subscriptionQuery), context.queryClient.ensureQueryData(myPhotosQuery)]);
  },
  head: () => ({ meta: [
    { title: "AI Studio — Taylo" }, { name: "description", content: "Create fashion photoshoots with your choice of model, pose and setting. Keep every look in your photo library." },
    { property: "og:title", content: "AI Studio — Taylo" }, { property: "og:description", content: "Bring your designs to life with personalised fashion photoshoots." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" },
  ] }), component: Studio,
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
  const [custom, setCustom] = useState(false);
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
  useEffect(() => { if (sourceUrl) void loadSource(sourceUrl).catch(() => {}); }, [sourceUrl]);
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
  const generate = async () => {
    if (!product || working) return;
    setOnDevicePhoto(false);
    previewRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    if (!navigator.onLine) {
      setPhase("working"); setPreview(null); setOriginal(firstImage(product));
      await makeOnDevice(firstImage(product)!, settings.background, "You're offline. No AI photo credit was used.");
      return;
    }
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) { toast.error("Please log in again"); return; }
    const snapshot = { ...settings };
    const direction = custom ? note : "";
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
    <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="mb-2 text-xs uppercase tracking-widest text-muted-foreground">Your creative workspace</p><h1 className="text-3xl sm:text-4xl">AI Studio</h1></div><div className="flex flex-wrap items-center gap-2"><span className="glass rounded-full px-4 py-3 text-sm"><Sparkles className="mr-2 inline h-4 w-4" />{credits} photos left</span><Button asChild variant="outline"><Link to="/gallery"><Globe />Public gallery</Link></Button></div></div>
    <div className="my-7 flex gap-2 border-b pb-4" role="tablist" aria-label="Studio views">{([{ value: "create", label: "Create a photoshoot" }, { value: "photos", label: `My photos · ${photos.length}` }]).map(({value, label}) => <Button key={value} role="tab" aria-selected={tab === value} variant={tab === value ? "default" : "ghost"} onClick={() => setTab(value)}>{label}</Button>)}</div>
    {tab === "create" ? <div className="grid items-start gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(280px,0.8fr)]">
      <div className="min-w-0">
        <div className="mb-4 flex items-center justify-between"><h2 className="text-lg">01 / Your design</h2><Button asChild variant="ghost"><Link to="/dashboard/designs" search={{ add: true }}><ImagePlus />Add a design</Link></Button></div>
        {designs.length ? <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">{designs.map(p => <Button key={p.id} variant="ghost" disabled={working || Boolean(pending)} onClick={() => setSelected(p.id)} aria-label={`Select ${p.name}`} aria-pressed={selected === p.id} className={`relative block h-auto overflow-hidden whitespace-normal rounded-2xl border-2 p-0 ${selected === p.id ? "border-foreground" : "border-transparent"}`}><img src={firstImage(p)} alt={p.name} className="aspect-[4/5] w-full object-cover" /><span className="glass-dark absolute inset-x-1 bottom-1 truncate rounded-full px-2 py-1 text-xs">{p.name}</span>{selected === p.id && <span className="glass-dark absolute right-2 top-2 rounded-full p-1"><Check /></span>}</Button>)}</div> : <div className="border-y py-10 text-center"><Shirt className="mx-auto mb-3 h-7 w-7" /><p>Add a design with a photo to get started.</p></div>}
        {product && <div className="mt-4"><GarmentAssistant key={product.id} source={firstImage(product)!} /></div>}
        <h2 className="mb-5 mt-8 text-lg">02 / Set the scene</h2>
        <div className="space-y-6">{(Object.keys(studioOptions) as (keyof StudioSettings)[]).map(key => <fieldset key={key} disabled={working || Boolean(pending)}><legend className="mb-3 text-sm font-medium capitalize">{key === "model" ? "Model" : key === "pose" ? "Pose / stance" : key}</legend><div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{studioOptions[key].map(value => <Button key={value} variant="outline" aria-pressed={settings[key] === value} onClick={() => setSettings(s => ({ ...s, [key]: value }))} className={`h-16 min-w-0 whitespace-normal rounded-2xl px-2 text-xs ${settings[key] === value ? "border-foreground bg-secondary ring-1 ring-ring" : "glass"}`}><span>{value}</span>{settings[key] === value && <Check className="shrink-0" />}</Button>)}</div></fieldset>)}</div>
        <div className="mt-6"><Button variant={custom ? "default" : "outline"} disabled={working || Boolean(pending)} aria-pressed={custom} onClick={() => setCustom(!custom)}><Wand2 />Custom direction{custom && <Check />}</Button>{custom && <Textarea aria-label="Custom prompt" value={note} onChange={e => setNote(e.target.value)} disabled={working || Boolean(pending)} maxLength={1000} placeholder="Add your own direction…" className="mt-3 min-h-28 rounded-2xl" />}</div>
        <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-y py-5"><div className="flex items-center gap-3">{visibility === "private" && pro ? <Lock className="h-5 w-5" /> : <Globe className="h-5 w-5" />}<div><p className="text-sm font-medium">{visibility === "private" && pro ? "Private photoshoot" : "Public photoshoot"}</p><p className="mt-1 text-xs text-muted-foreground">{pro ? "Only you can see private photos." : "Private photos are available on Pro."}</p></div></div><label className="flex items-center gap-2 text-sm"><Switch aria-label="Private photoshoot" disabled={!pro || working || Boolean(pending)} checked={visibility === "private" && pro} onCheckedChange={v => setVisibility(v ? "private" : "public")} />Private</label></div>
        <div className="glass-strong sticky bottom-24 z-10 mt-6 flex flex-wrap gap-3 rounded-3xl p-3 lg:bottom-3"><Button size="lg" className="max-w-full" disabled={working || !product || credits <= 0 || Boolean(pending)} onClick={generate}>{working ? <><Loader2 className="animate-spin" />{phase === "saving" ? "Saving your photo…" : "Creating your photo…"}</> : <><Sparkles />Generate photoshoot</>}</Button>{phase === "working" && <Button variant="outline" size="lg" onClick={() => abortRef.current?.abort()}><Square />Stop</Button>}</div>
        {credits <= 0 && <p className="mt-3 text-sm text-muted-foreground">You're out of AI photos.</p>}
      </div>
      <aside ref={previewRef} className="min-w-0 scroll-mb-28 xl:sticky xl:top-6"><div className="relative overflow-hidden rounded-3xl border bg-muted">{preview ? <img src={preview} alt="AI photoshoot result" className={`aspect-[4/5] max-h-[70vh] w-full object-contain transition-[filter] ${final ? "blur-0" : "blur-2xl"}`} /> : <><img src={product ? firstImage(product) : "/images/product-1.jpg"} alt={product?.name ?? "Fashion photoshoot inspiration"} className="aspect-[4/5] max-h-[70vh] w-full object-cover object-top" /><span className="glass-dark absolute bottom-4 left-4 rounded-full px-4 py-2 text-sm">{product ? "Your original design" : "Your next look starts here"}</span></>}{working && <div role="status" className="glass-strong absolute inset-x-3 bottom-3 flex items-center gap-3 rounded-2xl p-4"><Loader2 className="h-5 w-5 shrink-0 animate-spin" /><span className="text-sm">{phase === "saving" ? "Keeping this look in your photos…" : "Creating your photoshoot…"}</span></div>}</div>{onDevicePhoto && preview && <p role="status" className="glass mt-3 rounded-2xl p-3 text-xs">Studio preview made on your device: your own photo on a {settings.background.toLowerCase()} backdrop, with no AI model. A plain photo background is cut out; a busy one stays. It is not saved to your photos, so download it to keep it.</p>}{original && preview && <div className="mt-3 flex items-center gap-3"><img src={original} alt="Original design" className="h-16 w-12 rounded-lg object-cover" /><span className="text-xs text-muted-foreground">Your garment, a new look.</span></div>}{phase === "done" && <div className="mt-4 flex flex-wrap gap-2">{pending ? <Button onClick={() => saveToLibrary(pending)}><Check />Retry saving photo</Button> : !onDevicePhoto && <Button variant="outline" onClick={() => setTab("photos")}><Check />Saved — view my photos</Button>}{preview && <Button variant="outline" size={onDevicePhoto ? "default" : "icon"} aria-label="Download new photo" title="Download photo" onClick={() => download(preview, "photoshoot")}><Download />{onDevicePhoto && "Download"}</Button>}</div>}</aside>
    </div> : <div>{photos.length ? <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">{photos.map(photo => <figure key={photo.id} className="overflow-hidden rounded-3xl border bg-card">{photo.url ? <img src={photo.url} alt={photo.design_name ?? "Generated photoshoot"} className="aspect-[4/5] w-full object-cover" loading="lazy" /> : <div className="grid aspect-[4/5] place-items-center bg-muted"><Shirt /></div>}<figcaption className="p-3 sm:p-4"><div className="mb-1 flex items-center justify-between gap-2"><h2 className="truncate text-sm">{photo.design_name ?? products.find(p => p.id === photo.product_id)?.name ?? "Photoshoot"}</h2>{photo.visibility === "private" ? <Lock className="h-4 w-4 shrink-0" /> : <Globe className="h-4 w-4 shrink-0" />}</div><p className="mb-3 text-xs text-muted-foreground">{photo.visibility === "private" ? "Private" : "Public"} · {new Date(photo.created_at).toLocaleDateString("en-GB")}</p><div className="flex flex-wrap gap-1"><Button variant="ghost" size="icon" title="Download photo" aria-label="Download photo" disabled={!photo.url} onClick={() => photo.url && download(photo.url, photo.design_name ?? "photoshoot")}><Download /></Button><Button variant="ghost" size="icon" title={photo.visibility === "private" ? "Make public" : "Make private (Pro)"} aria-label={photo.visibility === "private" ? "Make public" : "Make private"} disabled={busyId === photo.id || (photo.visibility !== "private" && (!pro || !photo.storage_path))} onClick={() => changePrivacy(photo)}>{photo.visibility === "private" ? <Globe /> : <Lock />}</Button><Button variant="outline" className="max-w-full px-3 text-xs" disabled={!photo.product_id || photo.visibility === "private" || busyId === photo.id} onClick={() => attach(photo)}><ImagePlus />Add to design</Button></div></figcaption></figure>)}</div> : <div className="border-y py-16 text-center"><Sparkles className="mx-auto mb-4 h-7 w-7" /><h2 className="text-xl">Your looks live here</h2><Button className="mt-5" onClick={() => setTab("create")}>Create your first photoshoot</Button></div>}</div>}
  </div>;
}

import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { ArrowLeft, Check, ImagePlus, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/Logo";
import { Help } from "@/components/Help";
import { DesignForm, emptyDesign, type DesignValues } from "@/components/DesignForm";
import { slugify } from "@/lib/format";
import { uid, uploadImage } from "@/lib/data";
import { sendStoreLiveEmail, sendWelcomeEmail } from "@/lib/notifications.functions";

export const Route = createFileRoute("/_authenticated/onboarding")({
  head: () => ({ meta: [{ title: "Set up your store — Taylo" }, { name: "description", content: "Set up your Taylo store in four quick steps." }, { property: "og:title", content: "Set up your store \u2014 Taylo" }, { property: "og:description", content: "Set up your Taylo store in four quick steps." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Onboarding,
});

const LAYOUTS = [
  { id: "grid", name: "Gallery", desc: "Even grid, great for big collections" },
  { id: "editorial", name: "Editorial", desc: "Large photos, magazine feel" },
  { id: "minimal", name: "Minimal", desc: "One column, lots of space" },
];

function LayoutPreview({ id }: { id: string }) {
  const box = "rounded-md bg-foreground/15";
  if (id === "grid") return <div className="grid grid-cols-3 gap-1">{Array.from({ length: 6 }).map((_, i) => <div key={i} className={`${box} aspect-[3/4]`} />)}</div>;
  if (id === "editorial") return <div className="grid grid-cols-2 gap-1"><div className={`${box} col-span-2 aspect-[2/1]`} /><div className={`${box} aspect-square`} /><div className={`${box} aspect-square`} /></div>;
  return <div className="mx-auto w-2/3 space-y-1"><div className={`${box} aspect-[4/3]`} /><div className={`${box} h-2 w-1/2`} /><div className={`${box} aspect-[4/3]`} /></div>;
}

function Onboarding() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  useEffect(() => {
    sendWelcomeEmail().catch((err) => console.error(err));
  }, []);
  const [step, setStep] = useState(1);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [slugTouched, setSlugTouched] = useState(false);
  const [avail, setAvail] = useState<null | "checking" | boolean>(null);
  const [logo, setLogo] = useState<string>();
  const [logoBusy, setLogoBusy] = useState(false);
  const [layout, setLayout] = useState("grid");
  const [design, setDesign] = useState<DesignValues>(emptyDesign);
  const [bank, setBank] = useState({ bank_name: "", account_number: "", account_name: "" });
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!slugTouched) setSlug(slugify(name));
  }, [name, slugTouched]);

  useEffect(() => {
    if (slug.length < 3) return setAvail(null);
    setAvail("checking");
    const t = setTimeout(async () => {
      const { data } = await supabase.rpc("is_slug_available", { _slug: slug });
      setAvail(!!data);
    }, 400);
    return () => clearTimeout(t);
  }, [slug]);

  const canNext =
    step === 1 ? name.trim().length > 1 && avail === true :
    step === 2 ? true :
    step === 3 ? design.name.trim() && Number(design.price) > 0 && design.sizes.length > 0 :
    true;

  const finish = async () => {
    setSaving(true);
    try {
      const owner = await uid();
      const { data: store, error } = await supabase
        .from("stores")
        .insert({ owner_id: owner, name, slug, logo_url: logo ?? null, layout, currency: design.currency, published: true, visits: 0, ...bank })
        .select()
        .single();
      if (error) throw error;
      const { data: prod, error: pe } = await supabase
        .from("products")
        .insert({ store_id: store.id, name: design.name, price: Number(design.price), currency: design.currency, sizes: design.sizes, description: design.description })
        .select()
        .single();
      if (pe) throw pe;
      if (design.image) await supabase.from("product_images").insert({ product_id: prod.id, url: design.image });
      // Sample orders so the dashboard isn't empty on day one
      const price = Number(design.price);
      const samples = [
        { customer_name: "Amaka Obi", customer_email: "amaka@example.com", qty: 1, size: design.sizes[0], days: 1 },
        { customer_name: "Tunde Bakare", customer_email: "tunde@example.com", qty: 2, size: design.sizes[1] ?? design.sizes[0], days: 3 },
        { customer_name: "Zainab Musa", customer_email: "zainab@example.com", qty: 1, size: design.sizes[0], days: 5 },
      ];
      for (const s of samples) {
        const id = crypto.randomUUID();
        await supabase.from("orders").insert({ id, store_id: store.id, customer_name: s.customer_name, customer_email: s.customer_email, total: price * s.qty, created_at: new Date(Date.now() - s.days * 864e5).toISOString() });
        await supabase.from("order_items").insert({ order_id: id, product_id: prod.id, name: design.name, size: s.size ?? null, quantity: s.qty, price });
      }
      await supabase.from("stores").update({ visits: 128 }).eq("id", store.id);
      sendStoreLiveEmail({ data: { storeId: store.id } }).catch((err) => console.error(err));
      await qc.invalidateQueries();
      setDone(true);
    } catch (e) {
      toast.error((e as Error).message);
    }
    setSaving(false);
  };

  if (done) {
    return (
      <div className="relative grid min-h-screen place-items-center overflow-hidden px-5">
        <div className="blob animate-float left-0 top-0 h-[30rem] w-[30rem]" />
        <div className="blob animate-float bottom-0 right-0 h-[30rem] w-[30rem] [animation-delay:-5s]" />
        <div className="glass page-enter relative w-full max-w-md rounded-3xl p-8 text-center">
          <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-primary text-primary-foreground"><Check className="h-9 w-9" /></div>
          <h1 className="mt-6 text-4xl">Your store is live!</h1>
          <p className="mt-2 text-muted-foreground">Share your link and start selling.</p>
          <button
            onClick={() => { navigator.clipboard.writeText(`${window.location.origin}/s/${slug}`); toast.success("Link copied"); }}
            className="glass mt-6 w-full rounded-full px-4 py-3 text-sm font-medium"
          >
            taylo.shop/{slug} · Copy
          </button>
          <div className="mt-4 grid gap-2">
            <Button asChild size="lg"><Link to="/dashboard">Go to my dashboard</Link></Button>
            <Button asChild variant="ghost"><Link to="/s/$slug" params={{ slug }}>View my store</Link></Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen overflow-hidden">
      <div className="blob animate-float -right-32 top-20 h-[32rem] w-[32rem]" />
      <div className="relative mx-auto max-w-lg px-5 pb-32 pt-6">
        <div className="flex items-center justify-between">
          <Logo />
          <span className="text-sm text-muted-foreground">Step {step} of 4</span>
        </div>
        <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={step} aria-valuemin={1} aria-valuemax={4}>
          <div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${step * 25}%` }} />
        </div>

        <div key={step} className="page-enter mt-10">
          {step === 1 && (
            <>
              <h1 className="text-4xl">Name your brand</h1>
              <p className="mt-2 text-muted-foreground">This is what customers will see.</p>
              <div className="mt-8 space-y-5">
                <div className="space-y-1.5">
                  <Label htmlFor="brand">Brand name</Label>
                  <Input id="brand" autoFocus className="h-12 rounded-xl text-base" value={name} onChange={(e) => setName(e.target.value)} placeholder="Adire House" />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1"><Label htmlFor="slug">Store link</Label><Help text="Your shop's web address. Letters and numbers only. You can add your own domain later on Pro." /></div>
                  <div className="glass flex h-12 items-center rounded-xl px-3 text-base">
                    <span className="text-muted-foreground">taylo.shop/</span>
                    <input id="slug" className="min-w-0 flex-1 bg-transparent outline-none" value={slug} onChange={(e) => { setSlugTouched(true); setSlug(slugify(e.target.value)); }} />
                  </div>
                  <p className="flex items-center gap-1.5 text-sm" aria-live="polite">
                    {avail === "checking" && <><Loader2 className="h-3.5 w-3.5 animate-spin" />Checking…</>}
                    {avail === true && <><Check className="h-3.5 w-3.5" />That link is yours</>}
                    {avail === false && <span className="text-muted-foreground"><X className="mr-1 inline h-3.5 w-3.5" />Taken — try another</span>}
                    {avail === null && <span className="text-muted-foreground">At least 3 characters</span>}
                  </p>
                </div>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <h1 className="text-4xl">Make it yours</h1>
              <p className="mt-2 text-muted-foreground">Add a logo and choose how your store looks.</p>
              <label className="glass mt-8 flex cursor-pointer items-center gap-4 rounded-3xl p-4 hover:bg-accent focus-within:ring-2 focus-within:ring-ring">
                <div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-full border border-border">
                  {logoBusy ? <Loader2 className="h-5 w-5 animate-spin" /> : logo ? <img src={logo} alt="Logo" className="h-full w-full object-cover" /> : <ImagePlus className="h-5 w-5" />}
                </div>
                <div><p className="font-medium">{logo ? "Change logo" : "Upload logo"}</p><p className="text-sm text-muted-foreground">Optional · square image works best</p></div>
                <input type="file" accept="image/*" className="sr-only" onChange={async (e) => {
                  const f = e.target.files?.[0]; if (!f) return;
                  setLogoBusy(true);
                  try { setLogo(await uploadImage(f)); } catch (err) { toast.error((err as Error).message); }
                  setLogoBusy(false);
                }} />
              </label>
              <div className="mt-6 grid grid-cols-3 gap-3">
                {LAYOUTS.map((l) => (
                  <button key={l.id} onClick={() => setLayout(l.id)} aria-pressed={layout === l.id}
                    className={`glass lift rounded-2xl p-3 text-left transition ${layout === l.id ? "ring-2 ring-ring" : ""}`}>
                    <div className="aspect-[3/4] rounded-xl bg-background/60 p-2"><LayoutPreview id={l.id} /></div>
                    <p className="mt-2 text-sm font-medium">{l.name}</p>
                    <p className="hidden text-xs text-muted-foreground sm:block">{l.desc}</p>
                  </button>
                ))}
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <h1 className="text-4xl">Add your first design</h1>
              <p className="mt-2 mb-8 text-muted-foreground">You can add more and create AI photos later.</p>
              <DesignForm value={design} onChange={setDesign} />
            </>
          )}

          {step === 4 && (
            <>
              <h1 className="text-4xl">Get paid</h1>
              <p className="mt-2 text-muted-foreground">Where should we send your money? You can skip and add this later.</p>
              <div className="mt-8 space-y-4">
                {([
                  ["bank_name", "Bank", "e.g. GTBank"],
                  ["account_number", "Account number", "0123456789"],
                  ["account_name", "Account name", "Temi Adeyemi"],
                ] as const).map(([k, l, p]) => (
                  <div key={k} className="space-y-1.5">
                    <Label htmlFor={k}>{l}</Label>
                    <Input id={k} className="h-12 rounded-xl" inputMode={k === "account_number" ? "numeric" : undefined} value={bank[k]} onChange={(e) => setBank({ ...bank, [k]: e.target.value })} placeholder={p} />
                  </div>
                ))}
                <p className="text-xs text-muted-foreground">Payouts arrive within 2 working days after each order is delivered.</p>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-10 p-3">
        <div className="glass-strong mx-auto flex max-w-lg gap-2 rounded-full p-1.5">
          {step > 1 && <Button variant="ghost" size="icon" aria-label="Back" onClick={() => setStep(step - 1)}><ArrowLeft /></Button>}
          {step < 4 ? (
            <Button className="flex-1" disabled={!canNext} onClick={() => setStep(step + 1)}>Continue</Button>
          ) : (
            <Button className="flex-1" disabled={saving} onClick={finish}>{saving ? <><Loader2 className="animate-spin" />Launching…</> : "Launch my store"}</Button>
          )}
        </div>
      </div>
    </div>
  );
}

import { createFileRoute, getRouteApi, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Check, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useCart } from "@/lib/cart";
import { money } from "@/lib/format";
import { notifyNewOrder } from "@/lib/notifications.functions";

const parent = getRouteApi("/s/$slug");

export const Route = createFileRoute("/s/$slug/checkout")({ head: () => ({ meta: [{ title: "Store checkout \u2014 Taylo" }, { name: "description", content: "Complete your fashion order with this Taylo store." }, { property: "og:title", content: "Store checkout \u2014 Taylo" }, { property: "og:description", content: "Complete your fashion order with this Taylo store." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }), component: Checkout });

function Checkout() {
  const { store } = parent.useLoaderData();
  const cart = useCart();
  const items = cart.items.filter((i) => i.storeSlug === store.slug);
  const total = items.reduce((s, i) => s + i.price * i.quantity, 0);
  const [f, setF] = useState({ customer_name: "", customer_email: "", customer_phone: "", address: "" });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const place = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const id = crypto.randomUUID();
    const { error } = await supabase.from("orders").insert({ id, store_id: store.id, total, ...f });
    if (!error) {
      const { error: e2 } = await supabase.from("order_items").insert(items.map((i) => ({ order_id: id, product_id: i.productId, name: i.name, size: i.size, quantity: i.quantity, price: i.price })));
      if (e2) toast.error(e2.message);
    }
    setBusy(false);
    if (error) { toast.error("We couldn't place your order. Please try again."); return; }
    notifyNewOrder({ data: { orderId: id } }).catch((err) => console.error(err));
    cart.clear(store.slug);
    setDone(true);
  };

  if (done)
    return (
      <main className="page-enter mx-auto max-w-md px-4 py-20 text-center">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-primary text-primary-foreground"><Check className="h-7 w-7" /></div>
        <h1 className="mt-6 text-3xl">Thank you!</h1>
        <p className="mt-2 text-muted-foreground">{store.name} has your order and will contact you about payment and delivery.</p>
        <Button asChild className="mt-8"><Link to="/s/$slug" params={{ slug: store.slug }}>Keep shopping</Link></Button>
      </main>
    );

  return (
    <main className="page-enter mx-auto grid max-w-5xl gap-6 px-4 pt-10 md:grid-cols-[1.3fr_1fr]">
      <form onSubmit={place} className="glass space-y-4 rounded-3xl p-6">
        <h1 className="text-3xl">Checkout</h1>
        {([
          ["customer_name", "Full name", "text", true],
          ["customer_email", "Email", "email", true],
          ["customer_phone", "Phone", "tel", true],
          ["address", "Delivery address", "text", true],
        ] as const).map(([k, l, t, r]) => (
          <div key={k} className="space-y-1.5">
            <Label htmlFor={k}>{l}</Label>
            <Input id={k} type={t} required={r} className="h-11 rounded-xl" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
          </div>
        ))}
        <Button type="submit" size="lg" className="w-full" disabled={busy || items.length === 0}>
          {busy ? <><Loader2 className="animate-spin" />Placing order…</> : `Place order · ${money(total, store.currency)}`}
        </Button>
      </form>
      <aside className="glass h-fit rounded-3xl p-6">
        <h2 className="text-lg">Order summary</h2>
        {items.length === 0 && <p className="mt-4 text-sm text-muted-foreground">Your bag is empty.</p>}
        <div className="mt-4 space-y-3">
          {items.map((i, idx) => (
            <div key={idx} className="flex justify-between gap-3 text-sm">
              <span>{i.quantity}× {i.name} <span className="text-muted-foreground">({i.size})</span></span>
              <span>{money(i.price * i.quantity, i.currency)}</span>
            </div>
          ))}
        </div>
        <div className="mt-4 flex justify-between border-t border-border pt-4 font-semibold"><span>Total</span><span>{money(total, store.currency)}</span></div>
      </aside>
    </main>
  );
}

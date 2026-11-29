import { createFileRoute, Link } from "@tanstack/react-router";
import { HomeSkeleton } from "@/components/PageSkeletons";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Plus, Sparkles, Share2, Eye, TrendingUp, ShoppingBag, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { Help } from "@/components/Help";
import { myStoreQuery, ordersQuery, subscriptionQuery } from "@/lib/data";
import { money } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/dashboard/")({
  loader: async ({ context }) => {
    // Subscription doesn't depend on the store, so fetch it in parallel with the store;
    // orders need store.id and start as soon as it resolves.
    const sub = context.queryClient.ensureQueryData(subscriptionQuery);
    const store = (await context.queryClient.ensureQueryData(myStoreQuery))!;
    await Promise.all([context.queryClient.ensureQueryData(ordersQuery(store.id)), sub]);
  },
  head: () => ({ meta: [{ title: "Store overview \u2014 Taylo" }, { name: "description", content: "Track sales, orders and your Taylo store activity." }, { property: "og:title", content: "Store overview \u2014 Taylo" }, { property: "og:description", content: "Track sales, orders and your Taylo store activity." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }), pendingComponent: HomeSkeleton, component: Home,
});

function Home() {
  const { data: store } = useSuspenseQuery(myStoreQuery);
  const { data: orders } = useSuspenseQuery(ordersQuery(store!.id));
  const { data: sub } = useSuspenseQuery(subscriptionQuery);
  const weekAgo = Date.now() - 7 * 864e5;
  const week = orders.filter((o) => new Date(o.created_at).getTime() > weekAgo);
  const sales = week.reduce((s, o) => s + Number(o.total), 0);

  const stats = [
    { label: "Sales this week", value: money(sales, store!.currency), icon: TrendingUp, help: "Money from orders in the last 7 days, before fees." },
    { label: "Orders", value: String(week.length), icon: ShoppingBag, help: "Orders placed in the last 7 days." },
    { label: "Store visits", value: String(store!.visits), icon: Eye, help: "How many times people opened your store." },
    { label: "AI credits left", value: String(sub?.ai_credits ?? 0), icon: Sparkles, help: "Each AI photo uses one credit. Pro gives you 200 every month." },
  ];

  return (
    <div className="page-enter">
      <h1 className="text-3xl sm:text-4xl">Hello, {store!.name}</h1>
      <p className="mt-1 text-muted-foreground">Here's how your store is doing.</p>

      <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="glass lift rounded-3xl p-5">
            <div className="flex items-center justify-between text-muted-foreground">
              <s.icon className="h-4 w-4" /><Help text={s.help} />
            </div>
            <p className="mt-4 text-2xl font-semibold tracking-tight sm:text-3xl">{s.value}</p>
            <p className="mt-1 text-xs text-muted-foreground sm:text-sm">{s.label}</p>
          </div>
        ))}
      </div>

      <h2 className="mt-10 text-xl">Quick actions</h2>
      <div className="mt-4 grid grid-cols-3 gap-3">
        <Link to="/dashboard/designs" search={{ add: true }} className="glass lift flex flex-col items-center gap-2 rounded-3xl p-4 text-center text-sm active:scale-95"><Plus className="h-5 w-5" />Add a design</Link>
        <Link to="/dashboard/studio" className="glass lift flex flex-col items-center gap-2 rounded-3xl p-4 text-center text-sm active:scale-95"><Wand2 className="h-5 w-5" />AI photoshoot</Link>
        <button onClick={() => { navigator.clipboard.writeText(`${location.origin}/s/${store!.slug}`); toast.success("Store link copied"); }} className="cursor-pointer glass lift flex flex-col items-center gap-2 rounded-3xl p-4 text-center text-sm active:scale-95"><Share2 className="h-5 w-5" />Share store</button>
      </div>

      <div className="mt-10 flex items-center justify-between">
        <h2 className="text-xl">Recent orders</h2>
        <Link to="/dashboard/orders" className="text-sm text-muted-foreground hover:text-foreground">See all</Link>
      </div>
      <div className="glass mt-4 divide-y divide-border rounded-3xl">
        {orders.length === 0 && <p className="p-6 text-sm text-muted-foreground">No orders yet. Share your store link to get your first sale.</p>}
        {orders.slice(0, 5).map((o) => (
          <div key={o.id} className="flex items-center justify-between gap-3 p-4">
            <div className="flex min-w-0 items-center gap-3">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-primary text-sm font-medium text-primary-foreground">{o.customer_name[0]}</div>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{o.customer_name}</p>
                <p className="truncate text-xs text-muted-foreground">{o.order_items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm font-medium">{money(Number(o.total), store!.currency)}</p>
              <p className="text-xs capitalize text-muted-foreground">{o.status}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

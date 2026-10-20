import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { ShoppingBag } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { EmptyState } from "@/components/Help";
import { myStoreQuery, ordersQuery } from "@/lib/data";
import { money } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/dashboard/orders")({
  loader: async ({ context }) => {
    const store = (await context.queryClient.ensureQueryData(myStoreQuery))!;
    await context.queryClient.ensureQueryData(ordersQuery(store.id));
  },
  head: () => ({ meta: [{ title: "Your orders \u2014 Taylo" }, { name: "description", content: "Follow customer orders and delivery progress on Taylo." }, { property: "og:title", content: "Your orders \u2014 Taylo" }, { property: "og:description", content: "Follow customer orders and delivery progress on Taylo." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }), component: Orders,
});

const STATUSES = ["new", "making", "shipped", "delivered"];

function Orders() {
  const qc = useQueryClient();
  const { data: store } = useSuspenseQuery(myStoreQuery);
  const { data: orders } = useSuspenseQuery(ordersQuery(store!.id));
  const setStatus = async (id: string, status: string) => {
    await supabase.from("orders").update({ status }).eq("id", id);
    qc.invalidateQueries({ queryKey: ["orders", store!.id] });
  };
  return (
    <div className="page-enter">
      <h1 className="text-3xl sm:text-4xl">Orders</h1>
      {orders.length === 0 ? (
        <div className="mt-8"><EmptyState icon={<ShoppingBag className="h-6 w-6" />} title="No orders yet" text="When someone buys from your store, it shows up here." /></div>
      ) : (
        <div className="mt-6 space-y-3">
          {orders.map((o) => (
            <div key={o.id} className="glass rounded-3xl p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-medium">{o.customer_name}</p>
                  <p className="text-xs text-muted-foreground">{o.customer_email} · {new Date(o.created_at).toLocaleDateString()}</p>
                </div>
                <p className="font-semibold">{money(Number(o.total), store!.currency)}</p>
              </div>
              <p className="mt-3 text-sm text-muted-foreground">{o.order_items.map((i) => `${i.quantity}× ${i.name}${i.size ? ` (${i.size})` : ""}`).join(", ")}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {STATUSES.map((s) => (
                  <button key={s} onClick={() => setStatus(o.id, s)} className={`h-9 rounded-full border px-4 text-xs capitalize transition active:scale-95 ${o.status === s ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-accent"}`}>{s}</button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

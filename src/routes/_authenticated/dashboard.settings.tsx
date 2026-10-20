import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { myStoreQuery, subscriptionQuery } from "@/lib/data";
import { ThemeToggle } from "@/lib/theme";

export const Route = createFileRoute("/_authenticated/dashboard/settings")({
  loader: ({ context }) => context.queryClient.ensureQueryData(subscriptionQuery),
  head: () => ({ meta: [{ title: "Account settings \u2014 Taylo" }, { name: "description", content: "Manage your Taylo plan, payout details and appearance." }, { property: "og:title", content: "Account settings \u2014 Taylo" }, { property: "og:description", content: "Manage your Taylo plan, payout details and appearance." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }), component: SettingsPage,
});

function SettingsPage() {
  const qc = useQueryClient();
  const { data: store } = useSuspenseQuery(myStoreQuery);
  const { data: sub } = useSuspenseQuery(subscriptionQuery);
  const [bank, setBank] = useState({ bank_name: store!.bank_name ?? "", account_number: store!.account_number ?? "", account_name: store!.account_name ?? "" });
  const save = async () => {
    const { error } = await supabase.from("stores").update(bank).eq("id", store!.id);
    if (error) { toast.error(error.message); return; }
    qc.invalidateQueries({ queryKey: ["my-store"] });
    toast.success("Payout details saved");
  };
  const pro = sub?.plan === "pro";
  return (
    <div className="page-enter space-y-6">
      <h1 className="text-3xl sm:text-4xl">Settings</h1>
      <section className="glass rounded-3xl p-6">
        <h2 className="text-lg">Plan</h2>
        <p className="mt-1 text-sm text-muted-foreground">{pro ? "Pro · 2% per sale" : "Pay-as-you-sell · 5% per sale"} · {sub?.ai_credits ?? 0} AI credits left</p>
        {!pro && <Button asChild variant="outline" className="mt-4"><Link to="/" hash="pricing">Compare plans</Link></Button>}
      </section>
      <section className="glass space-y-4 rounded-3xl p-6">
        <h2 className="text-lg">Payouts</h2>
        {(["bank_name", "account_number", "account_name"] as const).map((k) => (
          <div key={k} className="space-y-1.5">
            <Label htmlFor={k} className="capitalize">{k.replace("_", " ")}</Label>
            <Input id={k} className="h-11 rounded-xl" value={bank[k]} onChange={(e) => setBank({ ...bank, [k]: e.target.value })} />
          </div>
        ))}
        <Button onClick={save}>Save</Button>
      </section>
      <section className="glass flex items-center justify-between rounded-3xl p-6">
        <div><h2 className="text-lg">Appearance</h2><p className="text-sm text-muted-foreground">Switch between light and dark</p></div>
        <ThemeToggle />
      </section>
    </div>
  );
}

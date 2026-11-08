import { createFileRoute, Link } from "@tanstack/react-router";
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { myStoreQuery, referralsQuery, subscriptionQuery } from "@/lib/data";
import { referralLink } from "@/lib/referral";

export const Route = createFileRoute("/_authenticated/dashboard/settings")({
  loader: ({ context }) => Promise.all([context.queryClient.ensureQueryData(subscriptionQuery), context.queryClient.ensureQueryData(referralsQuery)]),
  head: () => ({ meta: [{ title: "Account settings \u2014 Taylo" }, { name: "description", content: "Manage your Taylo plan, payout details and appearance." }, { property: "og:title", content: "Account settings \u2014 Taylo" }, { property: "og:description", content: "Manage your Taylo plan, payout details and appearance." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }), component: SettingsPage,
});

function SettingsPage() {
  const qc = useQueryClient();
  const { data: store } = useSuspenseQuery(myStoreQuery);
  const { data: sub } = useSuspenseQuery(subscriptionQuery);
  const { data: referrals } = useSuspenseQuery(referralsQuery);
  const link = referrals.code ? referralLink(referrals.code) : "";
  const copyLink = () => { navigator.clipboard.writeText(link); toast.success("Referral link copied"); };
  const shareText = encodeURIComponent(`Start your online fashion store on Taylo, free: ${link}`);
  const [bank, setBank] = useState({ bank_name: store!.bank_name ?? "", account_number: store!.account_number ?? "", account_name: store!.account_name ?? "" });
  const save = async () => {
    const { error } = await supabase.from("stores").update(bank).eq("id", store!.id);
    if (error) { toast.error(error.message); return; }
    qc.invalidateQueries({ queryKey: ["my-store"] });
    toast.success("Payout details saved");
  };
  const setTheme = async (theme: "light" | "dark") => {
    const { error } = await supabase.from("stores").update({ theme }).eq("id", store!.id);
    if (error) { toast.error(error.message); return; }
    qc.invalidateQueries({ queryKey: ["my-store"] });
    toast.success(`Storefront set to ${theme} mode`);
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
        <div>
          <h2 className="text-lg">Refer &amp; earn</h2>
          <p className="mt-1 text-sm text-muted-foreground">Earn 10 free AI credits each time someone signs up with your link and publishes their first store.</p>
        </div>
        {link ? (
          <>
            <div className="glass truncate rounded-xl px-4 py-3 text-sm">{link}</div>
            <div className="flex flex-wrap gap-2">
              <Button onClick={copyLink}>Copy link</Button>
              <Button asChild variant="outline"><a href={`https://wa.me/?text=${shareText}`} target="_blank" rel="noreferrer">Share on WhatsApp</a></Button>
            </div>
            <p className="text-sm text-muted-foreground">{referrals.referred} signed up · {referrals.rewarded} published a store · {referrals.creditsEarned} credits earned</p>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">Your referral link isn't ready yet. Please refresh in a moment.</p>
        )}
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
        <div><h2 className="text-lg">Storefront appearance</h2><p className="text-sm text-muted-foreground">Shoppers always see your store in this mode. Currently {store!.theme === "dark" ? "dark" : "light"}.</p></div>
        <div className="flex gap-2">
          {(["light", "dark"] as const).map((t) => (
            <Button key={t} variant={store!.theme === t ? "default" : "outline"} onClick={() => setTheme(t)} className="capitalize">{t}</Button>
          ))}
        </div>
      </section>
    </div>
  );
}

import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export async function uid() {
  const { data } = await supabase.auth.getUser();
  return data.user?.id ?? null;
}

export const myStoreQuery = queryOptions({
  queryKey: ["my-store"],
  queryFn: async () => {
    const id = await uid();
    if (!id) return null;
    const { data, error } = await supabase.from("stores").select("*").eq("owner_id", id).maybeSingle();
    if (error) throw error;
    return data;
  },
});

export const productsQuery = (storeId: string) =>
  queryOptions({
    queryKey: ["products", storeId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("products")
        .select("*, product_images(id, url, position, is_ai)")
        .eq("store_id", storeId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

export const ordersQuery = (storeId: string) =>
  queryOptions({
    queryKey: ["orders", storeId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("*, order_items(name, size, quantity, price)")
        .eq("store_id", storeId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

export const subscriptionQuery = queryOptions({
  queryKey: ["subscription"],
  queryFn: async () => {
    const { data } = await supabase.from("subscriptions").select("*").maybeSingle();
    return data;
  },
});

export const referralsQuery = queryOptions({
  queryKey: ["referrals"],
  queryFn: async () => {
    const { data: code } = await supabase.rpc("my_referral_code");
    const { data: rows } = await supabase.from("referrals").select("status, reward_credits");
    const list = rows ?? [];
    const rewarded = list.filter((r) => r.status === "rewarded");
    return {
      code: code ?? null,
      referred: list.length,
      rewarded: rewarded.length,
      creditsEarned: rewarded.reduce((n, r) => n + r.reward_credits, 0),
    };
  },
});

export function firstImage(p: { product_images?: { url: string; position: number }[] | null }) {
  const imgs = [...(p.product_images ?? [])].sort((a, b) => a.position - b.position);
  return imgs[0]?.url;
}

/** Uploads to the private bucket and returns a long-lived signed URL. */
export async function uploadImage(file: File) {
  const id = await uid();
  if (!id) throw new Error("Please log in again.");
  const path = `${id}/${crypto.randomUUID()}-${file.name.replace(/[^a-zA-Z0-9.]/g, "")}`;
  const { error } = await supabase.storage.from("designs").upload(path, file);
  if (error) throw error;
  const { data, error: e2 } = await supabase.storage.from("designs").createSignedUrl(path, 60 * 60 * 24 * 365 * 10);
  if (e2) throw e2;
  return data.signedUrl;
}

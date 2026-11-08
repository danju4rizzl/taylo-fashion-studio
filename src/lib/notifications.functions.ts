import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  isDeliverable,
  isStatusEmail,
  newOrderOwnerEmail,
  orderReceivedEmail,
  orderStatusEmail,
  referralRewardEmail,
  storeLiveEmail,
  welcomeEmail,
  type OrderInfo,
} from "@/lib/email/templates";

async function admin() {
  return (await import("@/integrations/supabase/client.server")).supabaseAdmin;
}
async function send(to: string, msg: { subject: string; html: string }, key: string) {
  const { sendEmail } = await import("@/lib/email/send.server");
  return sendEmail(to, msg, key);
}

/** Welcome email, sent once per designer. */
export const sendWelcomeEmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const sb = await admin();
    const { data: claimed } = await sb
      .from("designers")
      .update({ welcome_email_sent_at: new Date().toISOString() })
      .eq("id", context.userId)
      .is("welcome_email_sent_at", null)
      .select("email, full_name")
      .maybeSingle();
    if (!claimed || !isDeliverable(claimed.email)) return { sent: false };
    try {
      await send(claimed.email!, welcomeEmail(claimed.full_name), `welcome-${context.userId}`);
      return { sent: true };
    } catch (e) {
      await sb.from("designers").update({ welcome_email_sent_at: null }).eq("id", context.userId);
      throw e;
    }
  });

/** "Your store is live" email, sent once per store, owner only. */
export const sendStoreLiveEmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { storeId: string }) => ({ storeId: String(d.storeId) }))
  .handler(async ({ data, context }) => {
    const sb = await admin();
    const { data: store } = await sb
      .from("stores")
      .update({ live_email_sent_at: new Date().toISOString() })
      .eq("id", data.storeId)
      .eq("owner_id", context.userId)
      .is("live_email_sent_at", null)
      .select("name, slug")
      .maybeSingle();
    if (!store) return { sent: false };
    const { data: d } = await sb.from("designers").select("email").eq("id", context.userId).maybeSingle();
    if (!isDeliverable(d?.email)) return { sent: false };
    await send(d!.email!, storeLiveEmail(store.name, store.slug), `store-live-${data.storeId}`);
    return { sent: true };
  });

/** Emails the referrer once after qualify_referral() rewarded them. Only the referred designer can trigger it. */
export const notifyReferralReward = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { referralId: string }) => {
    const id = String(d.referralId);
    if (!/^[0-9a-f-]{36}$/i.test(id)) throw new Error("Invalid referral");
    return { referralId: id };
  })
  .handler(async ({ data, context }) => {
    const sb = await admin();
    const { data: claimed } = await sb
      .from("referrals")
      .update({ reward_email_sent_at: new Date().toISOString() })
      .eq("id", data.referralId)
      .eq("referred_id", context.userId)
      .eq("status", "rewarded")
      .is("reward_email_sent_at", null)
      .select("referrer_id, reward_credits")
      .maybeSingle();
    if (!claimed) return { sent: false };
    const { data: referrer } = await sb.from("designers").select("email, full_name").eq("id", claimed.referrer_id).maybeSingle();
    if (!isDeliverable(referrer?.email)) return { sent: false };
    try {
      await send(referrer!.email!, referralRewardEmail(referrer!.full_name, claimed.reward_credits), `referral-${data.referralId}`);
      return { sent: true };
    } catch (e) {
      await sb.from("referrals").update({ reward_email_sent_at: null }).eq("id", data.referralId);
      throw e;
    }
  });

async function loadOrder(orderId: string) {
  const sb = await admin();
  const { data: o } = await sb
    .from("orders")
    .select("*, order_items(name, size, quantity, price), stores(name, currency, owner_id)")
    .eq("id", orderId)
    .maybeSingle();
  if (!o || !o.stores) return null;
  const info: OrderInfo = {
    storeName: o.stores.name,
    customerName: o.customer_name,
    total: Number(o.total),
    currency: o.stores.currency,
    items: o.order_items.map((i) => ({ ...i, price: Number(i.price) })),
    shortId: o.id.slice(0, 8).toUpperCase(),
  };
  return { o, info, sb };
}

/** Called by checkout after an order is placed: confirms to the buyer and alerts the shop owner. Public, but one-shot per fresh order. */
export const notifyNewOrder = createServerFn({ method: "POST" })
  .inputValidator((d: { orderId: string }) => {
    const id = String(d.orderId);
    if (!/^[0-9a-f-]{36}$/i.test(id)) throw new Error("Invalid order");
    return { orderId: id };
  })
  .handler(async ({ data }) => {
    const sb = await admin();
    const fresh = new Date(Date.now() - 30 * 60 * 1000).toISOString();
    const { data: claimed } = await sb
      .from("orders")
      .update({ confirmation_email_sent_at: new Date().toISOString(), last_status_emailed: "new" })
      .eq("id", data.orderId)
      .is("confirmation_email_sent_at", null)
      .gte("created_at", fresh)
      .select("id")
      .maybeSingle();
    if (!claimed) return { sent: false };
    const loaded = await loadOrder(data.orderId);
    if (!loaded) return { sent: false };
    const { o, info } = loaded;
    const jobs: Promise<unknown>[] = [];
    if (isDeliverable(o.customer_email)) jobs.push(send(o.customer_email, orderReceivedEmail(info), `order-received-${o.id}`));
    const { data: owner } = await sb.from("designers").select("email").eq("id", o.stores!.owner_id!).maybeSingle();
    if (isDeliverable(owner?.email))
      jobs.push(send(owner!.email!, newOrderOwnerEmail({ ...info, customerEmail: o.customer_email, customerPhone: o.customer_phone, address: o.address }), `order-owner-${o.id}`));
    const results = await Promise.allSettled(jobs);
    results.forEach((r) => r.status === "rejected" && console.error(r.reason));
    return { sent: true };
  });

/** Shop owner changes an order's status; the buyer is emailed for making / shipped / delivered. */
export const updateOrderStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { orderId: string; status: string }) => {
    const status = String(d.status);
    if (!["new", "making", "shipped", "delivered"].includes(status)) throw new Error("Invalid status");
    return { orderId: String(d.orderId), status };
  })
  .handler(async ({ data, context }) => {
    // RLS: only the store owner can update this order.
    const { data: row, error } = await context.supabase
      .from("orders")
      .update({ status: data.status })
      .eq("id", data.orderId)
      .select("id, last_status_emailed")
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!row) throw new Error("Order not found");
    if (!isStatusEmail(data.status) || row.last_status_emailed === data.status) return { emailed: false };
    const loaded = await loadOrder(data.orderId);
    if (!loaded || !isDeliverable(loaded.o.customer_email)) return { emailed: false };
    await send(loaded.o.customer_email, orderStatusEmail(data.status, loaded.info), `order-${data.status}-${data.orderId}`);
    await loaded.sb.from("orders").update({ last_status_emailed: data.status }).eq("id", data.orderId);
    return { emailed: true };
  });

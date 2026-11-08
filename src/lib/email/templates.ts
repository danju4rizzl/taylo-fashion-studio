// Plain HTML email templates in Taylo's black/white style. Pure functions — safe to unit test.

export const SITE_URL = "https://www.taylo.shop";

export function esc(s: unknown) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

export function naira(n: number, currency = "NGN") {
  try {
    return new Intl.NumberFormat("en-NG", { style: "currency", currency, maximumFractionDigits: 0 }).format(n);
  } catch {
    return `${currency} ${n}`;
  }
}

type Item = { name: string; size: string | null; quantity: number; price: number };

function layout(title: string, body: string, cta?: { label: string; url: string }) {
  return `<!doctype html><html><body style="margin:0;background:#ffffff;font-family:Inter,Arial,sans-serif;color:#000000">
<div style="max-width:520px;margin:0 auto;padding:32px 24px">
<p style="font-weight:700;font-size:20px;letter-spacing:-0.02em;margin:0 0 28px">Taylo</p>
<h1 style="font-size:26px;font-weight:600;letter-spacing:-0.02em;margin:0 0 16px">${esc(title)}</h1>
${body}
${cta ? `<p style="margin:28px 0"><a href="${esc(cta.url)}" style="display:inline-block;background:#000000;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:999px;font-size:14px;font-weight:600">${esc(cta.label)}</a></p>` : ""}
<p style="margin-top:36px;font-size:12px;color:#777777">Sent by Taylo · Online stores for African fashion designers</p>
</div></body></html>`;
}

const p = (t: string) => `<p style="font-size:15px;line-height:1.6;margin:0 0 12px;color:#333333">${t}</p>`;

function itemsTable(items: Item[], total: number, currency: string) {
  const rows = items
    .map((i) => `<tr><td style="padding:8px 0;border-bottom:1px solid #eeeeee">${i.quantity}× ${esc(i.name)}${i.size ? ` <span style="color:#777777">(${esc(i.size)})</span>` : ""}</td><td style="padding:8px 0;border-bottom:1px solid #eeeeee;text-align:right">${naira(i.price * i.quantity, currency)}</td></tr>`)
    .join("");
  return `<table style="width:100%;border-collapse:collapse;font-size:14px;margin:16px 0">${rows}<tr><td style="padding:10px 0;font-weight:600">Total</td><td style="padding:10px 0;text-align:right;font-weight:600">${naira(total, currency)}</td></tr></table>`;
}

export function welcomeEmail(name: string | null) {
  return {
    subject: "Welcome to Taylo",
    html: layout(
      `Welcome${name ? `, ${name}` : ""}!`,
      p("You're a few taps away from your own online fashion store.") + p("Set up your store, add your first design, and create AI photoshoots of your pieces worn by models."),
      { label: "Set up my store", url: `${SITE_URL}/onboarding` },
    ),
  };
}

export function storeLiveEmail(storeName: string, slug: string) {
  const url = `${SITE_URL}/s/${encodeURIComponent(slug)}`;
  return {
    subject: `${storeName} is live 🎉`,
    html: layout(
      "Your store is live!",
      p(`<strong>${esc(storeName)}</strong> is now open for customers.`) + p(`Share your link: <a href="${esc(url)}" style="color:#000000">${esc(url.replace("https://", ""))}</a>`),
      { label: "View my store", url },
    ),
  };
}

export function referralRewardEmail(name: string | null, credits: number) {
  return {
    subject: `You earned ${credits} free AI credits`,
    html: layout(
      `You earned ${credits} AI credits!`,
      p(`${name ? `Hi ${esc(name)}, s` : "S"}omeone you referred just published their first store on Taylo.`) +
        p(`We've added <strong>${credits} free AI credits</strong> to your account. Use them to create AI photoshoots of your designs.`),
      { label: "Open my dashboard", url: `${SITE_URL}/dashboard` },
    ),
  };
}

export type OrderInfo = { storeName: string; customerName: string; total: number; currency: string; items: Item[]; shortId: string };

export function orderReceivedEmail(o: OrderInfo) {
  return {
    subject: `We got your order from ${o.storeName}`,
    html: layout(
      "Thanks for your order!",
      p(`Hi ${esc(o.customerName)}, ${esc(o.storeName)} has received your order <strong>#${esc(o.shortId)}</strong>. They'll contact you about payment and delivery.`) + itemsTable(o.items, o.total, o.currency),
    ),
  };
}

export function newOrderOwnerEmail(o: OrderInfo & { customerEmail: string; customerPhone: string | null; address: string | null }) {
  return {
    subject: `New order from ${o.customerName} · ${naira(o.total, o.currency)}`,
    html: layout(
      "You have a new order",
      p(`<strong>${esc(o.customerName)}</strong> just placed order #${esc(o.shortId)} at ${esc(o.storeName)}.`) +
        itemsTable(o.items, o.total, o.currency) +
        p(`Email: ${esc(o.customerEmail)}${o.customerPhone ? `<br>Phone: ${esc(o.customerPhone)}` : ""}${o.address ? `<br>Deliver to: ${esc(o.address)}` : ""}`),
      { label: "Open my orders", url: `${SITE_URL}/dashboard/orders` },
    ),
  };
}

export const STATUS_EMAILS = ["making", "shipped", "delivered"] as const;
export type EmailStatus = (typeof STATUS_EMAILS)[number];

export function isStatusEmail(s: string): s is EmailStatus {
  return (STATUS_EMAILS as readonly string[]).includes(s);
}

export function orderStatusEmail(status: EmailStatus, o: OrderInfo) {
  const copy = {
    making: { subject: `${o.storeName} is making your order`, title: "Your order is being made", text: `Good news, ${esc(o.customerName)} — ${esc(o.storeName)} has started making your order #${esc(o.shortId)}.` },
    shipped: { subject: `Your order from ${o.storeName} is on its way`, title: "Your order has shipped", text: `Your order #${esc(o.shortId)} from ${esc(o.storeName)} is on its way to you.` },
    delivered: { subject: `Thank you for shopping with ${o.storeName}`, title: "Delivered — thank you!", text: `Your order #${esc(o.shortId)} has been delivered. Thank you for supporting ${esc(o.storeName)}! We hope you love it.` },
  }[status];
  return { subject: copy.subject, html: layout(copy.title, p(copy.text) + itemsTable(o.items, o.total, o.currency)) };
}

/** Sample/demo orders use example.com addresses — never email them. */
export function isDeliverable(email: string | null | undefined) {
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return false;
  return !/@example\.(com|org|net)$/i.test(email);
}

export const CURRENCIES = ["NGN", "GHS", "KES", "ZAR", "USD"] as const;

export function money(amount: number, currency = "NGN") {
  try {
    return new Intl.NumberFormat("en-NG", { style: "currency", currency, maximumFractionDigits: 0 }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString()}`;
  }
}

export function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 30);
}

/** Per-sale fee by plan, as a fraction. */
export const PLAN_FEES = { pay_as_you_sell: 0.05, pro: 0.02 } as const;

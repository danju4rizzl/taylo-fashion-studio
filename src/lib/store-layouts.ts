/** Storefront layouts. Pro layouts are also enforced in the database (migration 0009). */
export type LayoutId = "grid" | "editorial" | "minimal" | "boutique" | "lookbook" | "magazine";

export type LayoutInfo = { id: LayoutId; name: string; blurb: string; pro: boolean };

export const LAYOUTS: readonly LayoutInfo[] = [
  { id: "grid", name: "Gallery", blurb: "A clean grid of every design.", pro: false },
  { id: "editorial", name: "Editorial", blurb: "Your featured design big, the rest below.", pro: false },
  { id: "minimal", name: "Simple", blurb: "One design at a time, great on phones.", pro: false },
  { id: "boutique", name: "Boutique", blurb: "Full-width cover photo with your brand on top.", pro: true },
  { id: "lookbook", name: "Lookbook", blurb: "Large photos with the story of each piece.", pro: true },
  { id: "magazine", name: "Magazine", blurb: "Bold split cover and a mixed-size grid.", pro: true },
];

/** Keep in sync with public.is_pro_layout(). */
export const PRO_LAYOUTS: readonly LayoutId[] = LAYOUTS.filter((l) => l.pro).map((l) => l.id);

export const ANNOUNCEMENT_MAX = 120;
export const ABOUT_MAX = 600;

export function isProPlan(plan: string | null | undefined) {
  return plan === "pro";
}

export function layoutInfo(id: string | null | undefined): LayoutInfo {
  return LAYOUTS.find((l) => l.id === id) ?? LAYOUTS[0]!;
}

export function isProLayout(id: string | null | undefined) {
  return PRO_LAYOUTS.includes(id as LayoutId);
}

/** What shoppers see: a Pro layout falls back to Gallery when the owner isn't on Pro. */
export function effectiveLayout(id: string | null | undefined, plan: string | null | undefined): LayoutId {
  const info = layoutInfo(id);
  return info.pro && !isProPlan(plan) ? "grid" : info.id;
}

/** Puts the featured design first; the rest keep their order. */
export function orderWithFeatured<T extends { id: string }>(products: readonly T[], featuredId: string | null | undefined): T[] {
  const featured = featuredId ? products.find((p) => p.id === featuredId) : undefined;
  return featured ? [featured, ...products.filter((p) => p !== featured)] : [...products];
}

/** Trims text fields and turns empty ones into null so the storefront hides them. */
export function cleanText(value: string, max: number): string | null {
  const t = value.trim().slice(0, max);
  return t.length ? t : null;
}

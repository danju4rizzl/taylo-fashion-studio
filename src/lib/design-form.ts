export const ONE_SIZE = "One size";
export const ALL_SIZES = ["XS", "S", "M", "L", "XL", "XXL", ONE_SIZE];

/** "One size" means the design comes in no other size, so it excludes the rest. */
export function toggleSize(sizes: string[], size: string): string[] {
  if (sizes.includes(size)) return sizes.filter((s) => s !== size);
  if (size === ONE_SIZE) return [ONE_SIZE];
  const rest = sizes.filter((s) => s !== ONE_SIZE);
  const next = [...rest, size];
  // Standard sizes in order (XS to XXL), then anything custom saved earlier.
  return [...ALL_SIZES.filter((s) => next.includes(s)), ...next.filter((s) => !ALL_SIZES.includes(s))];
}

const MAX_PRICE_DIGITS = 10;

/** Keeps only digits from what was typed or pasted, with no leading zeros. */
export function cleanPrice(typed: string): string {
  return typed.replace(/\D/g, "").replace(/^0+(?=\d)/, "").slice(0, MAX_PRICE_DIGITS);
}

/** Shows a price with thousands separators while typing: "45000" → "45,000". */
export function formatPrice(digits: string): string {
  return digits ? Number(digits).toLocaleString("en-US") : "";
}

/** Account numbers are digits only; spaces and dashes from pasting are removed. */
export function cleanAccountNumber(typed: string): string {
  return typed.replace(/\D/g, "").slice(0, 20);
}

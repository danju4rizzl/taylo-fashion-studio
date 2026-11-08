/** Single source of truth for the canonical site origin. */
export const SITE_URL: string = (
  (typeof process !== "undefined" ? process.env?.["SITE_URL"] : undefined) ||
  (import.meta as unknown as { env?: Record<string, string> }).env?.["VITE_SITE_URL"] ||
  "https://www.taylo.shop"
).replace(/\/+$/, "");

export const SITE_HOST = new URL(SITE_URL).host;

export function absoluteUrl(path = "/"): string {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

/** True for the production host, with or without `www`. */
export function isProductionHost(host: string): boolean {
  const bare = (h: string) => h.toLowerCase().replace(/:\d+$/, "").replace(/^www\./, "");
  return bare(host) === bare(SITE_HOST);
}

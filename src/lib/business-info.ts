import { absoluteUrl, SITE_URL } from "./site-url";

/** Business facts used by JSON-LD and llms.txt. Only verified facts belong here. */
export const BUSINESS = {
  name: "Taylo",
  url: SITE_URL,
  logo: absoluteUrl("/talor-logo.png"),
  description:
    "Taylo helps African fashion designers launch an online store in minutes and create AI photoshoots of their designs on models.",
  email: "support@taylo.shop",
  areaServed: "Africa",
  knowsAbout: ["African fashion", "Online fashion stores", "AI fashion photography"],
  inLanguage: "en",
  // TODO: add real social/profile URLs (sameAs), telephone, address and founding year when available.
  sameAs: [] as string[],
} as const;

export const ORGANIZATION_ID = `${SITE_URL}/#organization`;
export const WEBSITE_ID = `${SITE_URL}/#website`;

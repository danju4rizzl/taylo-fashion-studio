import { SITE_HOST, SITE_URL, isProductionHost } from "@/lib/site-url";

// Public IndexNow key; it is also served at /<key>.txt (see public/) and used by scripts/indexnow.mjs.
const INDEXNOW_KEY = "886bf1f1702706beaac208595c512365";

/** Tells IndexNow-enabled engines (Bing, Yandex, ...) about new or changed URLs. Production only, and never throws. */
export async function pingIndexNow(urls: string[]): Promise<{ sent: boolean }> {
  if (!urls.length || !isProductionHost(SITE_HOST)) return { sent: false };
  try {
    const res = await fetch("https://api.indexnow.org/indexnow", {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({ host: SITE_HOST, key: INDEXNOW_KEY, keyLocation: `${SITE_URL}/${INDEXNOW_KEY}.txt`, urlList: urls }),
    });
    return { sent: res.ok };
  } catch (e) {
    console.error("IndexNow ping failed", e);
    return { sent: false };
  }
}

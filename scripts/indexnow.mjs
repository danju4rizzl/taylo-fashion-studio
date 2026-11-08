// Submit sitemap URLs to IndexNow. Usage: npm run indexnow [-- --dry-run]
const SITE = (process.env.SITE_URL || "https://www.taylo.shop").replace(/\/+$/, "");
const KEY = "886bf1f1702706beaac208595c512365";
const host = new URL(SITE).host;
const dry = process.argv.includes("--dry-run");

async function urlsFrom(sitemapUrl) {
  const xml = await (await fetch(sitemapUrl)).text();
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
  if (xml.includes("<sitemapindex")) return (await Promise.all(locs.map(urlsFrom))).flat();
  return locs;
}

const urls = [...new Set(await urlsFrom(`${SITE}/sitemap.xml`))].filter((u) => new URL(u).host === host);
console.log(`${urls.length} URLs on ${host}`);
if (dry) { console.log(urls.join("\n")); process.exit(0); }

for (let i = 0; i < urls.length; i += 10000) {
  const res = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList: urls.slice(i, i + 10000) }),
  });
  console.log(`batch ${i / 10000 + 1}: HTTP ${res.status}`);
  if (!res.ok) process.exit(1);
}

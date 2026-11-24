// IndexNow (Bing, Yandex…) : envoie toutes les adresses du sitemap après une publication.
// Le fichier clé est servi à https://unkado.com/5dd29c4ac86ac51ede4875abf60f1629.txt (apps/web/public). Lancé par .github/workflows/indexnow.yml.
const SITE = process.env.SITE_URL ?? "https://unkado.com";
const KEY = "5dd29c4ac86ac51ede4875abf60f1629";

const xml = await (await fetch(`${SITE}/sitemap.xml`)).text();
const urlList = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).filter((u) => u.startsWith(SITE));
if (!urlList.length) throw new Error("Sitemap vide ou illisible");
const res = await fetch("https://api.indexnow.org/indexnow", {
  method: "POST",
  headers: { "content-type": "application/json; charset=utf-8" },
  body: JSON.stringify({ host: new URL(SITE).host, key: KEY, keyLocation: `${SITE}/${KEY}.txt`, urlList }),
});
console.log(`IndexNow : ${urlList.length} adresses envoyées, réponse ${res.status}`);
// 200 = reçu, 202 = reçu (clé en cours de vérification) ; le reste est une vraie erreur.
if (res.status !== 200 && res.status !== 202) { console.error(await res.text()); process.exit(1); }

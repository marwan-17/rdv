import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { ARTICLES, SITE, sortieArticle } from "@/lib/site/contenu";

/** Clé IndexNow publique : le fichier public/<clé>.txt prouve que le site en est le propriétaire. */
const CLE = "1ec6d0395bd97cbd055587477c5a73c8";

/*
 * Tâche quotidienne (Vercel Cron, voir vercel.json, 6 h UTC = 7 h à Paris en hiver) :
 * 1. rafraîchit le blog, le sitemap, le plan du site et llms.txt pour faire apparaître l'article du jour ;
 * 2. prévient Bing et les autres moteurs IndexNow des articles sortis depuis 48 h.
 * Protégée par CRON_SECRET. ?tout=1 envoie tous les articles déjà sortis (après une mise en ligne).
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ erreur: "FORBIDDEN" }, { status: 401 });

  const maintenant = Date.now();
  const tout = new URL(req.url).searchParams.get("tout") === "1";
  const sortis = ARTICLES.filter((a) => {
    const t = sortieArticle(a).getTime();
    return t <= maintenant && (tout || maintenant - t < 48 * 3600 * 1000);
  });

  for (const chemin of ["/blog", "/sitemap.xml", "/plan-du-site", "/llms.txt", ...sortis.map((a) => `/blog/${a.slug}`)]) revalidatePath(chemin);

  const urlList = [...sortis.map((a) => `${SITE}/blog/${a.slug}`), `${SITE}/blog`, `${SITE}/sitemap.xml`];
  const hote = new URL(SITE).host;
  const reponse = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: hote, key: CLE, keyLocation: `${SITE}/${CLE}.txt`, urlList }),
  }).catch(() => null);

  return NextResponse.json({ articles: sortis.map((a) => a.slug), indexnow: reponse?.status ?? "erreur" });
}

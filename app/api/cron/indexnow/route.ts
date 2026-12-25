import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { SITE } from "@/lib/site/contenu";
import { cheminsAEnvoyer, urlsAEnvoyer } from "@/lib/site/indexnow";

/** Clé IndexNow publique : le fichier public/<clé>.txt prouve que le site en est le propriétaire. */
const CLE = "1ec6d0395bd97cbd055587477c5a73c8";

/*
 * Tâche quotidienne (Vercel Cron, voir vercel.json, 6 h UTC = 7 h à Paris en hiver) :
 * 1. rafraîchit le blog, le sitemap, le plan du site et llms.txt pour faire apparaître l'article du jour ;
 * 2. prévient Bing et les autres moteurs IndexNow des articles et des nouvelles pages (champ enLigneLe).
 * Protégée par CRON_SECRET. ?tout=1 envoie toutes les pages du site (après une grosse mise en ligne).
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ erreur: "FORBIDDEN" }, { status: 401 });

  const chemins = cheminsAEnvoyer(new Date(), new URL(req.url).searchParams.get("tout") === "1");
  const articles = chemins.filter((c) => c.startsWith("/blog/"));
  for (const chemin of ["/blog", "/sitemap.xml", "/plan-du-site", "/llms.txt", ...articles]) revalidatePath(chemin);

  const urlList = urlsAEnvoyer(chemins);
  const hote = new URL(SITE).host;
  const reponse = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: hote, key: CLE, keyLocation: `${SITE}/${CLE}.txt`, urlList }),
  }).catch(() => null);

  return NextResponse.json({ pages: chemins, indexnow: reponse?.status ?? "erreur" });
}

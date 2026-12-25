import { NextResponse } from "next/server";
import { siteUrl } from "@/lib/config";
import { notifierBrouillons } from "@/lib/notifications";

/*
 * Tâche horaire (Vercel Cron, voir vercel.json) : prévient les admins des salons
 * créés depuis plus d'1 h sans paiement, pour les rappeler. Protégée par CRON_SECRET.
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ erreur: "FORBIDDEN" }, { status: 401 });
  const origine = process.env.NEXT_PUBLIC_SITE_URL ? siteUrl() : new URL(req.url).origin;
  return NextResponse.json({ alertes: await notifierBrouillons(origine) });
}

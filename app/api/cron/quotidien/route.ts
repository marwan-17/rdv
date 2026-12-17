import { NextResponse } from "next/server";
import { addDays, parisDay, parisToDate } from "@/lib/time";
import { siteUrl } from "@/lib/config";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { envoyerRappels, notificationsActives, notifierImpaye } from "@/lib/notifications";

/*
 * Tâche quotidienne (Vercel Cron, 16h UTC, voir vercel.json) :
 *  - rappel de la veille aux clients qui ont laissé un e-mail ;
 *  - e-mails d'impayé à J+7 (réservation fermée) et J+30 (page retirée).
 * Protégée par CRON_SECRET (variable Vercel, envoyée par Vercel dans l'en-tête Authorization).
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ erreur: "FORBIDDEN" }, { status: 401 });
  if (!notificationsActives()) return NextResponse.json({ actif: false });
  const origine = process.env.NEXT_PUBLIC_SITE_URL ? siteUrl() : new URL(req.url).origin;
  const demain = addDays(parisDay(new Date()), 1);
  const rappels = await envoyerRappels(origine, { debut: parisToDate(demain, "00:00").toISOString(), fin: parisToDate(addDays(demain, 1), "00:00").toISOString() });

  const { data: impayes } = await supabaseAdmin().from("billing").select("business_id, past_due_since, plan").in("status", ["past_due", "unpaid"]).not("past_due_since", "is", null);
  let relances = 0;
  for (const b of impayes ?? []) {
    const jours = (Date.now() - new Date(b.past_due_since!).getTime()) / 86400000;
    const etape = jours >= 30 ? "j30" : jours >= 7 ? "j7" : null;
    if (!etape) continue;
    await notifierImpaye(b.business_id, etape, `${b.business_id}:${b.past_due_since}`, b.plan === "equipe" ? 2999 : 1999, origine);
    relances++;
  }
  return NextResponse.json({ rappels, relances });
}

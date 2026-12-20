import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { envoyerEmail } from "@/lib/emails/envoi";
import { alerteAdminAbonnement } from "@/lib/emails/modeles";

/** Envoie à l'admin connecté un exemple d'alerte « Nouveau salon abonné », pour vérifier la réception. */
export async function POST(req: Request) {
  const sb = await supabaseServer();
  const { data: estAdmin } = await sb.rpc("is_admin");
  const { data: { user } } = await sb.auth.getUser();
  if (!estAdmin || !user?.email) return NextResponse.json({ erreur: "FORBIDDEN" }, { status: 403 });
  const e = alerteAdminAbonnement({ salon: "Salon de test", offre: "Salon", evt: "nouveau", lienAdmin: `${new URL(req.url).origin}/admin` });
  const envoye = await envoyerEmail(user.email, { ...e, sujet: `[Test] ${e.sujet}` });
  return NextResponse.json({ envoye, a: user.email });
}

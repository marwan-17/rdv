import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { envoyerEmail } from "@/lib/emails/envoi";
import { invitationEquipe } from "@/lib/emails/modeles";

/** Le gérant invite un membre : jeton créé en base, e-mail envoyé si le SMTP est branché, sinon lien à copier. */
export async function POST(req: Request) {
  const { membre, email } = await req.json().catch(() => ({}));
  if (typeof membre !== "string") return NextResponse.json({ erreur: "BAD_REQUEST" }, { status: 400 });
  const sb = await supabaseServer();
  const { data: jeton, error } = await sb.rpc("inviter_membre", { p_member: membre, p_email: typeof email === "string" ? email : null });
  if (error || !jeton) return NextResponse.json({ erreur: error?.message ?? "ERREUR" }, { status: 400 });

  const { data: m } = await sb.from("members").select("first_name, email, business_id, businesses(name, address, city, phone)").eq("id", membre)
    .single<{ first_name: string; email: string; business_id: string; businesses: { name: string; address: string; city: string; phone: string } }>();
  const { data: { user } } = await sb.auth.getUser();
  const { data: gerant } = await sb.from("members").select("first_name").eq("business_id", m?.business_id ?? "").eq("user_id", user?.id ?? "").maybeSingle();
  const lien = `${new URL(req.url).origin}/rejoindre/${jeton}`;
  let envoye = false;
  if (m) {
    envoye = await envoyerEmail(m.email, invitationEquipe({
      salon: { nom: m.businesses.name, adresse: [m.businesses.address, m.businesses.city].filter(Boolean).join(", "), telephone: m.businesses.phone },
      gerant: gerant?.first_name ?? "Votre gérant", prenom: m.first_name, email: m.email, lien,
    }), { repondreA: user?.email });
  }
  return NextResponse.json({ envoye, lien: envoye ? "" : lien });
}

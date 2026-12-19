import { NextResponse } from "next/server";
import { randomInt } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { envoyerEmail } from "@/lib/emails/envoi";
import { codeReservation } from "@/lib/emails/modeles";

/**
 * Première réservation d'un client : on lui envoie un code à 6 chiffres par e-mail.
 * Réponse : { besoin: false } (client déjà connu du salon) ou { besoin: true } (code envoyé),
 * sinon { erreur: CODE } (EMAIL_REQUIRED, INVALID_EMAIL, CODE_TOO_SOON, RATE_LIMITED, BOOKING_CLOSED, ENVOI).
 */
export async function POST(req: Request) {
  const c = await req.json().catch(() => ({}));
  const slug = typeof c.slug === "string" ? c.slug : "";
  const tel = typeof c.telephone === "string" ? c.telephone : "";
  const email = typeof c.email === "string" ? c.email.trim() : "";
  if (!slug || !tel) return NextResponse.json({ erreur: "BAD_REQUEST" }, { status: 400 });

  const sb = supabaseAdmin();
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const { data, error } = await sb.rpc("preparer_code_resa", { p_slug: slug, p_phone: tel, p_email: email, p_code: code });
  if (error) {
    const cle = ["EMAIL_REQUIRED", "INVALID_EMAIL", "INVALID_PHONE", "CODE_TOO_SOON", "RATE_LIMITED", "BOOKING_CLOSED"].find((k) => error.message.includes(k));
    return NextResponse.json({ erreur: cle ?? "ERREUR" }, { status: cle ? 400 : 500 });
  }
  if (data === "inutile") return NextResponse.json({ besoin: false });

  const { data: salon } = await sb.from("businesses").select("name, address, city, phone").eq("slug", slug.toLowerCase()).maybeSingle();
  const envoye = await envoyerEmail(email, codeReservation({
    salon: { nom: salon?.name ?? "", adresse: [salon?.address, salon?.city].filter(Boolean).join(", "), telephone: salon?.phone ?? "" },
    code,
  }));
  if (!envoye) return NextResponse.json({ erreur: "ENVOI" }, { status: 502 });
  return NextResponse.json({ besoin: true });
}

import { NextResponse, after } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { notifierRdv, type Evenement } from "@/lib/notifications";

const PAR_JETON: Evenement[] = ["reservation", "annulation_client", "deplacement_client"];
const PAR_EQUIPE: Evenement[] = ["annulation_salon", "deplacement_salon"];

/** Appelé juste après une action sur un rendez-vous : envoie les e-mails qui vont avec (une seule fois). */
export async function POST(req: Request) {
  const corps = await req.json().catch(() => ({}));
  const evt = corps.evenement as Evenement;
  const origine = new URL(req.url).origin;
  const ancien = typeof corps.ancien === "string" ? corps.ancien : undefined;
  if (PAR_JETON.includes(evt) && typeof corps.token === "string" && corps.token.length >= 32) {
    after(() => notifierRdv(evt, { token: corps.token }, origine, ancien));
    return NextResponse.json({ ok: true });
  }
  if (PAR_EQUIPE.includes(evt) && typeof corps.id === "string") {
    // L'équipe ne peut notifier que des rendez-vous qu'elle voit (droits Supabase).
    const sb = await supabaseServer();
    const { data } = await sb.from("appointments").select("id").eq("id", corps.id).maybeSingle();
    if (!data) return NextResponse.json({ erreur: "NOT_FOUND" }, { status: 404 });
    after(() => notifierRdv(evt, { id: corps.id }, origine, ancien));
    return NextResponse.json({ ok: true });
  }
  return NextResponse.json({ erreur: "BAD_REQUEST" }, { status: 400 });
}

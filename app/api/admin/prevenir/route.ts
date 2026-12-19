import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { envoyerEmail } from "@/lib/emails/envoi";
import { modificationsAdmin } from "@/lib/emails/modeles";

const LIBELLES: Record<string, string> = {
  businesses: "Infos du salon", members: "Équipe", member_hours: "Horaires", services: "Prestations", absences: "Fermetures et absences", appointments: "Rendez-vous",
};
const OPS: Record<string, string> = { insert: "ajout", update: "modification", delete: "suppression" };

/** Fin d'une intervention admin : e-mail au gérant avec la liste des changements non encore signalés. */
export async function POST(req: Request) {
  const { id } = await req.json().catch(() => ({}));
  const sb = await supabaseServer();
  const { data: estAdmin } = await sb.rpc("is_admin");
  if (!estAdmin || typeof id !== "string") return NextResponse.json({ erreur: "FORBIDDEN" }, { status: 403 });
  const admin = supabaseAdmin();
  const { data: journal } = await admin.from("audit_log").select("id, action, details").eq("business_id", id).like("action", "admin.%").eq("signale", false).order("created_at");
  const lignes = [...new Set((journal ?? []).map((j) => {
    const [, table, op] = j.action.split(".");
    const titre = (j.details as { titre?: string })?.titre;
    return `${LIBELLES[table] ?? table} : ${OPS[op] ?? op}${titre ? ` (${titre})` : ""}`;
  }))];
  if (lignes.length === 0) return NextResponse.json({ envoye: false, lignes: 0 });
  const { data: b } = await admin.from("businesses").select("name, address, city, phone").eq("id", id).single();
  const { data: o } = await admin.from("members").select("email").eq("business_id", id).eq("role", "owner").eq("active", true).limit(1).maybeSingle();
  const envoye = o?.email ? await envoyerEmail(o.email, modificationsAdmin({
    salon: { nom: b!.name, adresse: [b!.address, b!.city].filter(Boolean).join(", "), telephone: b!.phone },
    lignes: lignes.slice(0, 30), lienEspace: `${new URL(req.url).origin}/espace`,
  })) : false;
  if (envoye) await admin.from("audit_log").update({ signale: true }).in("id", (journal ?? []).map((j) => j.id));
  return NextResponse.json({ envoye, lignes: lignes.length });
}

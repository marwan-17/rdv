import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { pousser, pushActif } from "@/lib/push";

/*
 * Notification personnalisée envoyée par un admin aux salons (appli iPhone).
 * Corps : { titre, texte, lien?, salons: "tous" | string[], qui: "gerants" | "equipe", test?: boolean, compter?: boolean }
 * test : seulement les téléphones de l'admin connecté. compter : renvoie le nombre de téléphones visés sans rien envoyer.
 * Les salons peuvent couper ces messages (interrupteur « Conseils et nouveautés »).
 */
export async function POST(req: Request) {
  const sb = await supabaseServer();
  const { data: estAdmin } = await sb.rpc("is_admin");
  const { data: moi } = await sb.auth.getUser();
  if (!estAdmin || !moi.user) return NextResponse.json({ erreur: "FORBIDDEN" }, { status: 403 });
  const c = await req.json().catch(() => ({}));
  const titre = String(c.titre ?? "").trim().slice(0, 80);
  const texte = String(c.texte ?? "").trim().slice(0, 300);
  const lien = typeof c.lien === "string" && c.lien.startsWith("/espace") ? c.lien : "/espace";
  if (!c.compter && (!titre || !texte)) return NextResponse.json({ erreur: "Titre et message obligatoires." }, { status: 400 });
  if (!pushActif()) return NextResponse.json({ erreur: "Notifications non configurées (APNS_KEY / APNS_KEY_ID)." }, { status: 500 });
  const admin = supabaseAdmin();

  let comptes: string[];
  if (c.test) comptes = [moi.user.id];
  else {
    let q = admin.from("members").select("user_id, role, business_id").eq("active", true).not("user_id", "is", null);
    if (c.qui !== "equipe") q = q.eq("role", "owner");
    if (Array.isArray(c.salons)) q = q.in("business_id", c.salons.filter((x: unknown) => typeof x === "string").slice(0, 500));
    else if (c.salons !== "tous") return NextResponse.json({ erreur: "Choisissez les salons." }, { status: 400 });
    const { data } = await q;
    comptes = [...new Set((data ?? []).map((m) => m.user_id as string))];
  }

  if (c.compter) {
    if (!comptes.length) return NextResponse.json({ telephones: 0 });
    const { data } = await admin.from("push_tokens").select("token, prefs").in("user_id", comptes);
    return NextResponse.json({ telephones: (data ?? []).filter((l) => (l.prefs as Record<string, boolean>)?.infos !== false).length });
  }

  // Un test arrive même si l'admin a coupé « Conseils et nouveautés » sur son téléphone.
  const touches = await pousser(comptes, c.test ? null : "infos", { titre, texte, lien });
  if (!c.test) await admin.from("audit_log").insert({
    actor_id: moi.user.id, action: "admin.push",
    details: { titre, texte, lien, qui: c.qui === "equipe" ? "equipe" : "gerants", salons: Array.isArray(c.salons) ? c.salons.length : "tous", comptes: comptes.length, telephones: touches },
  });
  return NextResponse.json({ ok: true, telephones: touches });
}

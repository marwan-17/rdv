import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { stripe, stripeActif } from "@/lib/stripe";

/**
 * Suppression définitive du compte de la personne connectée (bouton « Supprimer mon compte »,
 * exigé par Apple pour l'appli mobile).
 * - Gérant : abonnement Stripe arrêté tout de suite, salon supprimé (tout part en cascade :
 *   membres, prestations, clients, rendez-vous, photos référencées), puis le compte.
 * - Membre de l'équipe : seul le compte est supprimé ; sa fiche reste dans le salon (user_id → null).
 * Les factures restent chez Stripe (obligation comptable).
 */
export async function POST() {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return NextResponse.json({ erreur: "NON_CONNECTE" }, { status: 401 });
  const admin = supabaseAdmin();

  const { data: salons } = await admin.from("members").select("business_id").eq("user_id", user.id).eq("role", "owner");
  for (const { business_id } of salons ?? []) {
    // Un autre gérant actif sur ce salon ? Alors on ne supprime pas le salon, seulement ce compte.
    const { count } = await admin.from("members").select("id", { count: "exact", head: true })
      .eq("business_id", business_id).eq("role", "owner").eq("active", true).neq("user_id", user.id).not("user_id", "is", null);
    if (count) continue;
    const { data: bi } = await admin.from("billing").select("stripe_subscription_id, status").eq("business_id", business_id).maybeSingle();
    if (bi?.stripe_subscription_id && stripeActif() && !["canceled", "none"].includes(bi.status)) {
      try {
        await stripe(`subscriptions/${bi.stripe_subscription_id}`, undefined, "DELETE");
      } catch (e) {
        console.error("suppression compte : arrêt de l'abonnement", e);
        return NextResponse.json({ erreur: "STRIPE" }, { status: 502 });
      }
    }
    const { error } = await admin.from("businesses").delete().eq("id", business_id);
    if (error) {
      console.error("suppression compte : salon", error.message);
      return NextResponse.json({ erreur: "SALON" }, { status: 500 });
    }
  }

  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) {
    console.error("suppression compte : utilisateur", error.message);
    return NextResponse.json({ erreur: "COMPTE" }, { status: 500 });
  }
  await sb.auth.signOut().catch(() => undefined);
  await admin.from("audit_log").insert({ actor_id: null, action: "compte.supprime", details: { salons: (salons ?? []).map((s) => s.business_id) } }).then(() => undefined, () => undefined);
  return NextResponse.json({ ok: true });
}

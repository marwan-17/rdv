import { supabaseServer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { notifierAdminAbonnement, notifierChangementOffre } from "@/lib/notifications";
import { finDePeriode, planDuPrix, planPour, prixPour, stripe, type Abonnement } from "@/lib/stripe";

export type Billing = {
  business_id: string; stripe_customer_id: string | null; stripe_subscription_id: string | null;
  plan: "salon" | "equipe" | null; status: string; current_period_end: string | null; past_due_since: string | null;
};

/** Salon du gérant connecté (ou null si la personne n'est pas gérante). */
export async function salonDuGerant() {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return null;
  const { data: m } = await sb.from("members").select("business_id, businesses(id, name, slug, status, email)")
    .eq("user_id", user.id).eq("role", "owner").eq("active", true).limit(1).maybeSingle();
  const b = m?.businesses as unknown as { id: string; name: string; slug: string; status: string; email: string } | undefined;
  if (!b) return null;
  return { sb, user, salon: b };
}

export async function lireBilling(businessId: string): Promise<Billing | null> {
  const { data } = await supabaseAdmin().from("billing").select("*").eq("business_id", businessId).maybeSingle<Billing>();
  return data ?? null;
}

/** Recopie l'état d'un abonnement Stripe dans la table billing (et publie le salon au premier paiement). */
export async function enregistrerAbonnement(s: Abonnement, businessId?: string) {
  const admin = supabaseAdmin();
  let b = businessId ?? s.metadata?.business_id;
  if (!b) {
    const { data } = await admin.from("billing").select("business_id").eq("stripe_subscription_id", s.id).maybeSingle();
    b = data?.business_id;
  }
  if (!b) return;
  // Salon supprimé avec le compte du gérant (/api/compte/supprimer) : rien à recopier.
  const { data: existe } = await admin.from("businesses").select("id").eq("id", b).maybeSingle();
  if (!existe) return;
  const avant = await lireBilling(b);
  const impaye = s.status === "past_due" || s.status === "unpaid";
  const ligne = {
    business_id: b, stripe_customer_id: s.customer, stripe_subscription_id: s.id,
    plan: planDuPrix(s.items?.data?.[0]?.price?.id) ?? avant?.plan ?? null,
    status: avant?.status === "offert" ? "offert" : s.status,
    current_period_end: finDePeriode(s),
    past_due_since: impaye ? (avant?.past_due_since ?? new Date().toISOString()) : null,
    updated_at: new Date().toISOString(),
  };
  await admin.from("billing").upsert(ligne);
  if (s.status === "active" || s.status === "trialing") {
    const { data: pub } = await admin.from("businesses").update({ status: "published" }).eq("id", b).eq("status", "draft").select("id");
    if (pub?.length) await admin.from("audit_log").insert({ business_id: b, action: "business.published", details: { via: "stripe" } });
  }
  if (avant?.status !== ligne.status) {
    await admin.from("audit_log").insert({ business_id: b, action: "billing.status", details: { de: avant?.status ?? null, vers: ligne.status } });
  }
  await alerterAdmins(b, s, avant?.status ?? null, ligne.status, ligne.plan, ligne.current_period_end);
}

/** E-mail aux admins : nouvel abonné, résiliation programmée, fin d'abonnement, impayé définitif. */
async function alerterAdmins(b: string, s: Abonnement, de: string | null, vers: string, plan: Billing["plan"], fin: string | null) {
  if (vers === "offert") return;
  try {
    const dejaActif = de === "active" || de === "trialing" || de === "past_due" || de === "unpaid";
    if ((vers === "active" || vers === "trialing") && !dejaActif) await notifierAdminAbonnement(b, "nouveau", s.id, plan);
    if (vers === "canceled" && de !== "canceled") await notifierAdminAbonnement(b, "resilie", s.id, plan);
    if (vers === "unpaid" && de !== "unpaid") await notifierAdminAbonnement(b, "impaye", `${s.id}:${fin ?? ""}`, plan);
    if (s.cancel_at_period_end && vers !== "canceled") await notifierAdminAbonnement(b, "resiliation_prevue", `${s.id}:${fin ?? ""}`, plan, fin);
  } catch (e) {
    console.error("alerte admin abonnement", e); // ne bloque jamais le webhook
  }
}

/**
 * Bon prix selon la taille de l'équipe : passe de Salon à Équipe (ou l'inverse) au prorata.
 * Renvoie le plan en place, ou null s'il n'y a pas d'abonnement Stripe actif.
 */
export async function synchroniserOffre(businessId: string, origine?: string) {
  const bi = await lireBilling(businessId);
  if (!bi?.stripe_subscription_id || bi.status === "offert" || bi.status === "canceled") return null;
  const { data: n } = await supabaseAdmin().rpc("nb_membres_factures", { b: businessId });
  const voulu = planPour(Number(n ?? 1));
  const s = await stripe<Abonnement>(`subscriptions/${bi.stripe_subscription_id}`);
  const item = s.items.data[0];
  if (planDuPrix(item.price.id) === voulu) return { plan: voulu, change: false };
  const maj = await stripe<Abonnement>(`subscriptions/${s.id}`, {
    items: { 0: { id: item.id, price: prixPour(voulu) } },
    proration_behavior: "create_prorations",
  });
  await enregistrerAbonnement(maj, businessId);
  await supabaseAdmin().from("audit_log").insert({ business_id: businessId, action: "billing.plan", details: { vers: voulu, membres: n } });
  if (origine) await notifierChangementOffre(businessId, voulu, Number(n ?? 1), origine);
  return { plan: voulu, change: true };
}

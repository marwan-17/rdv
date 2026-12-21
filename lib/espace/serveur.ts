import { supabaseServer } from "@/lib/supabase/server";
import { EMAIL_DEMO } from "@/lib/appli";
import type { Contexte, Membre, Prestation, Salon } from "./types";

const COLONNES_SALON = "id, slug, name, trade, address, postal_code, city, phone, photos, socials, google_review_url, min_notice_minutes, booking_days, cancel_notice_minutes, options, status";
const COLONNES_MEMBRE = "id, first_name, role, slug, email, invite_status, bookable, active, custom_hours, user_id, position, business_id";

/**
 * Contexte de l'espace pour la personne connectée.
 * null = pas de salon (ou salon du gérant pas encore publié) : direction la mise en place.
 */
export async function chargerContexte(adminBusinessId?: string): Promise<Contexte | null> {
  const sb = await supabaseServer();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return null;
  let moi: (Membre & { business_id: string }) | undefined;
  if (adminBusinessId) {
    // Mode admin : on ouvre l'espace du gérant de ce salon (les droits admin passent par is_owner()).
    const { data: estAdmin } = await sb.rpc("is_admin");
    if (!estAdmin) return null;
    const { data } = await sb.from("members").select(COLONNES_MEMBRE).eq("business_id", adminBusinessId).eq("role", "owner").eq("active", true)
      .limit(1).returns<(Membre & { business_id: string })[]>();
    moi = data?.[0];
  } else {
    const { data: liens } = await sb.from("members").select(COLONNES_MEMBRE).eq("user_id", user.id).eq("active", true)
      .returns<(Membre & { business_id: string })[]>();
    moi = (liens ?? []).sort((a, b) => (a.role === "owner" ? -1 : 0) - (b.role === "owner" ? -1 : 0))[0];
  }
  if (!moi) return null;
  const [{ data: salon }, { data: membres }, { data: prestations }, { data: abonnement }] = await Promise.all([
    sb.from("businesses").select(COLONNES_SALON).eq("id", moi.business_id).single<Salon>(),
    sb.from("members").select(COLONNES_MEMBRE).eq("business_id", moi.business_id).eq("active", true).order("position").returns<Membre[]>(),
    sb.from("services").select("id, title, duration_min, price_cents, position, active, service_members(member_id)").eq("business_id", moi.business_id).eq("active", true).order("position")
      .returns<(Prestation & { service_members?: { member_id: string }[] })[]>(),
    moi.role === "owner"
      ? sb.from("billing").select("plan, status, current_period_end").eq("business_id", moi.business_id).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  if (!salon) return null;
  if (!adminBusinessId && moi.role === "owner" && salon.status === "draft" && user.email !== EMAIL_DEMO) return null; // salon de démo Apple : jamais publié
  // Horaires du salon (pour les résumés) : enregistrés ou déduits.
  if (!salon.options?.hours) {
    const { data: h } = await sb.rpc("horaires_salon", { b: salon.id });
    salon.options = { ...(salon.options ?? {}), hours: h ?? [] };
  }
  const etat = moi.role === "owner" ? (await sb.rpc("etat_abonnement", { b: salon.id })).data as string | null : null;
  return {
    salon,
    moi,
    gerant: moi.role === "owner",
    membres: membres ?? [moi],
    prestations: (prestations ?? []).map(({ service_members, ...p }) => ({ ...p, membres: (service_members ?? []).map((x) => x.member_id) })),
    abonnement: moi.role === "owner" ? { plan: null, status: "none", current_period_end: null, ...(abonnement ?? {}), etat: (etat ?? "ferme") as "ok" } : null,
  };
}

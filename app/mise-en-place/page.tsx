import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { siteUrl } from "@/lib/config";
import { MiseEnPlace, type SalonCree } from "./MiseEnPlace";

export const metadata: Metadata = { title: "Mise en place", robots: { index: false } };
export const dynamic = "force-dynamic";

// Inscription du gérant après la connexion : métier, fiche, horaires, prestations, équipe, aperçu, publication.
// Un salon déjà publié renvoie vers l'espace ; un salon créé mais pas publié reprend à l'aperçu.
export default async function Page({ searchParams }: { searchParams: Promise<{ paiement?: string }> }) {
  const { paiement } = await searchParams;
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/connexion");

  const { data: lien } = await supabase
    .from("members")
    .select("business_id, role, businesses(id, slug, name, trade, address, postal_code, city, phone, photos, status)")
    .eq("user_id", user.id)
    .eq("role", "owner")
    .limit(1)
    .maybeSingle();

  type B = { id: string; slug: string; name: string; trade: string; address: string; postal_code: string; city: string; phone: string; photos: string[]; status: string };
  const b = (lien?.businesses ?? null) as unknown as B | null;
  if (b?.status === "published" && paiement !== "ok") redirect("/espace");

  let salon: SalonCree | null = null;
  if (b) {
    const [{ data: services }, { data: heures }] = await Promise.all([
      supabase.from("services").select("id, title, duration_min, price_cents").eq("business_id", b.id).eq("active", true).order("position"),
      supabase.from("member_hours").select("weekday, starts, ends, members!inner(business_id, position)").eq("members.business_id", b.id),
    ]);
    // Horaires du salon = ceux du premier membre (identiques à la création).
    const premier = (heures ?? []) as unknown as { weekday: number; starts: string; ends: string; members: { position: number } }[];
    const pos = Math.min(...premier.map((h) => h.members.position), 99);
    salon = {
      id: b.id, slug: b.slug, nom: b.name, trade: b.trade, adresse: b.address, ville: b.city, telephone: b.phone, photos: b.photos,
      prestations: services ?? [],
      heures: premier.filter((h) => h.members.position === pos).map(({ weekday, starts, ends }) => ({ weekday, starts, ends })),
    };
  }

  const prenom = (user.user_metadata?.full_name as string | undefined)?.split(" ")[0]
    ?? (user.user_metadata?.name as string | undefined)?.split(" ")[0]
    ?? "";
  const etat = paiement === "ok" && b ? (b.status === "published" ? "publie" : "attente") : undefined;
  return <MiseEnPlace salonCree={salon} prenomCompte={prenom} site={siteUrl()} paiement={etat} />;
}

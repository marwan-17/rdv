import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { GestionRdv, type RdvClient } from "./GestionRdv";
import { tServeur } from "@/lib/i18n/serveur";
import { estLangue } from "@/lib/i18n";
import { FournisseurLangue } from "@/components/i18n/Langue";

export const dynamic = "force-dynamic";
export async function generateMetadata(): Promise<Metadata> {
  const { t } = await tServeur();
  return { title: t("Votre rendez-vous"), robots: { index: false, follow: false }, referrer: "no-referrer" };
}

// Lien personnel du client (dans l'e-mail) : voir, déplacer ou annuler son rendez-vous, sans compte.
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[a-f0-9]{32,64}$/.test(token)) notFound();
  const supabase = await supabaseServer();
  const { data } = await supabase.rpc("rdv_client", { p_token: token });
  if (!data) notFound();
  const rdv = data as RdvClient;
  // Membres qui font cette prestation (pour « changer d'horaire »).
  const { data: salon } = await supabase.rpc("salon_public", { p_slug: rdv.salon.slug });
  const membres = ((salon as { members?: { id: string; first_name: string; services: string[] }[] } | null)?.members ?? [])
    .filter((m) => !rdv.service_id || m.services.includes(rdv.service_id))
    .map(({ id, first_name }) => ({ id, first_name }));
  const lg = (salon as { langue?: string } | null)?.langue;
  const { langue } = await tServeur(estLangue(lg) ? lg : undefined);
  return <FournisseurLangue langue={langue}><GestionRdv token={token} rdvInitial={rdv} membres={membres} /></FournisseurLangue>;
}

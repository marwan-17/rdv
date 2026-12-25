import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { Reservation, type SalonData } from "../Reservation";
import { tServeur } from "@/lib/i18n/serveur";
import { estLangue } from "@/lib/i18n";
import { FournisseurLangue } from "@/components/i18n/Langue";

export const dynamic = "force-dynamic";

async function charger(slug: string, membre: string) {
  if (!/^[a-z0-9-]{3,60}$/.test(slug) || !/^[a-z0-9-]{1,40}$/.test(membre)) return null;
  const supabase = await supabaseServer();
  const { data } = await supabase.rpc("salon_public", { p_slug: slug });
  const salon = data as SalonData | null;
  const m = salon?.members.find((x) => x.slug === membre);
  return salon && m ? { salon, m } : null;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string; membre: string }> }): Promise<Metadata> {
  const { slug, membre } = await params;
  const r = await charger(slug, membre);
  const { t } = await tServeur(estLangue(r?.salon.langue) ? r?.salon.langue : undefined);
  if (!r) return { title: t("Page introuvable"), robots: { index: false } };
  return { title: `${r.m.first_name} · ${r.salon.name}`, description: t("Prenez rendez-vous avec {prenom} chez {nom}.", { prenom: r.m.first_name, nom: r.salon.name }), alternates: { canonical: `/${slug}` } };
}

// Lien perso d'un barbier : même page que le salon, avec lui présélectionné.
export default async function PageMembre({ params }: { params: Promise<{ slug: string; membre: string }> }) {
  const { slug, membre } = await params;
  const r = await charger(slug, membre);
  if (!r) notFound();
  const { langue } = await tServeur(estLangue(r.salon.langue) ? r.salon.langue : undefined);
  return <FournisseurLangue langue={langue}><Reservation salon={r.salon} membreSlug={membre} /></FournisseurLangue>;
}

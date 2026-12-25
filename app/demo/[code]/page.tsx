import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { supabaseServer } from "@/lib/supabase/server";
import { CODE_BROUILLON, exemples, salonDepuisBrouillon, type Brouillon } from "@/lib/brouillons";
import { EDITEUR } from "@/lib/legal";
import { FournisseurLangue } from "@/components/i18n/Langue";
import { Reservation } from "@/app/[slug]/Reservation";

export const dynamic = "force-dynamic";

const charger = cache(async (code: string): Promise<Brouillon | null> => {
  if (!CODE_BROUILLON.test(code)) return null;
  const { data } = await (await supabaseServer()).rpc("brouillon_public", { p_code: code });
  return (data as Brouillon | null) ?? null;
});

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }): Promise<Metadata> {
  const b = await charger((await params).code);
  const robots = { index: false, follow: false };
  if (!b) return { title: "Page introuvable", robots };
  const title = `${b.nom} · brouillon de page`;
  const description = "Un exemple de page de réservation, préparé pour ce salon. Rien n'est publié.";
  return { title, description, robots, openGraph: { title, description } };
}

/** Page en brouillon envoyée à un salon pour qu'il voie le résultat avant de s'inscrire. */
export default async function PageBrouillon({ params }: { params: Promise<{ code: string }> }) {
  const b = await charger((await params).code);
  if (!b) notFound();
  const retrait = `mailto:${EDITEUR.email}?subject=${encodeURIComponent(`Retirer le brouillon ${b.nom}`)}`;
  return (
    <FournisseurLangue langue="fr">
      <div className="page-brouillon">
        <aside className="bandeau-brouillon">
          <p><strong>Brouillon préparé pour {b.nom}.</strong> Essayez de réserver comme un client : rien n&apos;est publié ni enregistré. {exemples(b)}</p>
          <p className="liens"><a href="https://ig.me/m/go.rdv">Écrire à Marwan</a><a href={retrait}>Retirer cette page</a></p>
        </aside>
        <Reservation salon={salonDepuisBrouillon(b)} demo brouillon />
      </div>
    </FournisseurLangue>
  );
}

import type { Metadata } from "next";
import { DemoEspace } from "./DemoEspace";
import { dansAppli } from "@/lib/appli-serveur";

export const metadata: Metadata = { title: "Démo · espace gérant", robots: { index: false } };

/** Démo de l'espace sans base de données. ?qui=barbier pour l'espace d'un barbier invité. */
export default async function Demo({ params, searchParams }: { params: Promise<{ chemin?: string[] }>; searchParams: Promise<{ qui?: string }> }) {
  const { chemin = [] } = await params;
  const { qui } = await searchParams;
  return <DemoEspace chemin={chemin} barbier={qui === "barbier"} appli={await dansAppli()} />;
}

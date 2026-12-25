import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { chargerContexte } from "@/lib/espace/serveur";
import { EspaceApp } from "@/components/espace/EspaceApp";
import { dansAppli } from "@/lib/appli-serveur";
import { AppliSansSalon } from "@/components/compte/AppliSansSalon";

export const metadata: Metadata = { title: "Mon espace", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function Espace({ params }: { params: Promise<{ chemin?: string[] }> }) {
  const { chemin = [] } = await params;
  const [ctx, appli] = await Promise.all([chargerContexte(), dansAppli()]);
  // Pas encore de salon, ou salon créé mais pas publié : on (re)part à la mise en place.
  // Dans l'appli mobile, l'inscription ne se fait pas : on renvoie vers le site, sans lien.
  if (!ctx) {
    if (appli) return <AppliSansSalon />;
    redirect("/mise-en-place");
  }
  return <EspaceApp initial={ctx} base="/espace" chemin={chemin} appli={appli} />;
}

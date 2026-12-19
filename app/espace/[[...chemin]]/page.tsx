import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { chargerContexte } from "@/lib/espace/serveur";
import { EspaceApp } from "@/components/espace/EspaceApp";

export const metadata: Metadata = { title: "Mon espace", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function Espace({ params }: { params: Promise<{ chemin?: string[] }> }) {
  const { chemin = [] } = await params;
  const ctx = await chargerContexte();
  // Pas encore de salon, ou salon créé mais pas publié : on (re)part à la mise en place.
  if (!ctx) redirect("/mise-en-place");
  return <EspaceApp initial={ctx} base="/espace" chemin={chemin} />;
}

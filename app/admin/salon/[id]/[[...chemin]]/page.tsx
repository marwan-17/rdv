import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { chargerContexte } from "@/lib/espace/serveur";
import { EspaceApp } from "@/components/espace/EspaceApp";
import { BandeauAdmin } from "./BandeauAdmin";

export const metadata: Metadata = { title: "Admin · espace d'un salon", robots: { index: false } };
export const dynamic = "force-dynamic";

/** « Ouvrir son espace » : l'admin voit et modifie l'espace du gérant ; chaque modification est notée. */
export default async function EspaceAdmin({ params }: { params: Promise<{ id: string; chemin?: string[] }> }) {
  const { id, chemin = [] } = await params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const ctx = await chargerContexte(id);
  if (!ctx) notFound();
  return <EspaceApp initial={ctx} base={`/admin/salon/${id}`} chemin={chemin} bandeau={<BandeauAdmin id={id} nom={ctx.salon.name} />} />;
}

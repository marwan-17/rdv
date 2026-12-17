"use client";
import type { ReactNode } from "react";
import { BarreOnglets, MenuLateral, type Onglet } from "@/components/ui/Navigation";
import { useEspace } from "./Contexte";

export type Vue = "accueil" | "agenda" | "clients" | "page" | "reglages";

/** Cadre de l'espace : menu latéral blanc sur ordinateur, barre d'onglets noire sur téléphone. */
export function Cadre({ vue, children, sousPage = false }: { vue: Vue; children: ReactNode; sousPage?: boolean }) {
  const { ctx, lien, demo } = useEspace();
  const onglets: (Onglet & { vue: Vue; ordiSeul?: boolean })[] = [
    { vue: "accueil", href: lien(), label: "Accueil", icone: "accueil" },
    { vue: "agenda", href: lien("agenda"), label: "Agenda", icone: "agenda" },
    ...(ctx.gerant ? [{ vue: "clients" as Vue, href: lien("clients"), label: "Clients", icone: "clients" as const, ordiSeul: true }] : []),
    { vue: "page", href: lien("page"), label: "Ma page", icone: "page" },
    { vue: "reglages", href: lien("reglages"), label: "Réglages", icone: "reglages" },
  ];
  const actif = onglets.find((o) => o.vue === vue)?.href ?? "";
  return (
    <div className="espace">
      <div className="ordi-seul">
        <MenuLateral onglets={onglets} actif={actif} marque={
          <div className="pile serree" style={{ gap: 2 }}>
            <span className="titre-s">{ctx.salon.name}</span>
            <span className="legende">{ctx.gerant ? "Gérant" : ctx.moi.first_name}{demo ? " · démo" : ""}</span>
          </div>
        } />
      </div>
      <main className={`espace-contenu${sousPage ? " sous-page" : ""}`}>{children}</main>
      <div className={sousPage ? "ordi-seul" : "mobile-seul"} hidden={sousPage || undefined}>
        <BarreOnglets onglets={onglets.filter((o) => !o.ordiSeul)} actif={actif} />
      </div>
    </div>
  );
}

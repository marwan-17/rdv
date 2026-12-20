"use client";
import type { ReactNode } from "react";
import { BarreOnglets, MenuLateral, type Onglet } from "@/components/ui/Navigation";
import { useEspace } from "./Contexte";
import { Logo } from "@/components/ui/Logo";
import { Icone } from "@/components/ui/Icone";
import { t } from "@/lib/i18n";

export type Vue = "accueil" | "agenda" | "clients" | "page" | "reglages";

/** Cadre de l'espace : menu latéral blanc sur ordinateur, barre d'onglets noire sur téléphone. */
export function Cadre({ vue, children, sousPage = false, cle }: { vue: Vue; children: ReactNode; sousPage?: boolean; cle?: string }) {
  const { ctx, lien, demo } = useEspace();
  const onglets: (Onglet & { vue: Vue; ordiSeul?: boolean })[] = [
    { vue: "accueil", href: lien(), label: t("Accueil"), icone: "accueil" },
    { vue: "agenda", href: lien("agenda"), label: t("Agenda"), icone: "agenda" },
    ...(ctx.gerant ? [{ vue: "clients" as Vue, href: lien("clients"), label: t("Clients"), icone: "clients" as const, ordiSeul: true }] : []),
    { vue: "page", href: lien("page"), label: t("Ma page"), icone: "page" },
    { vue: "reglages", href: lien("reglages"), label: t("Réglages"), icone: "reglages" },
  ];
  const actif = onglets.find((o) => o.vue === vue)?.href ?? "";
  return (
    <div className="espace">
      <div className="ordi-seul">
        <MenuLateral onglets={onglets} actif={actif} marque={<span className="es-marque"><Logo taille={26} /></span>} bas={
          <div className="es-menu-bas">
            <a className="es-nouveau" href={`${lien("agenda")}#planifier`} onClick={(e) => {
              if (vue === "accueil" || vue === "agenda") { e.preventDefault(); window.dispatchEvent(new Event("espace:planifier")); }
            }}><Icone nom="plus" />{t("Nouveau rendez-vous")}</a>
            <a className="es-salon-carte" href={`/${ctx.salon.slug}${!ctx.gerant && ctx.moi.slug ? `/${ctx.moi.slug}` : ""}`} target="_blank" rel="noreferrer">
              {ctx.salon.photos[0] ? <img src={ctx.salon.photos[0]} alt="" /> : <span className="vide">{ctx.salon.name[0]}</span>}
              <span><b>{ctx.salon.name}</b><small>{(process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/^https?:\/\//, "") || "go-rdv.app"}/{ctx.salon.slug}{demo ? ` · ${t("démo")}` : ""}</small></span>
            </a>
          </div>
        } />
      </div>
      <main className={`espace-contenu${sousPage ? " sous-page" : ""}`}><div key={cle ?? vue} className="trans-vue">{children}</div></main>
      {sousPage ? null : (
        <div className="mobile-seul">
          <BarreOnglets onglets={onglets.filter((o) => !o.ordiSeul)} actif={actif} />
        </div>
      )}
    </div>
  );
}

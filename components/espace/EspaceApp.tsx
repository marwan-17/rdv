"use client";
import type { ReactNode } from "react";
import type { Contexte } from "@/lib/espace/types";
import { EspaceProvider } from "./Contexte";
import { Cadre, type Vue } from "./Cadre";
import { Accueil } from "./Accueil";
import { Agenda } from "./Agenda";
import { Clients } from "./Clients";
import { MaPage } from "./MaPage";
import { Reglages, SECTIONS, type Section } from "./Reglages";

/** Espace du gérant ou du barbier : une seule appli, la vue vient de l'adresse. */
export function EspaceApp({ initial, demo = false, base, suffixe = "", chemin, bandeau }: {
  initial: Contexte; demo?: boolean; base: string; suffixe?: string; chemin: string[]; bandeau?: ReactNode;
}) {
  const [premier, section, sous] = chemin;
  const vue: Vue = premier === "agenda" ? "agenda" : premier === "clients" && initial.gerant ? "clients"
    : premier === "page" ? "page" : premier === "reglages" ? "reglages" : "accueil";
  const sec = SECTIONS.includes(section as Section) ? (section as Section) : null;
  return (
    <EspaceProvider initial={initial} demo={demo} base={base} suffixe={suffixe}>
      {bandeau}
      <Cadre vue={vue} sousPage={vue === "reglages" && Boolean(sec)}>
        {vue === "accueil" ? <Accueil /> : null}
        {vue === "agenda" ? <Agenda /> : null}
        {vue === "clients" ? <Clients /> : null}
        {vue === "page" ? <MaPage /> : null}
        {vue === "reglages" ? <Reglages section={sec} sousSection={sous} /> : null}
      </Cadre>
    </EspaceProvider>
  );
}

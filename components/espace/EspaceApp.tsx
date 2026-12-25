"use client";
import { useEffect, useState, type ReactNode } from "react";
import type { Contexte } from "@/lib/espace/types";
import { EspaceProvider } from "./Contexte";
import { Cadre, type Vue } from "./Cadre";
import { Accueil } from "./Accueil";
import { Agenda } from "./Agenda";
import { Clients } from "./Clients";
import { MaPage } from "./MaPage";
import { Reglages, SECTIONS, type Section } from "./Reglages";
import { usePushAppli } from "./PushAppli";

/** Espace du gérant ou du barbier : une seule appli, la vue vient de l'adresse. */
export function EspaceApp({ initial, demo = false, base, suffixe = "", chemin, bandeau, appli = false }: {
  initial: Contexte; demo?: boolean; base: string; suffixe?: string; chemin: string[]; bandeau?: ReactNode; appli?: boolean;
}) {
  // Navigation instantanée : les liens internes changent la vue sans recharger la page
  // (avant, chaque onglet rechargeait tout depuis le serveur, d'où la barre d'onglets peu fluide).
  const [ch, setCh] = useState(chemin);
  useEffect(() => {
    const lire = (p: string) => p.slice(base.length).split("/").filter(Boolean).map(decodeURIComponent);
    const surRetour = () => setCh(lire(window.location.pathname));
    const surClic = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a");
      if (!a || !a.href || a.target || a.hasAttribute("download")) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin || !(url.pathname === base || url.pathname.startsWith(`${base}/`))) return;
      e.preventDefault();
      const memeVue = url.pathname === window.location.pathname;
      window.history.pushState(null, "", url.pathname + url.search + url.hash);
      setCh(lire(url.pathname));
      if (url.hash && memeVue) window.dispatchEvent(new HashChangeEvent("hashchange"));
      if (!url.hash) window.scrollTo({ top: 0 });
    };
    window.addEventListener("popstate", surRetour);
    document.addEventListener("click", surClic);
    return () => { window.removeEventListener("popstate", surRetour); document.removeEventListener("click", surClic); };
  }, [base]);
  usePushAppli(appli && !demo);
  const [premier, section, sous] = ch;
  const vue: Vue = premier === "agenda" ? "agenda" : premier === "clients" && initial.gerant ? "clients"
    : premier === "page" ? "page" : premier === "reglages" ? "reglages" : "accueil";
  const sec = SECTIONS.includes(section as Section) ? (section as Section) : null;
  return (
    <EspaceProvider initial={initial} demo={demo} base={base} suffixe={suffixe} appli={appli}>
      {bandeau}
      <Cadre vue={vue} sousPage={vue === "reglages" && Boolean(sec)} cle={[vue, sec, sous].filter(Boolean).join("/")}>
        {vue === "accueil" ? <Accueil /> : null}
        {vue === "agenda" ? <Agenda /> : null}
        {vue === "clients" ? <Clients /> : null}
        {vue === "page" ? <MaPage /> : null}
        {vue === "reglages" ? <Reglages section={sec} sousSection={sous} /> : null}
      </Cadre>
    </EspaceProvider>
  );
}

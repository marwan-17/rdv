"use client";
import { createContext, useContext, useMemo, useState, type ReactNode } from "react";
import type { Api, Contexte } from "@/lib/espace/types";
import { apiSupabase } from "@/lib/espace/api";
import { apiDemo } from "@/lib/espace/demo";

type Valeur = {
  ctx: Contexte;
  setCtx: (f: (c: Contexte) => Contexte) => void;
  api: Api;
  demo: boolean;
  /** Ouvert depuis l'appli mobile : ni abonnement ni prix de l'offre (règles Apple). */
  appli: boolean;
  /** Lien interne de l'espace : lien("agenda") -> /espace/agenda (ou la démo). */
  lien: (chemin?: string) => string;
};

const Ctx = createContext<Valeur | null>(null);

export function EspaceProvider({ initial, demo, base, suffixe = "", appli = false, children }: {
  initial: Contexte; demo: boolean; base: string; suffixe?: string; appli?: boolean; children: ReactNode;
}) {
  const [ctx, setEtat] = useState(initial);
  // L'API est créée une fois : en démo elle garde ses données en mémoire.
  const [api] = useState<Api>(() => (demo ? apiDemo(initial) : apiSupabase(initial)));
  const valeur = useMemo<Valeur>(() => ({
    ctx,
    setCtx: (f) => setEtat((c) => f(c)),
    api,
    demo,
    appli,
    lien: (chemin = "") => `${base}${chemin ? `/${chemin}` : ""}${suffixe}`,
  }), [ctx, api, demo, appli, base, suffixe]);
  return <Ctx.Provider value={valeur}>{children}</Ctx.Provider>;
}

export function useEspace(): Valeur {
  const v = useContext(Ctx);
  if (!v) throw new Error("useEspace hors de EspaceProvider");
  return v;
}

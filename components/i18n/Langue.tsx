"use client";
import { createContext, use, useContext, useMemo } from "react";
import { chargerDico } from "#dicos";
import { definirLangue, LANGUES, NOMS_LANGUES, tPour, type Langue, type T } from "@/lib/i18n";

const Contexte = createContext<{ langue: Langue; t: T }>({ langue: "fr", t: tPour("fr") });

export function FournisseurLangue({ langue, children }: { langue: Langue; children: React.ReactNode }) {
  // Dans le navigateur, attend le dictionnaire de la langue avant de rendre la page interactive (le HTML est déjà affiché).
  const chargement = chargerDico(langue);
  if (chargement) use(chargement);
  definirLangue(langue);
  const v = useMemo(() => ({ langue, t: tPour(langue) }), [langue]);
  return <Contexte.Provider value={v}>{children}</Contexte.Provider>;
}

export const useT = () => useContext(Contexte).t;
export const useLangue = () => useContext(Contexte).langue;

/** Change la langue de l'interface (cookie 1 an) et recharge la page. */
export function choisirLangue(l: Langue) {
  document.cookie = `langue=${l}; path=/; max-age=31536000; samesite=lax`;
  window.location.reload();
}

export function SelecteurLangue({ className = "" }: { className?: string }) {
  const langue = useLangue();
  const t = useT();
  return (
    <label className={`selecteur-langue ${className}`}>
      <span className="sr">{t("Langue")}</span>
      <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>
      <select value={langue} onChange={(e) => choisirLangue(e.target.value as Langue)}>
        {LANGUES.map((l) => <option key={l} value={l}>{NOMS_LANGUES[l]}</option>)}
      </select>
    </label>
  );
}

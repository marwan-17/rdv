"use client";
import { useEffect, useRef } from "react";

/**
 * Garde les rendez-vous à jour sans recharger la page : quand on revient sur l'onglet
 * ou dans l'appli (un RDV a pu être ajouté ailleurs), puis toutes les 20 s tant que
 * la page est visible.
 */
export function useRafraichir(recharger: () => void, intervalle = 20000) {
  const f = useRef(recharger);
  f.current = recharger;
  useEffect(() => {
    const siVisible = () => { if (document.visibilityState === "visible") f.current(); };
    const t = setInterval(siVisible, intervalle);
    document.addEventListener("visibilitychange", siVisible);
    window.addEventListener("focus", siVisible);
    window.addEventListener("pageshow", siVisible);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", siVisible);
      window.removeEventListener("focus", siVisible);
      window.removeEventListener("pageshow", siVisible);
    };
  }, [intervalle]);
}

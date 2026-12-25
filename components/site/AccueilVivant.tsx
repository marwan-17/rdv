"use client";

import { useEffect } from "react";
import { animerAccueil } from "@/lib/site/accueil";

/** Lance les animations de l'accueil (lib/site/accueil.ts) après le premier affichage. */
export function AccueilVivant() {
  useEffect(() => {
    let arreter: (() => void) | undefined;
    const minuterie = window.setTimeout(() => { arreter = animerAccueil(); });
    return () => { window.clearTimeout(minuterie); arreter?.(); };
  }, []);
  return null;
}

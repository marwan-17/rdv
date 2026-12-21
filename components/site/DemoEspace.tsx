"use client";

import { useEffect, useRef } from "react";

/**
 * Démo interactive de l'espace gérant (HTML de la maquette, interactions en CSS pur).
 * Ici : réduction de la vue ordinateur à la largeur de l'écran, et vue « Mobile » par défaut sur téléphone.
 */
export function DemoEspace({ html }: { html: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const racine = ref.current;
    if (!racine) return;
    if (window.innerWidth < 760) {
      const mob = racine.querySelector<HTMLInputElement>("#m-mob");
      if (mob) mob.checked = true;
    }
    const scene = racine.querySelector<HTMLElement>(".dd-stage");
    const ajuster = () => {
      const l = (scene ?? racine).clientWidth - (window.innerWidth > 1180 ? 64 : 0);
      racine.style.setProperty("--zd", String(Math.min(1, l / 1024)));
    };
    ajuster();
    const ro = new ResizeObserver(ajuster);
    ro.observe(racine);
    return () => ro.disconnect();
  }, []);
  return <div ref={ref} className="s-demo-in" dangerouslySetInnerHTML={{ __html: html }} />;
}

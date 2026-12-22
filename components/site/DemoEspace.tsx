"use client";

import { useEffect, useRef } from "react";

/**
 * Démo interactive de l'espace gérant (HTML de la maquette, interactions en CSS pur).
 * Ici : réduction de la vue ordinateur à la largeur de l'écran, et chargement des panneaux cachés
 * (agenda, clients, page du salon…) quand la démo arrive à l'écran, pour garder l'accueil léger.
 */
export function DemoEspace({ html }: { html: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const racine = ref.current;
    if (!racine) return;
    const scene = racine.querySelector<HTMLElement>(".dd-stage") ?? racine;
    // Le ResizeObserver donne la largeur sans forcer de calcul de mise en page.
    const ro = new ResizeObserver(() => {
      const l = scene.clientWidth - (window.innerWidth > 1180 ? 64 : 0);
      racine.style.setProperty("--zd", String(Math.min(1, l / 1024)));
    });
    ro.observe(racine);

    let demande = false;
    const charger = async () => {
      if (demande) return;
      demande = true;
      try {
        const r = await fetch("/api/demo-espace");
        if (!r.ok) throw new Error(String(r.status));
        const panneaux = (await r.json()) as Record<string, string>;
        racine.querySelectorAll<HTMLElement>("[data-panneau]").forEach((vide) => {
          const contenu = panneaux[vide.dataset.panneau ?? ""];
          if (contenu) vide.outerHTML = contenu;
        });
        io.disconnect();
      } catch {
        demande = false; // réseau coupé : nouvel essai au prochain geste
      }
    };
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) charger(); }, { rootMargin: "100px" });
    io.observe(scene);
    racine.addEventListener("click", charger);
    return () => { ro.disconnect(); io.disconnect(); racine.removeEventListener("click", charger); };
  }, []);
  return <div ref={ref} className="s-demo-in" dangerouslySetInnerHTML={{ __html: html }} />;
}

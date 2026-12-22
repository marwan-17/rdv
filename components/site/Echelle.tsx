"use client";

import { useEffect, useRef } from "react";

/**
 * Affiche une illustration de la maquette (largeur fixe) en la réduisant pour tenir dans la place disponible.
 * Le HTML vient de la maquette ; il est rendu côté serveur ; sur téléphone, une première réduction est faite en CSS (.s-echelle, site.css).
 */
export function Echelle({ html, largeur, className, style }: { html: string; largeur: number; className?: string; style?: React.CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    const parent = el?.parentElement;
    if (!el || !parent) return;
    // Largeur donnée par le ResizeObserver (contenu, sans les marges) : pas de calcul de mise en page forcé.
    const ro = new ResizeObserver(([e]) => { el.style.zoom = String(Math.min(1, e.contentRect.width / largeur)); });
    ro.observe(parent);
    return () => ro.disconnect();
  }, [largeur]);
  return <div ref={ref} className={`s-echelle ${className ?? ""}`} style={{ ["--l" as string]: `${largeur}px`, width: largeur, maxWidth: "none", ...style }} dangerouslySetInnerHTML={{ __html: html }} />;
}

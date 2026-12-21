"use client";

import { useEffect, useRef } from "react";

/**
 * Affiche une illustration de la maquette (largeur fixe) en la réduisant pour tenir dans la place disponible.
 * Le HTML vient de la maquette ; il est rendu côté serveur, la réduction s'applique au chargement.
 */
export function Echelle({ html, largeur, className, style }: { html: string; largeur: number; className?: string; style?: React.CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    const parent = el?.parentElement;
    if (!el || !parent) return;
    const ajuster = () => {
      const cs = getComputedStyle(parent);
      const dispo = parent.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      el.style.zoom = String(Math.min(1, dispo / largeur));
    };
    ajuster();
    const ro = new ResizeObserver(ajuster);
    ro.observe(parent);
    return () => ro.disconnect();
  }, [largeur]);
  return <div ref={ref} className={className} style={{ width: largeur, maxWidth: "none", ...style }} dangerouslySetInnerHTML={{ __html: html }} />;
}

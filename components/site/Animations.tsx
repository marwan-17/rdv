"use client";

import { useEffect } from "react";

/** Fait apparaître en douceur les éléments « .ap » quand ils entrent à l'écran. */
export function Animations() {
  useEffect(() => {
    const racine = document.querySelector(".s-page");
    if (!racine || !("IntersectionObserver" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const elements = Array.from(racine.querySelectorAll<HTMLElement>(".ap"));
    // Ce qui est déjà visible au chargement ne s'anime pas (pas de clignotement).
    const hauteur = window.innerHeight;
    elements.forEach((el) => { if (el.getBoundingClientRect().top < hauteur * 0.9) el.classList.add("vu"); });
    racine.classList.add("s-anim");
    const obs = new IntersectionObserver((entrees) => {
      entrees.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("vu"); obs.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    elements.forEach((el) => { if (!el.classList.contains("vu")) obs.observe(el); });
    return () => obs.disconnect();
  }, []);
  return null;
}

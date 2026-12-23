"use client";

import { useEffect } from "react";

/**
 * Animations du site vitrine (respecte « réduire les animations ») :
 * - apparitions au défilement (.ap → .vu), avec décalage automatique des enfants d'un .ap-groupe ;
 * - titres révélés mot par mot (h2/h1 .degressif) ;
 * - effets liés au défilement (data-defil : variable --p de 0 à 1 pendant la traversée de l'écran).
 */
export function Animations() {
  useEffect(() => {
    const racine = document.querySelector<HTMLElement>(".s-page");
    if (!racine) return;
    const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduit || !("IntersectionObserver" in window)) return;
    const nettoyages: (() => void)[] = [];
    // Après le premier affichage, dans une tâche à part : la page reste réactive pendant le chargement.
    let minuterie = 0;
    const image = requestAnimationFrame(() => { minuterie = window.setTimeout(demarrer); });
    nettoyages.push(() => { cancelAnimationFrame(image); window.clearTimeout(minuterie); });
    const demarrer = () => {

    // Lectures de position d'abord, écritures ensuite : le navigateur ne recalcule pas la page plusieurs fois.
    const hauteur = window.innerHeight;
    const defil = Array.from(racine.querySelectorAll<HTMLElement>("[data-defil]"));
    const groupes = Array.from(racine.querySelectorAll<HTMLElement>(".ap-groupe"));
    const elements = Array.from(new Set([...racine.querySelectorAll<HTMLElement>(".ap, .degressif"), ...groupes.flatMap((g) => Array.from(g.children) as HTMLElement[])]));
    // Les sections entièrement sous l'écran ne sont pas encore calculées (content-visibility) : inutile d'y mesurer quoi que ce soit.
    const plusBas = Array.from(racine.querySelectorAll<HTMLElement>("main > section")).filter((x) => x.getBoundingClientRect().top >= hauteur);
    const dejaVus = elements.filter((el) => !plusBas.some((x) => x.contains(el)) && el.getBoundingClientRect().top < hauteur * 0.85);
    const mesurer = () => {
      const h = window.innerHeight;
      return defil.map((el) => { const r = el.getBoundingClientRect(); return Math.min(1, Math.max(0, (h - r.top) / (h + r.height))).toFixed(3); });
    };
    const appliquer = (p: string[]) => {
      defil.forEach((el, i) => { if (el.style.getPropertyValue("--p") !== p[i]) el.style.setProperty("--p", p[i]); });
    };
    const depart = mesurer();

    // Titres : index de chaque mot pour le décalage.
    racine.querySelectorAll<HTMLElement>(".degressif").forEach((t) => {
      t.querySelectorAll<HTMLElement>(".mot").forEach((m, i) => m.style.setProperty("--i", String(i)));
      t.classList.add("revele");
    });
    // Groupes : décalage des enfants.
    groupes.forEach((g) => {
      Array.from(g.children).forEach((c, i) => { (c as HTMLElement).style.setProperty("--d", `${(i * 0.07).toFixed(2)}s`); c.classList.add("ap"); });
    });
    dejaVus.forEach((el) => el.classList.add("vu"));
    racine.classList.add("s-anim");

    const obs = new IntersectionObserver((entrees) => {
      entrees.forEach((e) => {
        if (!e.isIntersecting) return;
        const el = e.target as HTMLElement;
        el.classList.add("vu");
        obs.unobserve(el);
      });
    }, { rootMargin: "0px 0px -10% 0px", threshold: 0.12 });
    elements.forEach((el) => { if (!el.classList.contains("vu")) obs.observe(el); });
    nettoyages.push(() => obs.disconnect());

    // Effets liés au défilement.
    appliquer(depart);
    let attente = false;
    const majDefil = () => { attente = false; appliquer(mesurer()); };
    const surDefil = () => { if (!attente) { attente = true; requestAnimationFrame(majDefil); } };
    window.addEventListener("scroll", surDefil, { passive: true });
    window.addEventListener("resize", surDefil);
    nettoyages.push(() => { window.removeEventListener("scroll", surDefil); window.removeEventListener("resize", surDefil); });

    };

    return () => nettoyages.forEach((n) => n());
  }, []);
  return null;
}

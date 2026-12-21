"use client";

import { useEffect } from "react";

/**
 * Animations du site vitrine (respecte « réduire les animations ») :
 * - apparitions au défilement (.ap → .vu), avec décalage automatique des enfants d'un .ap-groupe ;
 * - titres révélés mot par mot (h2/h1 .degressif) ;
 * - compteurs (data-compte) ;
 * - effets liés au défilement (data-defil : variable --p de 0 à 1 pendant la traversée de l'écran) ;
 * - défilement automatique doux des écrans (.defile-x), arrêté dès que la personne touche.
 */
export function Animations() {
  useEffect(() => {
    const racine = document.querySelector<HTMLElement>(".s-page");
    if (!racine) return;
    const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduit || !("IntersectionObserver" in window)) return;
    const nettoyages: (() => void)[] = [];

    // Titres : index de chaque mot pour le décalage.
    racine.querySelectorAll<HTMLElement>(".degressif").forEach((t) => {
      t.querySelectorAll<HTMLElement>(".mot").forEach((m, i) => m.style.setProperty("--i", String(i)));
      t.classList.add("revele");
    });
    // Groupes : décalage des enfants.
    racine.querySelectorAll<HTMLElement>(".ap-groupe").forEach((g) => {
      Array.from(g.children).forEach((c, i) => { (c as HTMLElement).style.setProperty("--d", `${(i * 0.07).toFixed(2)}s`); c.classList.add("ap"); });
    });

    const elements = Array.from(racine.querySelectorAll<HTMLElement>(".ap, .revele"));
    const hauteur = window.innerHeight;
    elements.forEach((el) => { if (el.getBoundingClientRect().top < hauteur * 0.85) el.classList.add("vu"); });
    racine.classList.add("s-anim");

    // Compteurs.
    const compter = (el: HTMLElement) => {
      const fin = parseFloat(el.dataset.compte ?? "0");
      const depart = parseFloat(el.dataset.depart ?? "0");
      const dec = Number(el.dataset.dec ?? "0");
      const suffixe = el.dataset.suffixe ?? "";
      const duree = 1400;
      const t0 = performance.now();
      const pas = (t: number) => {
        const k = Math.min(1, (t - t0) / duree);
        const e = 1 - Math.pow(1 - k, 4);
        const v = depart + (fin - depart) * e;
        el.textContent = v.toLocaleString("fr-FR", { minimumFractionDigits: dec, maximumFractionDigits: dec }) + suffixe;
        if (k < 1) requestAnimationFrame(pas);
      };
      requestAnimationFrame(pas);
    };

    const obs = new IntersectionObserver((entrees) => {
      entrees.forEach((e) => {
        if (!e.isIntersecting) return;
        const el = e.target as HTMLElement;
        el.classList.add("vu");
        el.querySelectorAll<HTMLElement>("[data-compte]").forEach(compter);
        if (el.dataset.compte) compter(el);
        obs.unobserve(el);
      });
    }, { rootMargin: "0px 0px -10% 0px", threshold: 0.12 });
    elements.forEach((el) => { if (!el.classList.contains("vu")) obs.observe(el); });
    racine.querySelectorAll<HTMLElement>("[data-compte]").forEach((el) => {
      if (!el.closest(".ap")) obs.observe(el);
      else if (el.closest(".ap")?.classList.contains("vu")) compter(el);
    });
    nettoyages.push(() => obs.disconnect());

    // Effets liés au défilement.
    const defil = Array.from(racine.querySelectorAll<HTMLElement>("[data-defil]"));
    // Section « Votre espace » : toute la page passe au noir quand elle occupe l'écran.
    const sombre = racine.querySelector<HTMLElement>("[data-noir]");
    if (sombre) racine.classList.add("s-js-noir");
    let attente = false;
    const majDefil = () => {
      attente = false;
      const h = window.innerHeight;
      if (sombre) {
        const r = sombre.getBoundingClientRect();
        racine.classList.toggle("s-noir", r.top < h * 0.55 && r.bottom > h * 0.45);
      }
      defil.forEach((el) => {
        const r = el.getBoundingClientRect();
        const p = Math.min(1, Math.max(0, (h - r.top) / (h + r.height)));
        el.style.setProperty("--p", p.toFixed(3));
      });
    };
    const surDefil = () => { if (!attente) { attente = true; requestAnimationFrame(majDefil); } };
    majDefil();
    window.addEventListener("scroll", surDefil, { passive: true });
    window.addEventListener("resize", surDefil);
    nettoyages.push(() => { racine.classList.remove("s-noir", "s-js-noir"); window.removeEventListener("scroll", surDefil); window.removeEventListener("resize", surDefil); });

    // Écrans qui défilent tout seuls, doucement, tant que personne n'y touche.
    racine.querySelectorAll<HTMLElement>(".defile-x").forEach((piste) => {
      let touche = false;
      let visible = false;
      const stop = () => { touche = true; };
      ["pointerdown", "wheel", "touchstart", "keydown"].forEach((ev) => piste.addEventListener(ev, stop, { passive: true }));
      const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0.5 });
      io.observe(piste);
      const minuteur = window.setInterval(() => {
        if (touche || !visible || document.hidden) return;
        const carte = piste.firstElementChild as HTMLElement | null;
        const pasX = (carte?.getBoundingClientRect().width ?? 240) + 24;
        const finX = piste.scrollWidth - piste.clientWidth - 4;
        piste.scrollTo({ left: piste.scrollLeft >= finX ? 0 : piste.scrollLeft + pasX, behavior: "smooth" });
      }, 2800);
      nettoyages.push(() => { window.clearInterval(minuteur); io.disconnect(); });
    });

    return () => nettoyages.forEach((n) => n());
  }, []);
  return null;
}

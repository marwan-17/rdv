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
    // Après le premier affichage, dans une tâche à part : la page reste réactive pendant le chargement.
    let minuterie = 0;
    const image = requestAnimationFrame(() => { minuterie = window.setTimeout(demarrer); });
    nettoyages.push(() => { cancelAnimationFrame(image); window.clearTimeout(minuterie); });
    const demarrer = () => {

    // Lectures de position d'abord, écritures ensuite : le navigateur ne recalcule pas la page plusieurs fois.
    const hauteur = window.innerHeight;
    const defil = Array.from(racine.querySelectorAll<HTMLElement>("[data-defil]"));
    // Section « Votre espace » : toute la page passe au noir quand elle occupe l'écran.
    const sombre = racine.querySelector<HTMLElement>("[data-noir]");
    const scene = sombre?.querySelector<HTMLElement>(".dd-head");
    const enAttente = !!scene && window.scrollY < 1 && scene.getBoundingClientRect().top > hauteur;
    const groupes = Array.from(racine.querySelectorAll<HTMLElement>(".ap-groupe"));
    const elements = Array.from(new Set([...racine.querySelectorAll<HTMLElement>(".ap, .degressif"), ...groupes.flatMap((g) => Array.from(g.children) as HTMLElement[])]));
    // Les sections entièrement sous l'écran ne sont pas encore calculées (content-visibility) : inutile d'y mesurer quoi que ce soit.
    const plusBas = Array.from(racine.querySelectorAll<HTMLElement>("main > section")).filter((x) => x.getBoundingClientRect().top >= hauteur);
    const dejaVus = elements.filter((el) => !plusBas.some((x) => x.contains(el)) && el.getBoundingClientRect().top < hauteur * 0.85);
    const mesurer = () => {
      const h = window.innerHeight;
      const r0 = sombre?.getBoundingClientRect();
      const p = defil.map((el) => { const r = el.getBoundingClientRect(); return Math.min(1, Math.max(0, (h - r.top) / (h + r.height))).toFixed(3); });
      return { noir: !!r0 && r0.top < h * 0.55 && r0.bottom > h * 0.45, p };
    };
    const appliquer = ({ noir, p }: ReturnType<typeof mesurer>) => {
      if (sombre) racine.classList.toggle("s-noir", noir);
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
    // Tant que la personne n'a pas bougé, la démo (hors écran) attend, masquée ; elle apparaît en fondu au premier geste.
    if (sombre) racine.classList.add("s-js-noir");
    if (enAttente) racine.classList.add("s-attente");
    const reveiller = () => racine.classList.remove("s-attente");
    const gestes = ["scroll", "pointerdown", "keydown", "focusin"];
    gestes.forEach((g) => window.addEventListener(g, reveiller, { passive: true, once: true }));
    appliquer(depart);
    let attente = false;
    const majDefil = () => { attente = false; appliquer(mesurer()); };
    const surDefil = () => { if (!attente) { attente = true; requestAnimationFrame(majDefil); } };
    window.addEventListener("scroll", surDefil, { passive: true });
    window.addEventListener("resize", surDefil);
    nettoyages.push(() => { reveiller(); gestes.forEach((g) => window.removeEventListener(g, reveiller)); });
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
    };

    return () => nettoyages.forEach((n) => n());
  }, []);
  return null;
}

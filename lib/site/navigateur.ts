/*
 * Tout le JavaScript du site vitrine, sans React : le même code sert
 * - aux pages allégées après le build (lib/site/entree.ts, scripts/alleger-site.mjs) ;
 * - aux pages servies par Next (blog, développement) via components/site/Interactions.tsx.
 * Chaque fonction branche une partie de la page et renvoie de quoi la débrancher.
 */
type Nettoyer = () => void;

/** En-tête : fond au défilement et menu mobile. */
function brancherEnTete(racine: HTMLElement): Nettoyer {
  const entete = racine.querySelector<HTMLElement>(".s-entete");
  const menu = racine.querySelector<HTMLElement>("#menu-mobile");
  const burger = entete?.querySelector<HTMLButtonElement>(".s-burger");
  if (!entete || !menu || !burger) return () => {};
  let ouvert = false;
  let colle = false;
  const peindre = () => {
    entete.classList.toggle("colle", colle || ouvert);
    menu.classList.toggle("ouvert", ouvert);
    menu.setAttribute("aria-hidden", String(!ouvert));
    menu.querySelectorAll("a").forEach((a) => { a.tabIndex = ouvert ? 0 : -1; });
    burger.setAttribute("aria-expanded", String(ouvert));
    burger.setAttribute("aria-label", ouvert ? "Fermer le menu" : "Ouvrir le menu");
    document.documentElement.style.overflow = ouvert ? "hidden" : "";
  };
  const ouvrir = (o: boolean) => { if (o !== ouvert) { ouvert = o; peindre(); } };
  const surDefilement = () => { const c = window.scrollY > 12; if (c !== colle) { colle = c; entete.classList.toggle("colle", colle || ouvert); } };
  const basculer = () => ouvrir(!ouvert);
  const surLien = (e: Event) => { if ((e.target as Element).closest("nav a")) ouvrir(false); };
  const echap = (e: KeyboardEvent) => { if (e.key === "Escape") ouvrir(false); };
  const image = requestAnimationFrame(() => setTimeout(surDefilement)); // après le premier affichage : pas de mise en page forcée
  window.addEventListener("scroll", surDefilement, { passive: true });
  window.addEventListener("keydown", echap);
  burger.addEventListener("click", basculer);
  menu.addEventListener("click", surLien);
  return () => {
    cancelAnimationFrame(image);
    window.removeEventListener("scroll", surDefilement);
    window.removeEventListener("keydown", echap);
    burger.removeEventListener("click", basculer);
    menu.removeEventListener("click", surLien);
    document.documentElement.style.overflow = "";
  };
}

/** Illustrations de largeur fixe (components/site/Echelle.tsx), réduites à la place disponible. */
function brancherEchelles(racine: HTMLElement): Nettoyer {
  // Largeur donnée par le ResizeObserver (contenu, sans les marges) : pas de calcul de mise en page forcé.
  const ro = new ResizeObserver((entrees) => entrees.forEach((e) => {
    e.target.querySelectorAll<HTMLElement>(":scope > [data-echelle]").forEach((el) => {
      const z = String(Math.min(1, e.contentRect.width / Number(el.dataset.echelle)));
      if (z !== (el.style.zoom || (window.innerWidth > 980 ? "1" : ""))) el.style.zoom = z;
    });
  }));
  racine.querySelectorAll<HTMLElement>("[data-echelle]").forEach((el) => { if (el.parentElement) ro.observe(el.parentElement); });
  return () => ro.disconnect();
}

/** Démo de l'espace gérant : réduction à l'écran, et panneaux cachés chargés quand elle arrive à l'écran. */
function brancherDemo(page: HTMLElement): Nettoyer {
  const racine = page.querySelector<HTMLElement>("[data-demo]");
  if (!racine) return () => {};
  const scene = racine.querySelector<HTMLElement>(".dd-stage") ?? racine;

  // Hors écran à l'ouverture, la démo n'est pas calculée (classe posée par app/(site)/page.tsx) :
  // elle se prépare au premier geste.
  const gestes = ["scroll", "wheel", "pointerdown", "touchstart", "keydown", "focusin", "beforeprint"];
  const reveiller = () => {
    document.documentElement.classList.remove("attente-demo");
    gestes.forEach((g) => window.removeEventListener(g, reveiller));
  };
  gestes.forEach((g) => window.addEventListener(g, reveiller, { passive: true }));

  // Le ResizeObserver donne la largeur sans forcer de calcul de mise en page.
  const ro = new ResizeObserver(() => {
    const l = scene.clientWidth - (window.innerWidth > 1180 ? 64 : 0);
    const z = String(Math.min(1, l / 1024));
    if (z !== (racine.style.getPropertyValue("--zd") || "1")) racine.style.setProperty("--zd", z);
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
  return () => { reveiller(); ro.disconnect(); io.disconnect(); racine.removeEventListener("click", charger); };
}

/**
 * Animations du site vitrine (respecte « réduire les animations ») :
 * - apparitions au défilement (.ap → .vu), avec décalage automatique des enfants d'un .ap-groupe ;
 * - titres révélés mot par mot (h2/h1 .degressif) ;
 * - compteurs (data-compte) ;
 * - effets liés au défilement (data-defil : variable --p de 0 à 1 pendant la traversée de l'écran) ;
 * - défilement automatique doux des écrans (.defile-x), arrêté dès que la personne touche.
 */
function brancherAnimations(racine: HTMLElement): Nettoyer {
  const reduit = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduit || !("IntersectionObserver" in window)) return () => {};
  const nettoyages: (() => void)[] = [];
  // Après le premier affichage, dans une tâche à part : la page reste réactive pendant le chargement.
  // (Un IntersectionObserver répond juste après le calcul de la page : les lectures de position ne forcent rien.)
  const pret = new IntersectionObserver(() => {
    if (document.documentElement.classList.contains("attente-illu")) return attendre();
    pret.disconnect();
    demarrer();
  });
  let minuterie = 0;
  const attendre = () => { minuterie = window.setTimeout(() => { pret.disconnect(); pret.observe(racine); }, 30); };
  pret.observe(racine);
  nettoyages.push(() => { pret.disconnect(); window.clearTimeout(minuterie); });
  const demarrer = () => {

  // Lectures de position d'abord, écritures ensuite : le navigateur ne recalcule pas la page plusieurs fois.
  const hauteur = window.innerHeight;
  const defil = Array.from(racine.querySelectorAll<HTMLElement>("[data-defil]"));
  // Section « Votre espace » : toute la page passe au noir quand elle occupe l'écran.
  const sombre = racine.querySelector<HTMLElement>("[data-noir]");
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
  if (sombre) racine.classList.add("s-js-noir");
  appliquer(depart);
  let attente = false;
  const majDefil = () => { attente = false; appliquer(mesurer()); };
  const surDefil = () => { if (!attente) { attente = true; requestAnimationFrame(majDefil); } };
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
  };

  return () => nettoyages.forEach((n) => n());
}

export function brancherSite(): Nettoyer {
  const racine = document.querySelector<HTMLElement>(".s-page");
  if (!racine) return () => {};
  const nettoyages = [brancherEnTete, brancherEchelles, brancherDemo, brancherAnimations].map((f) => f(racine));
  return () => nettoyages.forEach((n) => n());
}

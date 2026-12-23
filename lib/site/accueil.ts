/**
 * Comportements de la page d'accueil, sans React : les visuels viennent de la maquette (components/site/visuelsAccueil.ts)
 * et sont complets dans le HTML ; ici on change seulement l'état affiché.
 * - hero : démo « 3 clics » (ordinateur) et téléphones à faire glisser (téléphone) ;
 * - « Votre page, étape par étape » ; tableau de bord qui défile tout seul ;
 * - formulaire « Une question ? ».
 * Le défilement automatique ne tourne que si le visuel est à l'écran, et s'arrête dès que la personne touche.
 */
type Valeurs = Record<string, string | number | boolean>;

/** Relie un visuel à son état : data-si (affiché ou non), data-st (style), data-presse (aria-pressed). */
function relier(racine: HTMLElement) {
  const tous = <T extends HTMLElement>(s: string) => [...(racine.matches(s) ? [racine as unknown as T] : []), ...racine.querySelectorAll<T>(s)];
  const si = tous("[data-si]"), st = tous("[data-st]"), presse = tous("[data-presse]");
  return (v: Valeurs) => {
    for (const e of si) { const cache = !v[e.dataset.si!]; if (e.hasAttribute("hidden") !== cache) e.toggleAttribute("hidden", cache); }
    for (const e of st) { const s = e.dataset.st!.replace(/\{\{(\w+)\}\}/g, (_, k: string) => String(v[k])); if (e.getAttribute("style") !== s) e.setAttribute("style", s); }
    for (const e of presse) e.setAttribute("aria-pressed", String(!!v[e.dataset.presse!]));
  };
}

const NOIR = "#0F0F10", BLANC = "#FFFFFF";

export function animerAccueil(page: ParentNode = document): () => void {
  const calme = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fin = new AbortController();
  const signal = fin.signal;
  const nettoyages: (() => void)[] = [];

  /** Enchaîne `suivant` toutes les `duree()` ms tant que `el` est à l'écran. */
  function automatique(el: HTMLElement, duree: () => number, suivant: () => void) {
    let minuteur = 0, visible = false, actif = !calme;
    const armer = () => { window.clearTimeout(minuteur); if (actif && visible) minuteur = window.setTimeout(() => { suivant(); armer(); }, duree()); };
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; armer(); }, { threshold: 0.25 });
    if (actif) io.observe(el);
    const stop = () => { actif = false; window.clearTimeout(minuteur); io.disconnect(); };
    nettoyages.push(stop);
    return { stop, actif: () => actif };
  }
  const auClic = (el: HTMLElement, actions: Record<string, () => void>) =>
    el.addEventListener("click", (e) => { const c = (e.target as HTMLElement).closest<HTMLElement>("[data-clic]"); if (c && el.contains(c)) actions[c.dataset.clic!]?.(); }, { signal });

  // --- Hero : n = clics faits (0 à 3) ; h = téléphone au premier plan (version téléphone).
  page.querySelectorAll<HTMLElement>("[data-hero]").forEach((boite) => {
    const glisse = boite.dataset.hero === "tel";
    const zone = boite.firstElementChild as HTMLElement;
    const poser = relier(boite);
    let n = 0, h = 0, dx = 0, tire = false, depart: number | null = null, bouge = 0;
    const place = (i: number) => {
      const d = (i - h + 3) % 3, e = i === 0 ? 1 : 0.86;
      if (d === 0) return `translateX(${dx}px) rotate(${dx / 30}deg) scale(${e})`;
      return d === 1 ? `translate(${104 + dx * 0.4}px, 52px) rotate(7deg) scale(${(e * 0.93).toFixed(4)})` : `translate(${-104 + dx * 0.4}px, 52px) rotate(-7deg) scale(${(e * 0.93).toFixed(4)})`;
    };
    const afficher = () => {
      const v: Valeurs = { e0: n === 0, e1: n === 1, e2: n === 2, e3: n === 3, fini: n === 3, pasFini: n !== 3, hTr: tire || calme ? "none" : "transform .55s cubic-bezier(.2,.8,.2,1)" };
      for (let i = 0; i < 3; i++) Object.assign(v, { [`hT${i}`]: place(i), [`hZ${i}`]: h === i ? 3 : 1, [`hP${i}`]: h === i, [`hF${i}`]: h === i ? "#FF86AE" : NOIR, [`hC${i}`]: h === i ? NOIR : BLANC });
      poser(v);
    };
    const auto = automatique(boite, () => (h ? 3000 : n === 3 ? (glisse ? 3400 : 4200) : 2200), () => {
      if (!glisse) n = (n + 1) % 4;
      else if (h === 1) h = 2;
      else if (h === 2) { h = 0; n = 0; }
      else if (n === 3) h = 1;
      else n += 1;
      afficher();
    });
    const espace = (i: number) => { auto.stop(); h = (i + 3) % 3; dx = 0; tire = false; afficher(); };
    const aller = (i: number) => () => { if (Math.abs(bouge) < 8 && h !== i) espace(i); };
    auClic(boite, {
      suivant: () => { if (Math.abs(bouge) >= 8 || h !== 0) return; auto.stop(); n = Math.min(3, n + 1); afficher(); },
      recommencer: () => { auto.stop(); n = 0; afficher(); },
      hVa0: aller(0), hVa1: aller(1), hVa2: aller(2),
    });
    if (!glisse) return;
    const lacher = () => {
      if (depart === null) return;
      depart = null;
      if (Math.abs(bouge) > 40) espace(h + (bouge < 0 ? 1 : -1));
      else if (tire) { dx = 0; tire = false; afficher(); }
    };
    zone.addEventListener("pointerdown", (e) => { depart = e.clientX; bouge = 0; }, { signal });
    zone.addEventListener("pointermove", (e) => {
      if (depart === null) return;
      bouge = e.clientX - depart;
      if (Math.abs(bouge) > 8) { auto.stop(); dx = bouge; tire = true; afficher(); }
    }, { signal });
    for (const ev of ["pointerup", "pointercancel", "pointerleave"]) zone.addEventListener(ev, lacher, { signal });
  });

  // --- Votre page, étape par étape : 5 écrans pour 4 étapes (la dernière montre l'avis Google puis Instagram).
  page.querySelectorAll<HTMLElement>("[data-q]").forEach((section) => {
    const tel = section.querySelector<HTMLElement>("[role=img]");
    if (!tel) return;
    const poser = relier(tel);
    const temps = [2600, 2800, 3000, 3800, 3400];
    const boutons = section.querySelectorAll<HTMLElement>("[data-etape]");
    let p = 0;
    const afficher = () => {
      const q = Math.min(3, p);
      section.dataset.q = String(q);
      boutons.forEach((b) => b.setAttribute("aria-pressed", String(Number(b.dataset.etape) === q)));
      poser({ p0: p === 0, p1: p === 1, p2: p === 2, p3: p === 3, p4: p === 4 });
    };
    const auto = automatique(tel, () => temps[p], () => { p = (p + 1) % 5; afficher(); });
    boutons.forEach((b) => b.addEventListener("click", () => { auto.stop(); p = Number(b.dataset.etape); afficher(); }, { signal }));
  });

  // --- Tableau de bord.
  page.querySelectorAll<HTMLElement>("[data-journee]").forEach((boite) => {
    const tel = boite.dataset.journee === "tel";
    const poser = relier(boite);
    const vues = tel ? ["Acc", "Age", "Fic", "Reg"] : ["Acc", "Age", "Cli", "Fic", "Reg"];
    const durees = tel ? [2400, 2000, 2800, 2400] : [2600, 2400, 1800, 3000, 2800];
    const curseur = tel ? [["50%", "432px"], ["76%", "196px"], ["82%", "432px"], ["16%", "432px"]] : [["150px", "150px"], ["150px", "202px"], ["470px", "212px"], ["150px", "306px"], ["150px", "98px"]];
    let v = 0;
    const afficher = () => {
      const k = vues[v], actif = k === "Fic" ? (tel ? "Age" : "Cli") : k;
      const x: Valeurs = {
        vAcc: k === "Acc", vAge: k === "Age" || (tel && k === "Fic"), vCli: !tel && (k === "Cli" || k === "Fic"), vFic: k === "Fic", vReg: k === "Reg",
        vAccB: actif === "Acc", vAgeB: actif === "Age", vRegB: actif === "Reg", fLig: k === "Fic" ? "#EBEBED" : "transparent",
        cx: curseur[v][0], cy: curseur[v][1], cd: `${durees[v] - 1000}ms`, co: auto.actif() ? 1 : 0,
      };
      for (const b of ["Acc", "Age", "Cli", "Reg"]) {
        const oui = actif === b;
        x[`f${b}`] = oui ? (tel ? BLANC : NOIR) : "transparent";
        x[`t${b}`] = oui === tel ? NOIR : tel ? "#D6D6DA" : oui ? BLANC : NOIR;
        x[`p${b}`] = oui;
      }
      poser(x);
    };
    const auto = automatique(boite, () => durees[v], () => { v = (v + 1) % vues.length; afficher(); });
    const aller = (k: string) => () => { auto.stop(); v = vues.indexOf(k); afficher(); };
    auClic(boite, { vaAcc: aller("Acc"), vaAge: aller("Age"), vaCli: aller(tel ? "Age" : "Cli"), vaFic: aller("Fic"), vaReg: aller("Reg") });
    if (calme) afficher();
  });

  // --- Formulaire « Une question ? ».
  page.querySelectorAll<HTMLFormElement>("form[data-question]").forEach((form) => {
    const debut = Date.now();
    const bouton = form.querySelector("button")!;
    const erreur = form.querySelector<HTMLElement>(".erreur")!;
    const merci = form.parentElement!.querySelector<HTMLElement>(".h-merci")!;
    bouton.disabled = false;
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (bouton.disabled) return;
      bouton.disabled = true;
      erreur.hidden = true;
      let message = "L’envoi n’a pas marché. Réessayez, ou écrivez-nous à contact@go-rdv.app.";
      try {
        const r = await fetch("/api/question", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...Object.fromEntries(new FormData(form)), duree: Date.now() - debut }),
        });
        if (r.ok) { form.hidden = true; merci.hidden = false; merci.focus(); return; }
        const { erreur: cle } = (await r.json().catch(() => ({}))) as { erreur?: string };
        if (cle === "TELEPHONE") message = "Vérifiez votre numéro de téléphone.";
        if (cle === "EMAIL") message = "Vérifiez votre adresse e-mail.";
        if (cle === "TROP") message = "Vous avez déjà envoyé plusieurs demandes. Écrivez-nous à contact@go-rdv.app.";
      } catch { /* réseau coupé : message général */ }
      erreur.textContent = message;
      erreur.hidden = false;
      bouton.disabled = false;
    }, { signal });
  });

  return () => { fin.abort(); nettoyages.forEach((n) => n()); };
}

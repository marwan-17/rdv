"use client";

import { useEffect, useState } from "react";
import { Logo } from "@/components/ui/Logo";
import { INSCRIPTION } from "@/lib/site/contenu";

const LIENS = [
  { href: "/#etapes", label: "Comment ça marche" },
  { href: "/tarifs", label: "Tarifs" },
  { href: "/alternative-planity", label: "Alternative à Planity", fort: true },
  { href: "/#questions", label: "Questions" },
];

export function EnTete() {
  const [ouvert, setOuvert] = useState(false);
  const [colle, setColle] = useState(false);

  useEffect(() => {
    const surDefilement = () => setColle(window.scrollY > 12);
    const image = requestAnimationFrame(() => setTimeout(surDefilement)); // après le premier affichage : pas de mise en page forcée
    window.addEventListener("scroll", surDefilement, { passive: true });
    return () => { cancelAnimationFrame(image); window.removeEventListener("scroll", surDefilement); };
  }, []);

  useEffect(() => {
    document.documentElement.style.overflow = ouvert ? "hidden" : "";
    const echap = (e: KeyboardEvent) => { if (e.key === "Escape") setOuvert(false); };
    window.addEventListener("keydown", echap);
    return () => { window.removeEventListener("keydown", echap); document.documentElement.style.overflow = ""; };
  }, [ouvert]);

  return (
    <>
      <header className={`s-entete${colle || ouvert ? " colle" : ""}`}>
        <div className="s-conteneur s-entete-in">
          <a href="/" className="s-logo" aria-label="Go RDV, accueil"><Logo taille={24} /></a>
          <nav className="s-nav" aria-label="Navigation principale">
            {LIENS.map((l) => <a key={l.href} href={l.href} className={l.fort ? "fort" : undefined}>{l.label}</a>)}
          </nav>
          <div className="s-actions">
            <a href="/connexion" className="s-btn-contour">Se connecter</a>
            <a href={INSCRIPTION} className="s-btn-rose-petit">Créer un compte</a>
            <button type="button" className="s-burger" aria-label={ouvert ? "Fermer le menu" : "Ouvrir le menu"} aria-expanded={ouvert} aria-controls="menu-mobile" onClick={() => setOuvert((o) => !o)}><span /></button>
          </div>
        </div>
      </header>
      <div id="menu-mobile" className={`s-menu-mobile${ouvert ? " ouvert" : ""}`} aria-hidden={!ouvert}>
        <nav aria-label="Menu">
          {LIENS.map((l) => <a key={l.href} href={l.href} onClick={() => setOuvert(false)} tabIndex={ouvert ? 0 : -1}>{l.label}</a>)}
          <a href="/comparer" onClick={() => setOuvert(false)} tabIndex={ouvert ? 0 : -1}>Comparer les logiciels</a>
          <a href="/blog" onClick={() => setOuvert(false)} tabIndex={ouvert ? 0 : -1}>Blog</a>
        </nav>
        <div className="bas">
          <a href={INSCRIPTION} className="s-btn-rose-petit" tabIndex={ouvert ? 0 : -1}>Créer un compte</a>
          <a href="/connexion" className="s-btn-contour" tabIndex={ouvert ? 0 : -1}>Se connecter</a>
        </div>
      </div>
    </>
  );
}

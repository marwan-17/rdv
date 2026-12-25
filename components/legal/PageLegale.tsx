import type { ReactNode } from "react";
import { Logo } from "@/components/ui/Logo";
import { MAJ_LEGALE } from "@/lib/legal";

/** Mise en page commune des pages légales : colonne de lecture simple, liens entre les trois textes. */
export function PageLegale({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <main className="ecran">
      <article className="colonne legal">
        <a className="btn lien lien-logo" href="/"><span aria-hidden="true">←</span> <Logo taille={20} /></a>
        <h1 className="titre-l">{titre}</h1>
        <p className="secondaire">Dernière mise à jour : {MAJ_LEGALE}</p>
        {children}
        <LiensLegaux />
      </article>
    </main>
  );
}

/** Les trois liens légaux, à placer en bas des pages publiques. */
export function LiensLegaux() {
  return (
    <nav className="liens-legaux" aria-label="Informations légales">
      <a href="/mentions-legales">Mentions légales</a>
      <a href="/cgv">CGV</a>
      <a href="/confidentialite">Confidentialité</a>
    </nav>
  );
}

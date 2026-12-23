import { Logo } from "@/components/ui/Logo";
import { COMPARAISONS, MAJ_SITE, METIERS_SITE } from "@/lib/site/contenu";

export function PiedDePage({ seul = false }: { seul?: boolean }) {
  return (
    <footer className={`s-pied${seul ? " seul" : ""}`}>
      <div className="s-pied-grille">
        <div className="marque">
          <Logo taille={24} />
          <span>Logiciel de prise de rendez-vous en ligne pour barbiers, coiffeurs et salons. 19,99 € par mois, sans engagement.</span>
        </div>
        <div>
          <b>Produit</b>
          <a href="/#etapes">Comment ça marche</a>
          <a href="/tarifs">Tarifs</a>
          <a href="/blog">Blog</a>
          <a href="/connexion">Se connecter</a>
        </div>
        <div>
          <b>Comparer</b>
          {COMPARAISONS.slice(0, 2).map((c) => <a key={c.slug} href={`/${c.slug}`}>Alternative à {c.nom}</a>)}
          <a href="/comparatif/logiciels-reservation-barbier">Logiciels barbier 2027</a>
          <a href="/villes">Par ville</a>
        </div>
        <div>
          <b>Métiers</b>
          {METIERS_SITE.map((m) => <a key={m.slug} href={`/${m.slug}`}>{m.nom}</a>)}
        </div>
        <div>
          <b>Go RDV</b>
          <a href="/a-propos">À propos</a>
          <a href="/contact">Contact</a>
          <a href="/mentions-legales">Mentions légales</a>
          <a href="/cgv">CGV</a>
          <a href="/confidentialite">Confidentialité</a>
          <a href="/plan-du-site">Plan du site</a>
        </div>
      </div>
      <div className="s-pied-bas"><span>Mis à jour le {MAJ_SITE}</span><span>TVA non applicable, art. 293 B du CGI</span></div>
    </footer>
  );
}

/** Pied de page seul sur fond noir (pages SEO). */
export function PiedNoir() {
  return <div className="s-fin"><PiedDePage seul /></div>;
}

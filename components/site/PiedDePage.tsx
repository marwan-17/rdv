import { Logo } from "@/components/ui/Logo";
import { COMPARAISONS, MAJ_SITE, METIERS_SITE, RESEAUX } from "@/lib/site/contenu";

const TRACES = {
  Instagram: <><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4.2" /><path d="M17 7h.01" /></>,
  Facebook: <path d="M17.500 3H15a4.500 4.500 0 0 0-4.500 4.500V10H7.500v4h3v7h4v-7h3l.8-4h-3.800V7.700a1 1 0 0 1 1-1h2.800z" />,
  LinkedIn: <><path d="M8 10.500V17M8 7.200h.01M12 17v-6.500M12 13.500c0-1.800 1.100-3 2.600-3s2.400 1 2.400 2.800V17" /><rect x="3" y="3" width="18" height="18" rx="5" /></>,
  YouTube: <><rect x="2.500" y="5" width="19" height="14" rx="4.500" /><path d="M10.200 9.200v5.600l4.800-2.800z" /></>,
  TikTok: <path d="M14 3v11.500a3.500 3.500 0 1 1-3.500-3.500M14 3c.400 2.600 2.200 4.400 5 4.700" />,
};

export function PiedDePage({ seul = false }: { seul?: boolean }) {
  return (
    <footer className={`s-pied${seul ? " seul" : ""}`}>
      <div className="s-pied-grille">
        <div className="marque">
          <Logo taille={24} />
          <span>Logiciel de prise de rendez-vous en ligne pour barbiers, coiffeurs et salons. 19,99 € par mois, sans engagement.</span>
          <div className="s-reseaux">
            {RESEAUX.map((r) => (
              <a key={r.nom} href={r.lien} target="_blank" rel="noopener me" aria-label={`Go RDV sur ${r.nom}`}>
                <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{TRACES[r.nom]}</svg>
              </a>
            ))}
          </div>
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

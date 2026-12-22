import { Logo } from "@/components/ui/Logo";
import { INSCRIPTION } from "@/lib/site/contenu";

const LIENS = [
  { href: "/#etapes", label: "Comment ça marche" },
  { href: "/tarifs", label: "Tarifs" },
  { href: "/alternative-planity", label: "Alternative à Planity", fort: true },
  { href: "/#questions", label: "Questions" },
];

/** En-tête du site. Le menu mobile et le fond au défilement sont branchés par lib/site/navigateur.ts. */
export function EnTete() {
  return (
    <>
      <header className="s-entete">
        <div className="s-conteneur s-entete-in">
          <a href="/" className="s-logo" aria-label="Go RDV, accueil"><Logo taille={24} /></a>
          <nav className="s-nav" aria-label="Navigation principale">
            {LIENS.map((l) => <a key={l.href} href={l.href} className={l.fort ? "fort" : undefined}>{l.label}</a>)}
          </nav>
          <div className="s-actions">
            <a href="/connexion" className="s-btn-contour">Se connecter</a>
            <a href={INSCRIPTION} className="s-btn-rose-petit">Créer un compte</a>
            <button type="button" className="s-burger" aria-label="Ouvrir le menu" aria-expanded={false} aria-controls="menu-mobile"><span /></button>
          </div>
        </div>
      </header>
      <div id="menu-mobile" className="s-menu-mobile" aria-hidden={true}>
        <nav aria-label="Menu">
          {LIENS.map((l) => <a key={l.href} href={l.href} tabIndex={-1}>{l.label}</a>)}
          <a href="/comparer" tabIndex={-1}>Comparer les logiciels</a>
          <a href="/blog" tabIndex={-1}>Blog</a>
        </nav>
        <div className="bas">
          <a href={INSCRIPTION} className="s-btn-rose-petit" tabIndex={-1}>Créer un compte</a>
          <a href="/connexion" className="s-btn-contour" tabIndex={-1}>Se connecter</a>
        </div>
      </div>
    </>
  );
}

import { ARTICLES, PAGES, SITE, pagesSite, sortieArticle } from "./contenu";

const HEURE = 3600 * 1000;
/** Une page fixe est envoyée pendant 3 jours, pour couvrir une mise en ligne un peu après la date notée. */
const FENETRE_PAGE = 72 * HEURE;
const FENETRE_ARTICLE = 48 * HEURE;

/** Chemins à annoncer aux moteurs : articles et pages fixes récents, ou tout le site avec `tout`. */
export function cheminsAEnvoyer(maintenant = new Date(), tout = false): string[] {
  if (tout) return pagesSite(maintenant).map((p) => p.chemin);
  const recent = (debut: Date, fenetre: number) => {
    const age = maintenant.getTime() - debut.getTime();
    return age >= 0 && age < fenetre;
  };
  return [
    ...ARTICLES.filter((a) => recent(sortieArticle(a), FENETRE_ARTICLE)).map((a) => `/blog/${a.slug}`),
    ...PAGES.filter((p) => p.enLigneLe && recent(new Date(`${p.enLigneLe}T00:00:00Z`), FENETRE_PAGE)).map((p) => p.chemin),
  ];
}

/** Adresses complètes à envoyer, avec le blog et le sitemap. */
export const urlsAEnvoyer = (chemins: string[]) => [...new Set([...chemins, "/blog", "/sitemap.xml"])].map((c) => `${SITE}${c}`);

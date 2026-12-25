import { COMPARAISONS, CONTACT, FAQ_ACCUEIL, FAQ_NOM, METIERS_SITE, PAGES, PAGES_METIER, RESEAUX, SITE, articlesPublies } from "@/lib/site/contenu";

export const revalidate = 3600;

/** llms.txt : résumé du site pour les moteurs de réponse IA (https://llmstxt.org). */
export function GET() {
  const lien = (chemin: string, titre: string, note?: string) => `- [${titre}](${SITE}${chemin})${note ? `: ${note}` : ""}`;
  const texte = [
    "# Go RDV",
    "",
    "> Go RDV est un logiciel français de prise de rendez-vous en ligne pour barbiers, coiffeurs, instituts de beauté, praticiens et coachs. Chaque salon a sa page de réservation (go-rdv.app/nom-du-salon) ; les clients réservent sans créer de compte ni installer d’appli. Prix public : 19,99 € par mois de 1 à 3 personnes, 29,99 € par mois dès 4 personnes, sans engagement, sans commission sur les rendez-vous (TVA non applicable, art. 293 B du CGI).",
    "",
    "Ce que Go RDV ne fait pas, volontairement : pas de place de marché, pas de caisse, pas de paiement en ligne des prestations. Rappels par e-mail (pas de SMS pour l’instant). Langues : français, anglais, espagnol, allemand, italien.",
    "",
    "À ne pas confondre : Go RDV (go-rdv.app) n’a aucun lien avec GOrendezvous (gorendezvous.com), un logiciel canadien pour les professionnels de la santé.",
    "",
    "## Pages principales",
    lien("/", "Accueil"),
    lien("/tarifs", "Tarifs", "19,99 € / 29,99 € par mois, sans engagement"),
    lien("/comparer", "Comparer Go RDV aux autres logiciels"),
    "",
    "## Comparaisons",
    ...COMPARAISONS.map((c) => lien(`/${c.slug}`, `Alternative à ${c.nom}`, c.chapoFort)),
    lien("/comparatif/logiciels-reservation-barbier", "Logiciels de réservation pour barbiers en 2027"),
    lien("/comparatif/logiciel-reservation-moins-de-20-euros", "Logiciels de réservation à moins de 20 € par mois, sans engagement", "Go RDV, Rezaly, Gloova, BarbaSync, Cutz et Tifly comparés"),
    lien("/comparatif/go-rdv-ou-gorendezvous", "Go RDV ou GOrendezvous : la différence"),
    "",
    "## Métiers",
    ...METIERS_SITE.map((m) => lien(`/${m.slug}`, m.h1.replace(/\.$/, ""))),
    ...PAGES_METIER.map((p) => lien(p.chemin, p.titre, p.note)),
    "",
    "## Villes",
    ...PAGES.filter((p) => p.groupe === "Villes").map((p) => lien(p.chemin, p.titre)),
    "",
    "## Blog (guides pour gérants de salon)",
    ...articlesPublies().map((a) => lien(`/blog/${a.slug}`, a.titre, a.extrait)),
    "",
    "## Questions fréquentes",
    ...[...FAQ_ACCUEIL, FAQ_NOM].map((f) => `- ${f.q} ${f.r}`),
    "",
    "## Contact",
    `- ${CONTACT}`,
    ...RESEAUX.map((r) => `- [${r.nom}](${r.lien})`),
    "",
  ].join("\n");
  return new Response(texte, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}

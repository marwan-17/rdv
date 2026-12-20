/**
 * Informations légales de l'éditeur, affichées dans les mentions légales, les CGV
 * et la politique de confidentialité.
 */
export const EDITEUR = {
  nom: "Marwan Yakhoui",
  statut: "Entrepreneur individuel (micro-entreprise)",
  adresse: "11 impasse des Peupliers, 25400 Audincourt, France",
  siret: "SIRET 920 116 159 00012",
  email: "contact@go-rdv.app",
  directeurPublication: "Marwan Yakhoui",
  tva: "TVA non applicable, art. 293 B du CGI",
};

export const HEBERGEUR = {
  nom: "Vercel Inc.",
  adresse: "440 N Barranca Ave #4133, Covina, CA 91723, États-Unis",
  site: "https://vercel.com",
};

/** Date de la dernière mise à jour des trois textes. */
export const MAJ_LEGALE = "20 décembre 2026";

/** Prix des offres affichés dans les CGV (identiques aux prix Stripe). */
export const OFFRES = {
  salon: { nom: "Salon", prix: "19,99 €", detail: "de 1 à 3 membres d'équipe" },
  equipe: { nom: "Équipe", prix: "29,99 €", detail: "à partir de 4 membres d'équipe" },
};

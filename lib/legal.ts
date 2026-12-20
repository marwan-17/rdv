/**
 * Informations légales de l'éditeur, affichées dans les mentions légales, les CGV
 * et la politique de confidentialité. Les valeurs entre crochets sont À COMPLÉTER
 * par marwan avant d'encaisser de vrais paiements.
 */
export const EDITEUR = {
  nom: "[Prénom NOM]",
  statut: "Entrepreneur individuel (micro-entreprise)",
  adresse: "[Adresse postale complète]",
  siret: "[SIRET : 14 chiffres]",
  email: "contact@go-rdv.app",
  directeurPublication: "[Prénom NOM]",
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

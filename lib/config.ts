/** Fuseau de référence : toutes les heures affichées et saisies sont celles de Paris. */
export const TZ = "Europe/Paris";

/** Nom provisoire du produit (à remplacer quand le nom définitif sera choisi). */
export const BRAND = process.env.NEXT_PUBLIC_BRAND_NAME ?? "Prise de RDV";

export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
}

/** Demande envoyée par le formulaire « Une question ? » de l'accueil. */
export type Question = { prenom: string; telephone: string; email: string; question: string };

const texte = (v: unknown, max: number) => (typeof v === "string" ? v.replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, " ").trim().slice(0, max) : "");

/**
 * Vérifie une demande. `robot` : champ piège rempli ou envoi en moins de 2 secondes
 * (on répond « ok » sans rien envoyer, pour ne pas renseigner le robot).
 */
export function lireQuestion(c: Record<string, unknown>): { robot: true } | { erreur: "PRENOM" | "TELEPHONE" | "EMAIL" } | { question: Question } {
  if (texte(c.site, 200) || typeof c.duree !== "number" || c.duree < 2000) return { robot: true };
  const q: Question = {
    prenom: texte(c.prenom, 80).replace(/\n/g, " "), telephone: texte(c.telephone, 30).replace(/\n/g, " "),
    email: texte(c.email, 160), question: texte(c.question, 2000),
  };
  if (!q.prenom) return { erreur: "PRENOM" };
  const chiffres = q.telephone.replace(/\D/g, "");
  if (!/^[+\d\s().-]+$/.test(q.telephone) || chiffres.length < 9 || chiffres.length > 15) return { erreur: "TELEPHONE" };
  if (!/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]{2,}$/.test(q.email)) return { erreur: "EMAIL" };
  return { question: q };
}

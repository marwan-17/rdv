/**
 * Appli iPhone/Android Go RDV (Capacitor) : elle ouvre le site dans une vue web
 * et ajoute ce marqueur à la fin du user-agent (mobile/capacitor.config.ts).
 * Dans l'appli : connexion par code e-mail seulement, pas d'inscription,
 * pas d'abonnement ni de prix (règles Apple 3.1.1 / 3.1.3 et 4.8).
 */
export const MARQUEUR_APPLI = "GoRDVApp";

export const estAppli = (userAgent: string | null | undefined) => Boolean(userAgent?.includes(MARQUEUR_APPLI));

/** Compte de démonstration pour la vérification Apple : connexion avec un code fixe (DEMO_CODE), sans e-mail. */
export const EMAIL_DEMO = "demo-apple@go-rdv.app";

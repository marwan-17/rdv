/*
 * Liens universels iOS : les liens go-rdv.app/auth/… (bouton de l'e-mail de connexion) /espace… et /code (bouton « Copier le code »)
 * ouvrent l'appli Go RDV si elle est installée, au lieu de Safari. Lu par Apple (servi en JSON, sans redirection).
 */
const APP_ID = `${process.env.APNS_TEAM_ID || "4Y96LW8QH5"}.${process.env.APNS_BUNDLE_ID || "app.gordv.espace"}`;

export const dynamic = "force-static";

export function GET() {
  return Response.json({
    applinks: {
      details: [{ appIDs: [APP_ID], components: [{ "/": "/auth/callback*" }, { "/": "/espace*" }, { "/": "/code*" }] }],
    },
    webcredentials: { apps: [APP_ID] },
  });
}

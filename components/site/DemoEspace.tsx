/**
 * Démo interactive de l'espace gérant (HTML de la maquette, interactions en CSS pur).
 * Ici : réduction de la vue ordinateur à la largeur de l'écran, et chargement des panneaux cachés
 * (agenda, clients, page du salon…) quand la démo arrive à l'écran, pour garder l'accueil léger.
 */
export function DemoEspace({ html }: { html: string }) {
  return <div data-demo className="s-demo-in" dangerouslySetInnerHTML={{ __html: html }} />;
}

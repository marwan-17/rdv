import type { Metadata } from "next";
import { Article, Bloc, Figure, NoteErreur, Tableau, articleSchema, metaArticle, verifierSortie } from "@/components/site/Article";
import { article } from "@/lib/site/contenu";

const SLUG = "meilleur-logiciel-reservation-coiffeur";
const CHEMIN = `/blog/${SLUG}`;
const A = article(SLUG);
const TITRE = A.titre;
const DESC = "Le meilleur logiciel de réservation pour coiffeur dépend de votre salon : place de marché (Planity, Treatwell), tout-en-un (Booksy, Fresha) ou page simple à prix fixe (Go RDV). Le comparatif 2027.";
export const metadata: Metadata = metaArticle(SLUG, "Meilleurs logiciels de réservation pour coiffeur (2027) : le comparatif", DESC);
export const revalidate = 3600;

export default function MeilleurLogiciel() {
  verifierSortie(SLUG);
  const liste = {
    "@context": "https://schema.org", "@type": "ItemList", name: "Logiciels de réservation pour coiffeur en 2027",
    itemListElement: ["Planity", "Booksy", "Treatwell", "Fresha", "Go RDV"].map((n, i) => ({ "@type": "ListItem", position: i + 1, name: n })),
  };
  return (
    <Article chemin={CHEMIN} fil={[{ label: "Blog", href: "/blog" }, { label: "Meilleurs logiciels pour coiffeur" }]} titre={TITRE} auteur couverture={{ src: A.image, alt: A.alt }}
      chapoFort="Il n’y a pas un meilleur logiciel de réservation pour coiffeur, mais un meilleur logiciel pour votre salon."
      chapo="Si vous cherchez de nouveaux clients, une place de marché comme Planity ou Treatwell. Si vous voulez tout gérer (caisse, paiement, marketing), Booksy ou Fresha. Si vos clients vous trouvent déjà et que vous voulez seulement qu’ils réservent seuls, une page simple à prix fixe comme Go RDV."
      faq={[
        { q: "Quel est le logiciel de réservation le moins cher pour un coiffeur ?", r: "Parmi les logiciels de ce comparatif qui affichent leur prix, Go RDV est à 19,99 € par mois pour 1 à 3 personnes, sans commission. Booksy est à 59 € HT par mois. Planity et Treatwell ne publient pas le prix de leur abonnement." },
        { q: "Quel logiciel apporte de nouveaux clients ?", r: "Ceux qui ont une place de marché, c’est-à-dire une appli où les clients cherchent un salon : Planity, Treatwell, Booksy et Fresha. Certains prennent une commission sur ces nouveaux clients." },
        { q: "Quel logiciel choisir pour un coiffeur seul ?", r: "Un coiffeur seul qui a déjà sa clientèle a surtout besoin d’une page de réservation simple, de rappels et d’un prix fixe. Un coiffeur qui démarre peut préférer une place de marché pour se faire connaître." },
      ]}
      schema={[liste, articleSchema(TITRE, CHEMIN, DESC, { image: A.image, publie: A.dateIso })]}
      mention="Article écrit par l’équipe de Go RDV, qui figure dans ce comparatif. Nous avons gardé les mêmes critères pour tous.">
      <Bloc titre="En bref">
        <ul className="s-liste">
          <li><b>Pour trouver de nouveaux clients</b> : Planity ou Treatwell (place de marché très connue en France).</li>
          <li><b>Pour tout gérer au même endroit</b> (agenda, paiement, marketing) : Booksy ou Fresha.</li>
          <li><b>Pour une page de réservation simple, à prix fixe</b> : Go RDV, 19,99 € par mois, sans engagement.</li>
        </ul>
      </Bloc>

      <Bloc titre="Le comparatif">
        <Tableau entetes={["", "Prix affiché", "Commission nouveaux clients", "Place de marché", "Fait pour"]} nous={5} lignes={[
          ["Planity", "Non, sur devis", "Aucune selon Planity", { oui: "Oui" }, "Salon qui veut de la visibilité, une caisse"],
          ["Booksy", "59 € HT / mois + 10 € HT par membre", "Aucune selon Booksy", { oui: "Oui" }, "Salon qui veut tout-en-un, paiement mobile"],
          ["Treatwell", "Non publié", "25 % (sources publiques)", { oui: "Oui" }, "Salon qui veut des clients de la plateforme"],
          ["Fresha", "18,95 € HT / mois (solo), 12,95 € HT par membre", "Aucune en France pour l’instant (selon Fresha)", { oui: "Oui" }, "Salon qui encaisse beaucoup en ligne"],
          ["Go RDV", "19,99 € / mois (1 à 3), 29,99 € dès 4", "Aucune", { non: "Non" }, "Salon qui a déjà ses clients"],
        ]} />
        <NoteErreur releve="Prix relevés les 20 et 21 décembre 2026 sur les pages officielles (Fresha : fresha.com/fr/pricing, prix hors TVA, revu le 22 décembre 2026 ; Treatwell : source Pabau, à confirmer)." />
      </Bloc>

      <Bloc titre="Les 5 critères qui comptent vraiment">
        <Figure src="/images/blog/meilleur-logiciel-criteres.jpg" alt="Les 5 critères pour choisir un logiciel de réservation : prix total, commissions, engagement, simplicité pour le client, rappels" legende="Notez chaque logiciel sur ces 5 points avant de vous décider." />
        <ol className="s-liste">
          <li><b>Le prix total sur 12 mois</b>, avec les membres en plus et les options. <a href="/blog/prix-logiciel-reservation-salon">La méthode de calcul</a>.</li>
          <li><b>Les commissions</b> sur les nouveaux clients, s’il y a une place de marché.</li>
          <li><b>L’engagement</b> : pouvez-vous arrêter le mois prochain sans frais ?</li>
          <li><b>La simplicité pour vos clients</b> : doivent-ils créer un compte ou installer une appli ?</li>
          <li><b>Les rappels</b> : inclus ou payants, par SMS ou par e-mail. <a href="/blog/rendez-vous-non-honores-salon">Pourquoi c’est important</a>.</li>
        </ol>
      </Bloc>

      <Bloc titre="Chaque logiciel en deux lignes">
        <h3 className="s-h3">Planity</h3><p>Très connu des clients en France, avec une appli où ils cherchent un salon. Formules avec caisse et terminal de paiement. Le prix se fixe sur devis. <a href="/blog/prix-planity">Combien coûte Planity</a>.</p>
        <h3 className="s-h3">Booksy</h3><p>Tout-en-un avec appli client, paiement mobile et SMS marketing inclus. Prix affiché : 59 € HT par mois, plus 10 € HT par membre, sans engagement selon Booksy.</p>
        <h3 className="s-h3">Treatwell</h3><p>Place de marché européenne. Gratuit côté réservations directes, commission sur les clients venus de la plateforme (25 % selon des sources publiques). Prix de l’abonnement non publié.</p>
        <h3 className="s-h3">Fresha</h3><p>Longtemps connu comme gratuit, il affiche aujourd’hui des abonnements par membre, plus des frais de paiement. Sa commission sur les nouveaux clients ne s’applique pas en France pour l’instant.</p>
        <h3 className="s-h3">Go RDV</h3><p>Une page de réservation à votre nom, que vos clients ouvrent depuis Google ou Instagram, sans compte. Rappel par e-mail la veille, agenda par coiffeur. 19,99 € par mois, sans engagement. Pas de place de marché, de caisse ni de paiement en ligne. <a href="/tarifs">Voir les tarifs</a>.</p>
      </Bloc>
    </Article>
  );
}

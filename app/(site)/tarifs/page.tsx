import type { Metadata } from "next";
import { Article, Bloc, NoteErreur, Tableau } from "@/components/site/Article";
import { RELEVE, SITE } from "@/lib/site/contenu";

export const metadata: Metadata = {
  title: { absolute: "Tarifs Go RDV : 19,99 €/mois sans engagement" },
  description: "Go RDV coûte 19,99 € par mois de 1 à 3 personnes, et 29,99 € dès la 4e, sans engagement ni commission. Rendez-vous illimités, sans frais de mise en place.",
  alternates: { canonical: "/tarifs" },
};

const faq = [
  { q: "Y a-t-il un essai gratuit ?", r: "Non. Vous payez votre premier mois à la publication de votre page, et vous pouvez résilier quand vous voulez." },
  { q: "Y a-t-il des frais cachés ?", r: "Non. Pas de frais de mise en place, pas de commission, pas de frais par rendez-vous." },
  { q: "Les SMS sont-ils inclus ?", r: "Pas pour l’instant : confirmations et rappels partent par e-mail." },
];

export default function Tarifs() {
  // Service et non Product : avec Product, Google attend une fiche marchande (photo, livraison, retours), sans objet pour un abonnement en ligne.
  const service = {
    "@context": "https://schema.org", "@type": "Service", name: "Go RDV", serviceType: "Logiciel de prise de rendez-vous en ligne", description: "Logiciel de prise de rendez-vous en ligne pour salons et indépendants.",
    provider: { "@type": "Organization", name: "Go RDV", url: SITE }, areaServed: "FR",
    offers: [
      { "@type": "Offer", name: "Salon (1 à 3 personnes)", price: "19.99", priceCurrency: "EUR", url: `${SITE}/tarifs`, availability: "https://schema.org/InStock" },
      { "@type": "Offer", name: "Équipe (dès 4 personnes)", price: "29.99", priceCurrency: "EUR", url: `${SITE}/tarifs`, availability: "https://schema.org/InStock" },
    ],
  };
  return (
    <Article chemin="/tarifs" fil={[{ label: "Tarifs" }]} titre="Les tarifs de Go RDV."
      chapoFort="Go RDV coûte 19,99 € par mois de 1 à 3 personnes, et 29,99 € par mois dès la 4e, sans engagement."
      chapo="Rendez-vous illimités, sans commission, sans frais de mise en place." faq={faq} schema={[service]}>
      <Bloc titre="Ce qui est inclus">
        <Tableau entetes={["", "Salon", "Équipe"]} lignes={[
          ["Prix", "19,99 € / mois", "29,99 € / mois"],
          ["Personnes", "1 à 3", "4 et plus, sans limite"],
          ["Rendez-vous", "Illimités", "Illimités"],
          ["Page de réservation", { oui: "Oui" }, { oui: "Oui" }],
          ["Rappels et confirmations par e-mail", { oui: "Oui" }, { oui: "Oui" }],
          ["Agenda et lien par membre", { oui: "Oui" }, { oui: "Oui" }],
          ["Fichier clients (ordinateur)", { oui: "Oui" }, { oui: "Oui" }],
          ["Commission sur les rendez-vous", "Aucune", "Aucune"],
          ["Engagement", "Aucun", "Aucun"],
        ]} />
        <p className="s-note">TVA non applicable, art. 293 B du CGI. Paiement par carte, facture chaque mois.</p>
      </Bloc>
      <Bloc titre="Comment changer d’offre ?"><p>Vous n’avez rien à faire. Quand vous ajoutez une 4e personne, vous passez à l’offre Équipe ; si vous revenez à 3, vous repassez à l’offre Salon. La différence est calculée au prorata sur la facture suivante.</p></Bloc>
      <Bloc titre="Comment résilier ?"><p>Depuis votre espace, en 2 clics. L’abonnement s’arrête à la fin du mois déjà payé. Pas de lettre, pas de frais, pas de préavis.</p></Bloc>
      <Bloc titre="Combien coûtent les autres logiciels ?">
        <Tableau entetes={["Logiciel", "Prix publié"]} lignes={[
          ["Go RDV", "19,99 € / mois (1 à 3 personnes), 29,99 € dès 4"],
          ["Booksy", "59 € HT / mois + 10 € HT par membre"],
          ["Planity", "Non publié (sur devis)"],
          ["Treatwell", "Non publié, + 25 % sur les nouveaux clients de la place de marché"],
          ["Fresha", "19,95 $ / mois (1 personne) + 20 % sur les nouveaux clients de la place de marché"],
        ]} />
        <NoteErreur releve={`Prix relevés le ${RELEVE} sur les pages tarifs officielles de chaque outil, quand elles existent.`} />
        <a className="s-lien-simple" href="/comparatif/logiciels-reservation-barbier">Voir le comparatif des logiciels</a>
      </Bloc>
    </Article>
  );
}

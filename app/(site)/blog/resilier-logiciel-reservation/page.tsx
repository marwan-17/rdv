import type { Metadata } from "next";
import { Article, Bloc, Etapes, articleSchema, metaArticle, verifierSortie } from "@/components/site/Article";
import { article } from "@/lib/site/contenu";

const SLUG = "resilier-logiciel-reservation";
const CHEMIN = `/blog/${SLUG}`;
const A = article(SLUG);
const TITRE = A.titre;
const DESC = "Pour résilier un logiciel de réservation, tout dépend de votre contrat : durée d’engagement, préavis, reconduction tacite. Les règles qui protègent les consommateurs ne s’appliquent en général pas à un salon. La méthode.";
export const metadata: Metadata = metaArticle(SLUG, "Résilier son logiciel de réservation de salon : règles et méthode", DESC);
export const revalidate = 3600;

const METHODE = [
  "Retrouvez votre contrat et les conditions générales acceptées à l’inscription.",
  "Notez la durée d’engagement, la date de fin, le préavis et la façon de résilier prévue (en ligne, e-mail, courrier).",
  "Préparez la suite avant d’envoyer : nouvelle page de réservation prête, export de votre fichier clients si l’outil le permet.",
  "Envoyez la résiliation par le moyen prévu au contrat, en gardant une preuve (accusé de réception, capture, e-mail de confirmation).",
  "Vérifiez la dernière facture et l’arrêt des prélèvements le mois suivant.",
];

export default function Resilier() {
  verifierSortie(SLUG);
  const howto = { "@context": "https://schema.org", "@type": "HowTo", name: "Résilier son logiciel de réservation", step: METHODE.map((e, i) => ({ "@type": "HowToStep", position: i + 1, text: e })) };
  return (
    <Article chemin={CHEMIN} fil={[{ label: "Blog", href: "/blog" }, { label: "Résilier son logiciel de réservation" }]} titre={TITRE} auteur couverture={{ src: A.image, alt: A.alt }}
      chapoFort="Pour résilier un logiciel de réservation, c’est votre contrat qui fait la loi : durée d’engagement, préavis et façon de résilier."
      chapo="Un salon signe en tant que professionnel : les protections prévues pour les particuliers ne s’appliquent en général pas. Voici quoi vérifier et comment s’y prendre."
      faq={[
        { q: "La loi Chatel s’applique-t-elle à mon logiciel de salon ?", r: "En général non : ses règles sur la reconduction tacite protègent les consommateurs et certains non-professionnels. Un contrat signé pour votre activité relève surtout de ce qu’il prévoit. En cas de doute, demandez conseil à votre CMA ou à un juriste." },
        { q: "Peut-on résilier avant la fin de l’engagement ?", r: "Seulement si le contrat le prévoit, parfois avec des frais. Sinon, il faut aller au bout de la durée prévue." },
        { q: "Comment résilier Go RDV ?", r: "En ligne, depuis votre espace, en deux clics. L’abonnement s’arrête à la fin de la période déjà payée, sans frais." },
      ]}
      schema={[howto, articleSchema(TITRE, CHEMIN, DESC, { image: A.image, publie: A.dateIso })]}
      mention="Cet article donne des repères généraux, pas un avis juridique.">
      <Bloc titre="En bref">
        <ul className="s-liste">
          <li>Un logiciel pris pour votre salon est un <b>contrat entre professionnels</b> : on suit ce qu’il prévoit.</li>
          <li>Trois choses à vérifier : <b>l’engagement</b>, <b>le préavis</b>, <b>la reconduction</b>.</li>
          <li>On prépare le nouvel outil <b>avant</b> de résilier l’ancien.</li>
        </ul>
      </Bloc>
      <Bloc titre="Les 3 clauses à lire">
        <h3 className="s-h3">La durée d’engagement</h3><p>Sans engagement : vous arrêtez quand vous voulez, en général à la fin du mois payé. Avec engagement (12 mois, par exemple) : vous payez jusqu’au bout, sauf si le contrat prévoit une sortie anticipée.</p>
        <h3 className="s-h3">Le préavis</h3><p>Le délai entre votre demande et la fin effective. Un préavis d’un ou plusieurs mois veut dire qu’il faut s’y prendre tôt.</p>
        <h3 className="s-h3">La reconduction tacite</h3><p>Si rien n’est fait avant une certaine date, le contrat repart pour une nouvelle période. Notez cette date dans votre agenda, avec le préavis.</p>
      </Bloc>
      <Bloc titre="La méthode en 5 étapes">
        <Etapes etapes={METHODE} />
        <p>Pour ne perdre aucun client pendant le changement, suivez <a href="/blog/changer-logiciel-reservation">notre plan en 6 étapes</a>.</p>
      </Bloc>
      <Bloc titre="Avant de signer le prochain">
        <p>Posez trois questions et faites-vous confirmer les réponses par écrit : y a-t-il un engagement ? quel préavis ? comment résilier ? Chez Go RDV, la réponse tient en une ligne : <b>sans engagement, résiliation en ligne en deux clics</b>, l’abonnement s’arrête à la fin de la période payée. <a href="/tarifs">Voir les tarifs</a>.</p>
      </Bloc>
    </Article>
  );
}

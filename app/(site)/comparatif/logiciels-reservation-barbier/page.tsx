import type { Metadata } from "next";
import { Article, Bloc, NoteErreur, Tableau, articleSchema } from "@/components/site/Article";
import { RELEVE, SITE } from "@/lib/site/contenu";

const TITRE = "Les logiciels de réservation pour barbiers en 2027.";
const DESC = "Go RDV, Planity, Booksy, Treatwell, Fresha : prix publiés, place de marché, commissions et engagement. Le comparatif des logiciels de réservation pour barbiers.";
export const metadata: Metadata = { title: { absolute: "Logiciels de réservation pour barbier : comparatif 2027" }, description: DESC, alternates: { canonical: "/comparatif/logiciels-reservation-barbier" } };

const OUTILS = [
  { nom: "Go RDV", titre: "1. Go RDV : le plus simple", texte: "Une page de réservation à votre nom, en ligne en quelques minutes. Vos clients réservent sans compte. Pour qui : les barbiers qui ont déjà leurs clients et veulent un prix fixe." },
  { nom: "Planity", titre: "2. Planity : la place de marché", texte: "Très connu en France, avec une appli grand public qui amène des clients, une caisse et le paiement. Pour qui : les salons qui veulent de la visibilité et un outil complet. Tarifs sur devis." },
  { nom: "Booksy", titre: "3. Booksy : l’appli complète", texte: "Agenda, place de marché, paiements et marketing. 59 € HT par mois, sans engagement selon Booksy. Pour qui : les barbiers qui veulent tout dans une appli." },
  { nom: "Treatwell", titre: "4. Treatwell : pour les nouveaux clients", texte: "Une grande place de marché européenne. Commission de 25 % sur les nouveaux clients venus par Treatwell. Pour qui : les salons qui veulent remplir leur agenda." },
  { nom: "Fresha", titre: "5. Fresha : abonnement par membre", texte: "18,95 € HT par mois en solo, 12,95 € HT par membre en équipe, plus des frais sur les paiements. Pas de commission sur les nouveaux clients en France pour l’instant. Pour qui : les salons qui encaissent beaucoup en ligne." },
];

export default function Comparatif() {
  const liste = { "@context": "https://schema.org", "@type": "ItemList", name: "Logiciels de réservation pour barbiers", itemListElement: OUTILS.map((o, i) => ({ "@type": "ListItem", position: i + 1, name: o.nom })) };
  return (
    <Article chemin="/comparatif/logiciels-reservation-barbier" fil={[{ label: "Comparer", href: "/comparer" }, { label: "Logiciels pour barbiers" }]} titre={TITRE} auteur
      chapoFort="Pour un barbier qui veut seulement une page de réservation, Go RDV est, de ces cinq outils, le moins cher à prix affiché pour 2 ou 3 personnes : 19,99 € par mois, sans engagement."
      chapo="Si vous cherchez aussi une caisse, du paiement ou une place de marché, Planity, Booksy, Treatwell ou Fresha en font plus. Voici le comparatif."
      faq={[
        { q: "Quel est le logiciel le moins cher pour un barbier ?", r: "Dans ce comparatif, parmi les outils qui publient leur prix et pour 2 ou 3 personnes, c’est Go RDV : 19,99 € par mois, sans commission. Il existe aussi de petits outils moins chers pour un barbier seul, à partir de 9,99 € par mois : voir notre comparatif des logiciels à moins de 20 €." },
        { q: "Faut-il une place de marché ?", r: "Pas forcément. Si vos clients vous trouvent déjà sur Google ou Instagram, une page de réservation suffit." },
      ]}
      schema={[articleSchema(TITRE, "/comparatif/logiciels-reservation-barbier", DESC), liste, { "@context": "https://schema.org", "@type": "WebPage", url: `${SITE}/comparatif/logiciels-reservation-barbier` }]}
      mention="Marques citées propriété de leurs détenteurs. Go RDV n’est affilié à aucun des outils comparés.">
      <Bloc titre="Le tableau en un coup d’œil">
        <Tableau entetes={["Logiciel", "Prix publié", "Place de marché", "Commission nouveaux clients"]} lignes={[
          ["Go RDV", "19,99 € / mois", { non: "Non" }, "Non"],
          ["Booksy", "59 € HT / mois + 10 € HT / membre", { oui: "Oui" }, "Non (selon Booksy)"],
          ["Planity", "Non publié", { oui: "Oui" }, "Non (selon Planity)"],
          ["Treatwell", "Non publié", { oui: "Oui" }, "25 %"],
          ["Fresha", "18,95 € HT / mois (1 personne)", { oui: "Oui" }, "Pas en France (selon Fresha)"],
        ]} />
        <NoteErreur releve={`Prix relevés le ${RELEVE} sur les sites officiels (biz.booksy.com ; fresha.com/fr/pricing le 22 décembre 2026) et des sources publiques pour Treatwell.`} />
      </Bloc>
      {OUTILS.map((o) => <Bloc key={o.nom} titre={o.titre}><p>{o.texte}</p></Bloc>)}
      <Bloc titre="Un budget de moins de 20 € ?"><p>Nous avons aussi comparé six petits logiciels à prix affiché : <a href="/comparatif/logiciel-reservation-moins-de-20-euros">les logiciels de réservation à moins de 20 € par mois</a>.</p></Bloc>
      <Bloc titre="Notre méthode"><p>Nous éditons Go RDV : ce comparatif n’est donc pas neutre. Pour rester juste, nous ne citons que des prix publiés par les éditeurs, nous datons chaque relevé et nous corrigeons toute erreur signalée sous 48 h.</p></Bloc>
    </Article>
  );
}

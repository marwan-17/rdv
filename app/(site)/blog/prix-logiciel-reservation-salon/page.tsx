import type { Metadata } from "next";
import { Article, Bloc, articleSchema, metaArticle, verifierSortie } from "@/components/site/Article";
import { RELEVE, article } from "@/lib/site/contenu";

const TITRE = "Combien coûte un logiciel de réservation pour salon en 2027 ?";
const DESC = "Un logiciel de réservation pour salon coûte de 0 à plus de 100 € par mois : abonnement, commissions et frais de paiement. Comment calculer le vrai prix.";
const A = article("prix-logiciel-reservation-salon");
export const metadata: Metadata = metaArticle("prix-logiciel-reservation-salon", "Prix d’un logiciel de réservation pour salon en 2027", DESC);
export const revalidate = 3600;

export default function GuidePrix() {
  verifierSortie("prix-logiciel-reservation-salon");
  return (
    <Article chemin="/blog/prix-logiciel-reservation-salon" fil={[{ label: "Blog", href: "/blog" }, { label: "Prix d’un logiciel de réservation" }]} titre={TITRE} auteur couverture={{ src: A.image, alt: A.alt }}
      chapoFort="Un logiciel de réservation pour salon coûte de 0 à plus de 100 € par mois, selon trois choses : l’abonnement, les commissions et les frais de paiement."
      chapo="Voici comment calculer le vrai prix."
      faq={[{ q: "Existe-t-il des logiciels gratuits ?", r: "Certains ont une offre gratuite, financée par des commissions ou des frais de paiement. Calculez le coût total sur un an." }]}
      schema={[articleSchema(TITRE, "/blog/prix-logiciel-reservation-salon", DESC, { image: A.image })]}
      mention={`Prix relevés le ${RELEVE} sur les pages officielles des éditeurs.`}>
      <Bloc titre="Les 3 coûts à additionner">
        <h3 className="s-h3">L’abonnement</h3><p>Prix fixe par mois, parfois par membre. Exemple : Go RDV 19,99 €, Booksy 59 € HT.</p>
        <h3 className="s-h3">Les commissions</h3><p>Certaines places de marché prennent un pourcentage sur les nouveaux clients qu’elles vous envoient. Fresha en prend un dans certains pays, mais pas en France pour l’instant (selon son centre d’aide). Demandez toujours le détail par écrit.</p>
        <h3 className="s-h3">Les frais de paiement</h3><p>Si vous encaissez en ligne : environ 1,5 à 3 % par transaction selon l’outil.</p>
      </Bloc>
      <Bloc titre="Un exemple chiffré"><p>Un salon de 2 personnes, sans place de marché ni paiement en ligne : avec Go RDV, 19,99 € par mois, soit 239,88 € par an. Avec Booksy : 59 € HT + 10 € HT pour le 2e membre, soit 69 € HT par mois.</p></Bloc>
      <Bloc titre="Les questions à poser avant de signer">
        <ul className="s-liste">
          <li>Le prix est-il affiché, ou sur devis ?</li><li>Y a-t-il un engagement, et comment résilier ?</li><li>Combien coûte chaque membre en plus ?</li><li>Y a-t-il des commissions sur les rendez-vous ?</li><li>Mes clients doivent-ils créer un compte ?</li>
        </ul>
      </Bloc>
    </Article>
  );
}

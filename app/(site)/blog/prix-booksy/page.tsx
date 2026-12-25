import type { Metadata } from "next";
import { Article, Bloc, NoteErreur, Tableau, articleSchema, metaArticle, verifierSortie } from "@/components/site/Article";
import { article } from "@/lib/site/contenu";

const SLUG = "prix-booksy";
const CHEMIN = `/blog/${SLUG}`;
const A = article(SLUG);
const TITRE = A.titre;
const DESC = "Booksy coûte 59 € HT par mois, plus 10 € HT par membre en plus, sans engagement, avec 7 jours d’essai. Paiements : 1,5 % + 0,25 € HT en ligne. Le calcul selon la taille du salon.";
export const metadata: Metadata = metaArticle(SLUG, "Prix de Booksy en 2027 : 59 € HT par mois, et le reste ?", DESC);
export const revalidate = 3600;

const TAILLES = [1, 2, 3, 4, 6];

export default function PrixBooksy() {
  verifierSortie(SLUG);
  return (
    <Article chemin={CHEMIN} fil={[{ label: "Blog", href: "/blog" }, { label: "Prix de Booksy" }]} titre={TITRE} auteur couverture={{ src: A.image, alt: A.alt }}
      chapoFort="Booksy coûte 59 € HT par mois, plus 10 € HT par membre de l’équipe en plus, sans engagement."
      chapo="Les rappels sont inclus ; les paiements par carte sont facturés à la transaction. Voici le calcul selon la taille de votre salon."
      faq={[
        { q: "Combien coûte Booksy par mois ?", r: "59 € HT par mois pour le premier utilisateur, plus 10 € HT par mois par membre supplémentaire, selon la page tarifs de Booksy." },
        { q: "Booksy a-t-il un engagement ?", r: "Non, selon Booksy : c’est un abonnement mensuel résiliable à tout moment, avec 7 jours d’essai sans carte." },
        { q: "Booksy prend-il une commission ?", r: "Booksy indique ne pas prendre de commission sur les nouveaux clients. Les paiements par carte ont des frais : 1,5 % + 0,25 € HT en ligne." },
      ]}
      schema={[articleSchema(TITRE, CHEMIN, DESC, { image: A.image, publie: A.dateIso })]}
      mention="Article indépendant, non affilié à Booksy, écrit par l’équipe de Go RDV.">
      <Bloc titre="En bref">
        <ul className="s-liste">
          <li><b>59 € HT par mois</b>, plus <b>10 € HT par membre</b> en plus.</li>
          <li>Sans engagement, 7 jours d’essai, confirmations et rappels inclus.</li>
          <li>Frais sur les paiements par carte si vous encaissez avec Booksy.</li>
        </ul>
      </Bloc>
      <Bloc titre="Le prix selon la taille du salon">
        <Tableau entetes={["Personnes dans l’équipe", "Par mois (HT)", "Par an (HT)"]} lignes={TAILLES.map((n) => {
          const mois = 59 + 10 * (n - 1);
          return [`${n}`, `${mois} €`, `${(mois * 12).toLocaleString("fr-FR")} €`];
        })} />
        <NoteErreur releve="Calcul à partir des prix relevés le 21 décembre 2026 sur biz.booksy.com/fr-fr/tarifs, hors frais de paiement." />
      </Bloc>
      <Bloc titre="Les frais en plus">
        <ul className="s-liste">
          <li><b>Paiement en ligne</b> : 1,5 % + 0,25 € HT par transaction.</li>
          <li><b>Paiement sur téléphone (Tap to Pay)</b> : 1,19 % + 0,20 € HT.</li>
          <li><b>Virement en 30 minutes</b> : 1,5 %.</li>
          <li><b>SMS marketing</b> : 100 par mois inclus ; les confirmations et rappels sont toujours gratuits.</li>
        </ul>
        <p>Booksy est un outil complet : appli client, paiement, marketing. Si vous utilisez tout ça, le prix se justifie. Si vous voulez seulement une page de réservation, c’est beaucoup.</p>
      </Bloc>
      <Bloc titre="Comparer avec un prix fixe">
        <p>Go RDV coûte <b>19,99 € par mois</b> pour 1 à 3 personnes et <b>29,99 €</b> dès 4 (TVA non applicable), sans engagement. Pas d’appli client, de caisse ni de paiement en ligne : une page de réservation simple, avec rappel par e-mail. <a href="/alternative-booksy">Go RDV face à Booksy</a>.</p>
      </Bloc>
    </Article>
  );
}

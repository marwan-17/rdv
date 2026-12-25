import type { Metadata } from "next";
import { Article, Bloc, NoteErreur, Tableau, articleSchema, metaArticle, verifierSortie } from "@/components/site/Article";
import { article } from "@/lib/site/contenu";

const SLUG = "fresha-gratuit";
const CHEMIN = `/blog/${SLUG}`;
const A = article(SLUG);
const TITRE = A.titre;
const DESC = "Fresha n’est pas gratuit : en France, sa page tarifs affiche 18,95 € HT par mois en solo et 12,95 € HT par membre en équipe, plus des frais sur les paiements. Pas de commission sur les nouveaux clients en France pour l’instant.";
export const metadata: Metadata = metaArticle(SLUG, "Fresha est-il gratuit ? Prix en France en 2027", DESC);
export const revalidate = 3600;

export default function FreshaGratuit() {
  verifierSortie(SLUG);
  return (
    <Article chemin={CHEMIN} fil={[{ label: "Blog", href: "/blog" }, { label: "Fresha est-il gratuit ?" }]} titre={TITRE} auteur couverture={{ src: A.image, alt: A.alt }}
      chapoFort="Non. En France, Fresha affiche un abonnement de 18,95 € HT par mois en solo et 12,95 € HT par membre en équipe, plus des frais sur les paiements. Sa commission sur les nouveaux clients de la place de marché ne s’applique pas en France pour l’instant."
      chapo="Voici le détail, et ce que ça donne sur un an pour un petit salon."
      faq={[
        { q: "Fresha est-il gratuit pour les salons ?", r: "Non. Sa page tarifs en France affiche des abonnements payants : 18,95 € HT par mois pour un indépendant, 12,95 € HT par membre pour une équipe, avec un essai de 7 jours." },
        { q: "Fresha prend-il une commission en France ?", r: "Pas pour l’instant. Selon son centre d’aide, les frais sur les nouveaux clients de la place de marché s’appliquent dans une liste de pays (Royaume-Uni, États-Unis, Suisse, Irlande…) qui ne comprend pas la France." },
        { q: "Fresha a-t-il un engagement ?", r: "Non, selon sa page tarifs : abonnement mensuel, sans contrat de longue durée." },
      ]}
      schema={[articleSchema(TITRE, CHEMIN, DESC, { image: A.image, publie: A.dateIso })]}
      mention="Article indépendant, non affilié à Fresha, écrit par l’équipe de Go RDV.">
      <Bloc titre="En bref">
        <ul className="s-liste">
          <li>Fresha a longtemps été connu comme « le logiciel gratuit ». Ce n’est plus le cas : il y a un abonnement.</li>
          <li>Deux coûts s’additionnent en France : <b>l’abonnement</b> (par membre en équipe) et <b>les frais de paiement</b> si vous encaissez avec Fresha. Les SMS au-delà du quota sont payants.</li>
          <li>Les prix sont affichés hors TVA (20 %).</li>
        </ul>
      </Bloc>
      <Bloc titre="Ce que dit la page tarifs de Fresha en France">
        <Tableau entetes={["", "Fresha"]} lignes={[
          ["Indépendant (1 personne)", "18,95 € HT / mois"],
          ["Équipe", "12,95 € HT / mois par membre réservable"],
          ["Essai", "7 jours"],
          ["Nouveau client de la place de marché", "Pas de frais en France pour l’instant"],
          ["SMS et WhatsApp", "20 gratuits par mois (par membre en équipe), puis 0,10 € le SMS"],
          ["Paiement en ligne", "1,29 % + 0,15 €"],
          ["Paiement sur place", "0,59 % + 0,15 €"],
          ["Terminal de carte", "Dès 7,95 € / mois ou 119 €"],
        ]} />
        <NoteErreur releve="Informations relevées le 22 décembre 2026 sur fresha.com/fr/pricing (prix hors TVA de 20 %) et dans le centre d’aide de Fresha (pays où s’appliquent les frais sur les nouveaux clients)." />
      </Bloc>
      <Bloc titre="Le calcul pour un petit salon">
        <p>Prenons un salon de 2 personnes. Abonnement : 2 × 12,95 € = 25,90 € HT, soit <b>31,08 € TTC par mois</b>, environ 373 € TTC par an. S’y ajoutent les frais de paiement si vous encaissez avec Fresha, et les SMS au-delà des 40 gratuits par mois.</p>
        <p>Pour un indépendant seul : 18,95 € HT, soit 22,74 € TTC par mois. Si vous utilisez la caisse, le terminal et le paiement en ligne, Fresha en fait plus qu’un simple outil de réservation : à vous de voir si vous en avez besoin. <a href="/blog/logiciel-reservation-gratuit-salon">Notre méthode pour comparer les coûts</a>.</p>
      </Bloc>
      <Bloc titre="Si vous voulez un prix fixe">
        <p>Go RDV coûte <b>19,99 € par mois</b> pour 1 à 3 personnes (29,99 € dès 4), TVA non applicable, sans engagement, sans frais de paiement puisqu’il n’encaisse pas, et avec un prix qui ne change pas selon le nombre de personnes jusqu’à 3. Vos clients réservent depuis votre fiche Google ou votre Instagram. Le comparatif complet : <a href="/alternative-fresha">Go RDV face à Fresha</a>.</p>
      </Bloc>
    </Article>
  );
}

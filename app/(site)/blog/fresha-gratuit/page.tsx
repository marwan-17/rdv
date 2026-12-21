import type { Metadata } from "next";
import { Article, Bloc, NoteErreur, Tableau, articleSchema, metaArticle, verifierSortie } from "@/components/site/Article";
import { article } from "@/lib/site/contenu";

const SLUG = "fresha-gratuit";
const CHEMIN = `/blog/${SLUG}`;
const A = article(SLUG);
const TITRE = A.titre;
const DESC = "Fresha n’est plus gratuit : sa page tarifs affiche 19,95 $ par mois en solo, 14,95 $ par membre en équipe, 20 % sur les nouveaux clients de sa place de marché (minimum 6 $) et des frais de paiement.";
export const metadata: Metadata = metaArticle(SLUG, "Fresha est-il gratuit ? Prix et commissions en 2027", DESC);
export const revalidate = 3600;

export default function FreshaGratuit() {
  verifierSortie(SLUG);
  return (
    <Article chemin={CHEMIN} fil={[{ label: "Blog", href: "/blog" }, { label: "Fresha est-il gratuit ?" }]} titre={TITRE} auteur couverture={{ src: A.image, alt: A.alt }}
      chapoFort="Non. Fresha affiche aujourd’hui un abonnement (19,95 $ par mois en solo, 14,95 $ par membre en équipe), une commission de 20 % sur les nouveaux clients de sa place de marché et des frais sur les paiements."
      chapo="Voici le détail, et ce que ça donne sur un an pour un petit salon."
      faq={[
        { q: "Fresha est-il gratuit pour les salons ?", r: "Non. Sa page tarifs affiche des abonnements payants (19,95 $ par mois pour un indépendant, 14,95 $ par membre pour une équipe), avec un essai de 7 jours." },
        { q: "Quelle commission prend Fresha ?", r: "20 % sur la première visite d’un nouveau client venu de sa place de marché, avec un minimum de 6 $. Les clients qui reviennent ne sont pas facturés." },
        { q: "Fresha a-t-il un engagement ?", r: "Selon sa page tarifs, il n’y a pas de contrat de longue durée." },
      ]}
      schema={[articleSchema(TITRE, CHEMIN, DESC, { image: A.image, publie: A.dateIso })]}
      mention="Article indépendant, non affilié à Fresha, écrit par l’équipe de Go RDV.">
      <Bloc titre="En bref">
        <ul className="s-liste">
          <li>Fresha a longtemps été connu comme « le logiciel gratuit ». Ce n’est plus le cas.</li>
          <li>Trois coûts s’additionnent : <b>l’abonnement</b>, <b>la commission</b> sur les nouveaux clients, <b>les frais de paiement</b>.</li>
          <li>Les prix sont affichés en dollars sur la page officielle : le montant en euros peut différer.</li>
        </ul>
      </Bloc>
      <Bloc titre="Ce que dit la page tarifs de Fresha">
        <Tableau entetes={["", "Fresha"]} lignes={[
          ["Indépendant (1 personne)", "19,95 $ / mois"],
          ["Équipe", "14,95 $ / mois par membre réservable"],
          ["Essai", "7 jours"],
          ["Nouveau client de la place de marché", "20 % de la 1re visite, minimum 6 $"],
          ["Client qui revient", "Pas de commission"],
          ["Paiement en ligne", "2,79 % + 0,20 $"],
          ["Paiement sur place", "2,29 % + 0,20 $"],
          ["Terminal de carte", "Dès 8,95 $ / mois ou 139 $"],
        ]} />
        <NoteErreur releve="Informations relevées le 21 décembre 2026 sur fresha.com/pricing, hors taxes locales." />
      </Bloc>
      <Bloc titre="Le calcul pour un petit salon">
        <p>Prenons un salon de 2 personnes qui reçoit 6 nouveaux clients par mois via la place de marché, avec une prestation à 30 $. Abonnement : 2 × 14,95 $ = 29,90 $. Commission : 6 × 30 $ × 20 % = 36 $. Total : <b>environ 66 $ par mois</b>, hors frais de paiement, soit près de 790 $ par an.</p>
        <p>Si ces nouveaux clients remplissent des créneaux vides, ça peut valoir le coup. Si votre agenda est déjà plein, vous payez une commission sur des clients dont vous n’aviez pas besoin. <a href="/blog/logiciel-reservation-gratuit-salon">Notre méthode pour faire ce calcul</a>.</p>
      </Bloc>
      <Bloc titre="Si vous voulez un prix fixe">
        <p>Go RDV coûte <b>19,99 € par mois</b> pour 1 à 3 personnes (29,99 € dès 4), sans commission, sans engagement, sans frais de paiement puisqu’il n’encaisse pas. Vos clients réservent depuis votre fiche Google ou votre Instagram. Le comparatif complet : <a href="/alternative-fresha">Go RDV face à Fresha</a>.</p>
      </Bloc>
    </Article>
  );
}

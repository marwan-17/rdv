import type { Metadata } from "next";
import { Article, Bloc, NoteErreur, Tableau, articleSchema, metaArticle, verifierSortie } from "@/components/site/Article";
import { article } from "@/lib/site/contenu";

const SLUG = "planity-ou-booksy";
const CHEMIN = `/blog/${SLUG}`;
const A = article(SLUG);
const TITRE = A.titre;
const DESC = "Planity ou Booksy ? Booksy affiche son prix (59 € HT par mois) ; Planity fonctionne sur devis, avec caisse et terminal. Les deux annoncent être sans engagement. Le comparatif point par point pour un petit salon.";
export const metadata: Metadata = metaArticle(SLUG, "Planity ou Booksy : le comparatif pour un petit salon (2027)", DESC);
export const revalidate = 3600;

export default function PlanityOuBooksy() {
  verifierSortie(SLUG);
  return (
    <Article chemin={CHEMIN} fil={[{ label: "Blog", href: "/blog" }, { label: "Planity ou Booksy" }]} titre={TITRE} auteur maj={A.maj} couverture={{ src: A.image, alt: A.alt }}
      chapoFort="Booksy affiche son prix (59 € HT par mois) ; Planity fonctionne sur devis, avec des formules qui incluent caisse et terminal de paiement."
      chapo="Les deux ont une place de marché et annoncent être sans engagement. Le bon choix dépend surtout de votre besoin en caisse et de votre envie de connaître le prix avant d’appeler."
      faq={[
        { q: "Planity ou Booksy, lequel est le moins cher ?", r: "On ne peut pas comparer sans devis : Booksy affiche 59 € HT par mois plus 10 € HT par membre, Planity ne publie pas ses prix. Demandez un devis écrit à Planity et ramenez les deux à un coût sur 12 mois." },
        { q: "Planity et Booksy prennent-ils une commission ?", r: "Les deux indiquent ne pas prendre de commission sur les rendez-vous. Des frais s’appliquent sur les paiements par carte si vous utilisez leurs outils d’encaissement." },
        { q: "Existe-t-il une option plus simple que Planity et Booksy ?", r: "Oui. Si vous n’avez pas besoin de place de marché ni de caisse, une page de réservation simple comme Go RDV coûte 19,99 € par mois, sans engagement." },
      ]}
      schema={[articleSchema(TITRE, CHEMIN, DESC, { image: A.image, publie: A.dateIso, maj: A.maj?.iso })]}
      mention="Article écrit par l’équipe de Go RDV, un concurrent de Planity et de Booksy, sans lien avec eux.">
      <Bloc titre="En bref">
        <ul className="s-liste">
          <li><b>Prenez Planity</b> si vous voulez une caisse et un terminal de paiement du même fournisseur, et un accompagnement par un conseiller.</li>
          <li><b>Prenez Booksy</b> si vous voulez connaître le prix tout de suite, avant de parler à un conseiller.</li>
          <li><b>Prenez ni l’un ni l’autre</b> si vos clients vous trouvent déjà et que vous voulez seulement qu’ils réservent seuls.</li>
        </ul>
      </Bloc>
      <Bloc titre="Le comparatif point par point">
        <Tableau entetes={["", "Planity", "Booksy"]} lignes={[
          ["Prix de l’abonnement", "Non publié, sur devis", "59 € HT / mois"],
          ["Membre en plus", "Selon devis", "10 € HT / mois"],
          ["Essai gratuit", "Non publié", "7 jours"],
          ["Engagement", "Sans engagement (selon Planity)", "Sans engagement (selon Booksy)"],
          ["Commission sur les rendez-vous", "Aucune (selon Planity)", "Aucune (selon Booksy)"],
          ["Place de marché", { oui: "Oui, appli et site Planity" }, { oui: "Oui, appli Booksy" }],
          ["Caisse et terminal", { oui: "Oui, selon la formule" }, { oui: "Paiement mobile (Tap to Pay)" }],
          ["SMS", "300 rappels par mois inclus", "Rappels inclus + 100 SMS marketing / mois"],
        ]} />
        <NoteErreur releve="Informations relevées sur biz.booksy.com le 21 décembre 2026 et sur info.planity.com/tarifs le 23 décembre 2026." />
      </Bloc>
      <Bloc titre="Un exemple pour un salon de 2 personnes">
        <p>Avec Booksy : 59 € HT + 10 € HT pour le 2e membre, soit <b>69 € HT par mois</b>, 828 € HT par an, hors frais de paiement. Avec Planity : il faut le devis. Posez-lui <a href="/blog/prix-planity">les 8 questions à poser au conseiller</a>, puis comparez les deux totaux sur 12 mois.</p>
      </Bloc>
      <Bloc titre="La troisième option">
        <p>Planity et Booksy font beaucoup de choses. Si vous n’utilisez ni la place de marché ni la caisse, vous payez pour des fonctions qui dorment. Go RDV fait une seule chose : une page où vos clients réservent seuls, depuis votre fiche Google ou votre Instagram, sans créer de compte. <b>19,99 € par mois</b> pour 1 à 3 personnes, sans engagement. Comparatifs détaillés : <a href="/alternative-planity">Go RDV face à Planity</a> et <a href="/alternative-booksy">Go RDV face à Booksy</a>.</p>
      </Bloc>
    </Article>
  );
}

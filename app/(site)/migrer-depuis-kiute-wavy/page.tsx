import type { Metadata } from "next";
import { Article, Bloc, Etapes, Tableau } from "@/components/site/Article";

export const metadata: Metadata = {
  title: "Vous utilisiez Kiute ou Wavy ? Ce qu’ils sont devenus",
  description: "Kiute a été racheté par Booksy fin 2021, Wavy est devenu Treatwell Expert. Si le nouvel outil ne vous convient pas, Go RDV est une page de réservation à 19,99 € par mois.",
  alternates: { canonical: "/migrer-depuis-kiute-wavy" },
};

export default function KiuteWavy() {
  return (
    <Article chemin="/migrer-depuis-kiute-wavy" fil={[{ label: "Comparer", href: "/comparer" }, { label: "Kiute et Wavy" }]} titre="Vous utilisiez Kiute ou Wavy ?" auteur
      chapoFort="Kiute a été racheté par Booksy fin 2021, et Wavy est devenu Treatwell Expert."
      chapo="Si le nouvel outil ne vous convient pas, Go RDV est une page de réservation simple à 19,99 € par mois, sans engagement."
      faq={[{ q: "Go RDV reprend-il mes données Kiute ou Wavy ?", r: "Pas automatiquement pour l’instant. Vous recréez vos prestations en quelques minutes : elles sont déjà pré-remplies pour votre métier." }]}
      mention="Kiute, Wavy, Booksy et Treatwell sont des marques de leurs propriétaires. Go RDV n’est affilié à aucune d’elles.">
      <Bloc titre="Ce qui a changé">
        <Tableau entetes={["Ancien outil", "Ce qu’il est devenu", "Source"]} lignes={[
          ["Kiute", "Racheté par Booksy (fin 2021)", "Presse économique, Booksy"],
          ["Wavy", "Le site redirige vers Treatwell Expert", "Site de Wavy"],
        ]} />
      </Bloc>
      <Bloc titre="Passer à Go RDV en 3 étapes"><Etapes etapes={["Notez vos prestations, vos prix et vos horaires.", "Créez votre page Go RDV : tout est pré-rempli pour votre métier.", "Mettez votre nouveau lien sur votre fiche Google et votre Instagram."]} /></Bloc>
      <Bloc titre="Et mes clients et mes rendez-vous ?"><p>Vous saisissez vos rendez-vous à venir dans votre agenda Go RDV, en deux touches chacun. L’import automatique d’un fichier clients n’est pas encore disponible.</p></Bloc>
    </Article>
  );
}

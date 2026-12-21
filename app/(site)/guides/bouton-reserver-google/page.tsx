import type { Metadata } from "next";
import { Article, Bloc, Etapes, articleSchema } from "@/components/site/Article";

const TITRE = "Comment ajouter un bouton Réserver sur sa fiche Google ?";
const DESC = "Dans votre fiche Google, ouvrez « Modifier le profil », puis « Liens de réservation », et collez l’adresse de votre page. Le guide étape par étape.";
const ETAPES = [
  "Ouvrez business.google.com et choisissez votre établissement.",
  "Cliquez sur « Modifier le profil ».",
  "Allez dans « Liens de réservation » (ou « Réservations »).",
  "Collez votre lien, par exemple go-rdv.app/maison-fade.",
  "Enregistrez. Google vérifie le lien, puis l’affiche.",
];
export const metadata: Metadata = { title: { absolute: "Ajouter un bouton Réserver sur Google (2027)" }, description: DESC, alternates: { canonical: "/guides/bouton-reserver-google" } };

export default function GuideGoogle() {
  const howto = { "@context": "https://schema.org", "@type": "HowTo", name: TITRE, totalTime: "PT5M", step: ETAPES.map((e, i) => ({ "@type": "HowToStep", position: i + 1, text: e })) };
  return (
    <Article chemin="/guides/bouton-reserver-google" fil={[{ label: "Guides", href: "/guides" }, { label: "Bouton Réserver sur Google" }]} titre={TITRE} auteur
      chapoFort="Dans votre fiche Google, ouvrez « Modifier le profil », puis « Liens de réservation », et collez l’adresse de votre page de réservation."
      chapo="Le bouton apparaît sur Google Maps et dans la recherche, en général sous quelques jours."
      faq={[{ q: "Est-ce gratuit ?", r: "Oui, ajouter un lien de réservation sur sa fiche Google est gratuit." }]}
      schema={[howto, articleSchema(TITRE, "/guides/bouton-reserver-google", DESC)]}>
      <Bloc titre="Étape par étape"><Etapes etapes={ETAPES} /></Bloc>
      <Bloc titre="Le lien ne s’affiche pas ?"><p>Vérifiez que votre fiche est validée, que le lien s’ouvre bien sur téléphone, et attendez quelques jours. Google peut aussi afficher en priorité ses partenaires « Réserver avec Google ».</p></Bloc>
      <Bloc titre="Et sur Instagram ?"><p>Dans « Modifier le profil », ajoutez votre lien dans « Liens », ou utilisez le bouton d’action « Réserver ».</p></Bloc>
    </Article>
  );
}

import type { Metadata } from "next";
import { Article, Bloc, Etapes, articleSchema, metaArticle, verifierSortie } from "@/components/site/Article";
import { article, estPublie } from "@/lib/site/contenu";

const TITRE = "Comment ajouter un bouton Réserver sur sa fiche Google ?";
const DESC = "Dans votre fiche Google, ouvrez « Modifier le profil », puis « Liens de réservation », et collez l’adresse de votre page. Le guide étape par étape.";
const ETAPES = [
  "Ouvrez business.google.com et choisissez votre établissement.",
  "Cliquez sur « Modifier le profil ».",
  "Allez dans « Liens de réservation » (ou « Réservations »).",
  "Collez votre lien, par exemple go-rdv.app/maison-fade.",
  "Enregistrez. Google vérifie le lien, puis l’affiche.",
];
const A = article("bouton-reserver-google");
export const metadata: Metadata = metaArticle("bouton-reserver-google", "Ajouter un bouton Réserver sur Google (2027)", DESC);
export const revalidate = 3600;

export default function GuideGoogle() {
  verifierSortie("bouton-reserver-google");
  const howto = { "@context": "https://schema.org", "@type": "HowTo", name: TITRE, totalTime: "PT5M", step: ETAPES.map((e, i) => ({ "@type": "HowToStep", position: i + 1, text: e })) };
  return (
    <Article chemin="/blog/bouton-reserver-google" fil={[{ label: "Blog", href: "/blog" }, { label: "Bouton Réserver sur Google" }]} titre={TITRE} auteur couverture={{ src: A.image, alt: A.alt }}
      chapoFort="Dans votre fiche Google, ouvrez « Modifier le profil », puis « Liens de réservation », et collez l’adresse de votre page de réservation."
      chapo="Le bouton apparaît sur Google Maps et dans la recherche, en général sous quelques jours."
      faq={[{ q: "Est-ce gratuit ?", r: "Oui, ajouter un lien de réservation sur sa fiche Google est gratuit." }]}
      schema={[howto, articleSchema(TITRE, "/blog/bouton-reserver-google", DESC, { image: A.image })]}>
      <Bloc titre="Étape par étape"><Etapes etapes={ETAPES} /></Bloc>
      <Bloc titre="Le lien ne s’affiche pas ?"><p>Vérifiez que votre fiche est validée, que le lien s’ouvre bien sur téléphone, et attendez quelques jours. Google peut aussi afficher en priorité ses partenaires « Réserver avec Google ».</p></Bloc>
      <Bloc titre="Et sur Instagram ?"><p>Dans « Modifier le profil », ajoutez votre lien dans « Liens » : il apparaît sous votre bio. Le bouton d’action « Réserver » d’Instagram ne fonctionne qu’avec les partenaires de Meta. {estPublie(article("bouton-reserver-instagram")) ? <a href="/blog/bouton-reserver-instagram">Le guide Instagram complet</a> : null}</p></Bloc>
    </Article>
  );
}

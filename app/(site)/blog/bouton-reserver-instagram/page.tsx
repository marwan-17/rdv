import type { Metadata } from "next";
import { Article, Bloc, Etapes, Figure, articleSchema, metaArticle, verifierSortie } from "@/components/site/Article";
import { article } from "@/lib/site/contenu";

const SLUG = "bouton-reserver-instagram";
const CHEMIN = `/blog/${SLUG}`;
const A = article(SLUG);
const TITRE = A.titre;
const DESC = "Sur Instagram, mettez votre lien de réservation dans « Liens » (sous la bio) et dans vos stories. Le bouton d’action « Réserver » ne marche qu’avec les partenaires de Meta. Le guide pas à pas.";
export const metadata: Metadata = metaArticle(SLUG, "Lien de réservation sur Instagram : bio, stories, bouton Réserver (2027)", DESC);
export const revalidate = 3600;

const BIO = [
  "Ouvrez Instagram, allez sur votre profil et touchez « Modifier le profil ».",
  "Touchez « Liens », puis « Ajouter un lien externe ».",
  "Collez l’adresse de votre page de réservation (par exemple go-rdv.app/maison-fade) et donnez-lui un titre : « Réserver ».",
  "Enregistrez. Le lien apparaît sous votre bio, cliquable par tous.",
];

export default function BoutonInstagram() {
  verifierSortie(SLUG);
  const howto = { "@context": "https://schema.org", "@type": "HowTo", name: "Ajouter son lien de réservation dans la bio Instagram", totalTime: "PT5M", step: BIO.map((e, i) => ({ "@type": "HowToStep", position: i + 1, text: e })) };
  return (
    <Article chemin={CHEMIN} fil={[{ label: "Blog", href: "/blog" }, { label: "Lien de réservation sur Instagram" }]} titre={TITRE} auteur couverture={{ src: A.image, alt: A.alt }}
      chapoFort="Sur Instagram, mettez votre lien de réservation dans « Liens », sous votre bio, et dans vos stories avec le sticker Lien."
      chapo="Le bouton d’action « Réserver » existe aussi, mais il ne fonctionne qu’avec les services partenaires de Meta. Voici comment faire dans les deux cas."
      faq={[
        { q: "Comment mettre un bouton Réserver sur Instagram ?", r: "Avec un compte professionnel, dans « Modifier le profil », puis « Boutons d’action ». Il faut choisir un service partenaire de Meta dans la liste proposée. Sinon, mettez votre lien de réservation dans « Liens »." },
        { q: "Peut-on mettre n’importe quel lien dans le bouton Réserver ?", r: "Non. Le bouton d’action ne propose que les partenaires de Meta. Un lien de réservation libre se met dans la bio (« Liens ») ou dans une story." },
        { q: "Faut-il un compte professionnel Instagram ?", r: "Pour les boutons d’action, oui. Pour le lien dans la bio, un compte normal suffit, mais un compte professionnel donne aussi accès aux statistiques." },
      ]}
      schema={[howto, articleSchema(TITRE, CHEMIN, DESC, { image: A.image, publie: A.dateIso })]}
      mention="Étapes vérifiées le 21 décembre 2026. Instagram change parfois le nom des menus.">
      <Bloc titre="En bref">
        <ul className="s-liste">
          <li><b>Le lien dans la bio</b> marche avec n’importe quel outil, en 2 minutes.</li>
          <li><b>Le sticker Lien</b> dans les stories rappelle à vos abonnés qu’ils peuvent réserver.</li>
          <li><b>Le bouton « Réserver »</b> ne fonctionne qu’avec les partenaires de Meta.</li>
        </ul>
      </Bloc>
      <Bloc titre="1. Le lien dans la bio (le plus simple)">
        <Etapes etapes={BIO} />
        <Figure src="/images/blog/instagram-bio.jpg" alt="Un profil Instagram de barbier : photo, bio, et lien « Réserver » vers go-rdv.app/maison-fade" legende="Le lien sous la bio est la première chose que voient vos futurs clients." />
      </Bloc>
      <Bloc titre="2. Le sticker Lien dans les stories">
        <p>Publiez une story (une photo d’une coupe, de votre fauteuil, de vos dispos de la semaine), touchez l’icône des stickers, choisissez « Lien », collez votre adresse et écrivez « Réserver ». Ajoutez cette story à vos « À la une » pour qu’elle reste sur votre profil.</p>
      </Bloc>
      <Bloc titre="3. Le bouton d’action « Réserver »">
        <p>Avec un compte professionnel : « Modifier le profil », puis « Boutons d’action » (ou « Options de contact »). Instagram propose une liste de services partenaires de Meta ; vous devez déjà avoir un compte chez l’un d’eux. Si votre outil n’est pas dans la liste, le bouton n’est pas possible : le lien dans la bio fait le même travail.</p>
      </Bloc>
      <Bloc titre="Avec Go RDV">
        <p>Go RDV n’est pas dans la liste des partenaires de Meta : utilisez le lien dans la bio et le sticker Lien. Votre adresse est courte et facile à retenir (go-rdv.app/votre-salon), et vos clients réservent sans créer de compte. Pensez aussi à <a href="/blog/bouton-reserver-google">ajouter le lien à votre fiche Google</a>.</p>
      </Bloc>
    </Article>
  );
}

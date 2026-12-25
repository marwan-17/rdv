import type { Metadata } from "next";
import { Article, Bloc, DeuxChoix, Etapes, Tableau } from "@/components/site/Article";
import { SITE } from "@/lib/site/contenu";

const CHEMIN = "/institut-de-beaute/prothesiste-ongulaire";
const TITRE = "Logiciel de rendez-vous pour prothésiste ongulaire.";
const TITRE_ONGLET = "Logiciel de rendez-vous pour prothésiste ongulaire · 19,99 €/mois";
const DESC = "Une page de réservation pour prothésiste ongulaire à 19,99 € par mois, sans engagement : une durée par prestation, rappel la veille, et vos clientes réservent sans compte.";
const IMAGE = { url: "/images/pages/prothesiste-ongulaire.jpg", width: 1600, height: 900, alt: "La page de réservation d’une prothésiste ongulaire sur téléphone, avec une durée pour chaque prestation" };
const MAJ = { texte: "24 décembre 2026", iso: "2026-12-24" };

export const metadata: Metadata = {
  title: { absolute: TITRE_ONGLET }, description: DESC, alternates: { canonical: CHEMIN },
  openGraph: { siteName: "Go RDV", locale: "fr_FR", type: "website", title: TITRE_ONGLET, description: DESC, url: CHEMIN, images: [IMAGE] },
};

export default function ProthesisteOngulaire() {
  const service = {
    "@context": "https://schema.org", "@type": "Service", name: "Logiciel de rendez-vous pour prothésiste ongulaire", serviceType: "Logiciel de prise de rendez-vous en ligne",
    description: DESC, provider: { "@type": "Organization", name: "Go RDV", url: SITE }, areaServed: "FR", audience: { "@type": "BusinessAudience", name: "prothésistes ongulaires" },
    offers: { "@type": "Offer", price: "19.99", priceCurrency: "EUR" },
  };
  return (
    <Article
      chemin={CHEMIN} fil={[{ label: "Institut et onglerie", href: "/institut-de-beaute" }, { label: "Prothésiste ongulaire" }]} surtitre="Pour les prothésistes ongulaires" titre={TITRE} auteur maj={MAJ}
      couverture={{ src: IMAGE.url, alt: IMAGE.alt }}
      chapoFort="Go RDV est une page de réservation en ligne pour les prothésistes ongulaires, à 19,99 € par mois, sans engagement ni commission."
      chapo="Chaque prestation a sa durée, vos clientes choisissent leur créneau sans créer de compte, et vous gardez les mains libres pendant la pose."
      faq={[
        { q: "Quel logiciel de rendez-vous choisir quand on est prothésiste ongulaire ?", r: "Si vous avez déjà vos clientes et voulez seulement qu’elles réservent seules, une page simple comme Go RDV suffit : 19,99 € par mois, sans engagement. Si vous voulez encaisser un acompte ou être visible sur une place de marché, regardez plutôt un outil plus complet comme Planity ou Booksy." },
        { q: "Peut-on demander un acompte avec Go RDV ?", r: "Non, Go RDV n’encaisse pas de paiement. Contre les oublis, vos clientes reçoivent un rappel par e-mail la veille, et vous choisissez jusqu’à quand elles peuvent annuler en ligne : de 1 h à 48 h avant." },
        { q: "Je travaille chez moi : mon adresse est-elle affichée ?", r: "Oui. L’adresse et le téléphone que vous indiquez à l’inscription apparaissent sur votre page de réservation. Si vous ne voulez pas publier l’adresse de votre domicile, Go RDV n’est pas adapté pour l’instant." },
        { q: "Est-ce adapté si je suis seule ?", r: "Oui. L’offre à 19,99 € par mois couvre de 1 à 3 personnes. Dès la 4e, elle passe à 29,99 €." },
        { q: "Mes clientes doivent-elles installer une appli ?", r: "Non. Elles réservent depuis votre lien, avec leur prénom, leur téléphone et leur e-mail. À la première réservation, elles confirment leur e-mail avec un code." },
      ]}
      schema={[service]}
      bandeau={{ titre: "Votre page de réservation, prête ce soir", texte: "19,99 € / mois · sans engagement · vos clientes réservent sans compte" }}
    >
      <Bloc titre="Une durée pour chaque prestation">
        <p>Une dépose et une pose complète n’occupent pas la même place dans la journée. Dans Go RDV, chaque prestation a sa durée, de 15 minutes à 2 heures, et votre page ne propose que les créneaux où elle tient en entier. Voici un exemple de carte :</p>
        <Tableau entetes={["Prestation", "Durée (exemple)"]} lignes={[
          ["Vernis semi-permanent", "45 min"],
          ["Dépose + vernis semi-permanent", "1 h"],
          ["Remplissage gel", "1 h 30"],
          ["Pose complète gel ou capsules", "2 h"],
          ["Dépose seule", "30 min"],
        ]} />
        <p className="s-note">Durées données à titre d’exemple : mettez les vôtres, et vos prix. À l’inscription, le métier « Beauté, ongles » prépare déjà la pose de vernis semi-permanent ; vous ajoutez les autres en quelques secondes.</p>
      </Bloc>

      <Bloc titre="Trois réglages qui évitent les retards">
        <ul className="s-liste">
          <li><b>Créez une prestation « dépose + pose ».</b> La cliente réserve une seule prestation à la fois : si la dépose est comprise dans le nom, le temps est prévu.</li>
          <li><b>Comptez le nettoyage dans la durée.</b> Pour 1 h 15 de pose et un quart d’heure de rangement, indiquez 1 h 30.</li>
          <li><b>Séparez le nail art long.</b> Une prestation à part, plus longue et à son prix, évite la surprise au moment de la pose.</li>
        </ul>
      </Bloc>

      <Bloc titre="Vos clientes viennent d’Instagram ? Gardez Instagram">
        <p>Vos photos font déjà le travail. Mettez votre lien dans la bio et en story : la cliente voit une pose qui lui plaît, ouvre votre page, voit vos prix et choisit son heure. Plus besoin d’échanger dix messages pendant que vous limez.</p>
      </Bloc>

      <Bloc titre="Comment ça marche">
        <Etapes etapes={["Choisissez le métier « Beauté, ongles » et ajustez vos prestations.", "Posez vos jours, vos horaires et vos pauses.", "Partagez votre lien (go-rdv.app/votre-nom) sur Instagram, WhatsApp et votre fiche Google."]} />
      </Bloc>

      <Bloc titre="Go RDV est-il fait pour vous ?">
        <DeuxChoix nom="un outil plus complet"
          nous={["vous avez déjà vos clientes et voulez moins de messages", "vous voulez un prix fixe, sans engagement", "vos clientes n’aiment pas créer de compte"]}
          eux={["vous voulez encaisser un acompte en ligne", "vous vous déplacez à domicile", "vos clientes réservent plus de deux semaines à l’avance : pour l’instant, la page montre les 14 prochains jours", "vous cherchez de nouvelles clientes sur une place de marché"]} />
        <a className="s-lien-simple" href="/comparer">Comparer Go RDV aux autres logiciels</a>
      </Bloc>

      <Bloc titre="Combien ça coûte ?">
        <p>19,99 € par mois de 1 à 3 personnes, 29,99 € dès la 4e. Rendez-vous illimités, rappels par e-mail compris, sans commission, résiliable en ligne. TVA non applicable, art. 293 B du CGI.</p>
        <a className="s-lien-simple" href="/tarifs">Voir les tarifs</a>
      </Bloc>
    </Article>
  );
}

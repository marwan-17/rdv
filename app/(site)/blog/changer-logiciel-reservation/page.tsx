import type { Metadata } from "next";
import { Article, Bloc, Figure, articleSchema, metaArticle, verifierSortie } from "@/components/site/Article";
import { article } from "@/lib/site/contenu";

const SLUG = "changer-logiciel-reservation";
const CHEMIN = `/blog/${SLUG}`;
const A = article(SLUG);
const TITRE = A.titre;
const DESC = "Pour changer de logiciel de réservation sans perdre de clients : préparez la nouvelle page, remplacez le lien partout le même jour, prévenez vos clients, puis résiliez l’ancien.";
export const metadata: Metadata = metaArticle(SLUG, "Changer de logiciel de réservation pour son salon : le plan en 6 étapes", DESC);
export const revalidate = 3600;

const ETAPES = [
  { t: "Lisez votre contrat actuel", d: "Avant tout, regardez la durée d’engagement, le préavis et la façon de résilier (en ligne, par courrier, par e-mail). Notez la date à partir de laquelle vous pouvez arrêter sans frais. C’est elle qui fixe votre calendrier." },
  { t: "Préparez votre nouvelle page", d: "Créez votre compte sur le nouvel outil et réglez tout : horaires et pauses, prestations avec leurs durées et prix, membres de l’équipe, photos. Faites une réservation test depuis votre téléphone, comme un client." },
  { t: "Choisissez un « jour J »", d: "Un jour calme, en début de semaine. À partir de ce jour, toutes les nouvelles réservations passent par le nouvel outil. Les rendez-vous déjà pris dans l’ancien restent valables : vous les honorez normalement, ou vous les recopiez dans le nouvel agenda." },
  { t: "Remplacez le lien partout, le même jour", d: "C’est l’étape qui fait perdre des clients quand on l’oublie. Votre ancien lien de réservation traîne à plusieurs endroits : remplacez-le partout en une seule fois (voir la liste ci-dessous)." },
  { t: "Prévenez vos clients", d: "Un message court suffit, en vitrine, sur Instagram et à vos habitués : « Nouveau : réservez en 30 secondes sur [votre lien], sans créer de compte. » Gardez une affichette au comptoir avec le QR code pendant un mois." },
  { t: "Résiliez l’ancien outil", d: "Une fois les derniers rendez-vous de l’ancien outil passés, envoyez la résiliation selon votre contrat et gardez une preuve (e-mail, accusé de réception). Pensez à récupérer avant votre fichier clients si l’outil permet de l’exporter." },
];

export default function ChangerLogiciel() {
  verifierSortie("changer-logiciel-reservation");
  const howto = { "@context": "https://schema.org", "@type": "HowTo", name: "Changer de logiciel de réservation sans perdre ses clients", step: ETAPES.map((e, i) => ({ "@type": "HowToStep", position: i + 1, name: e.t, text: e.d })) };
  return (
    <Article chemin={CHEMIN} fil={[{ label: "Blog", href: "/blog" }, { label: "Changer de logiciel de réservation" }]} titre={TITRE} auteur couverture={{ src: A.image, alt: A.alt }}
      chapoFort="Pour changer de logiciel de réservation sans perdre de clients, préparez la nouvelle page à l’avance, puis remplacez le lien partout le même jour."
      chapo="Vos clients ne verront presque pas la différence. Voici le plan en 6 étapes."
      faq={[
        { q: "Vais-je perdre mes rendez-vous déjà pris ?", r: "Non. Les rendez-vous pris dans l’ancien outil restent valables. Honorez-les normalement ou recopiez-les dans le nouvel agenda, et ne résiliez l’ancien outil qu’une fois ces rendez-vous passés." },
        { q: "Mes clients doivent-ils se réinscrire ?", r: "Cela dépend du nouvel outil. Avec Go RDV, vos clients réservent sans créer de compte : ils ouvrent votre lien, choisissent un créneau et laissent leurs coordonnées." },
        { q: "Combien de temps prend le changement ?", r: "La nouvelle page se prépare en une soirée. Le remplacement des liens prend une heure environ. Le plus long est souvent d’attendre la fin de l’engagement avec l’ancien outil." },
        { q: "Que faire de mon ancien profil sur une place de marché ?", r: "Selon la plateforme, il peut rester visible un moment. Vérifiez qu’il ne permet plus de réserver après la résiliation, sinon des clients pourraient réserver dans le vide." },
      ]}
      schema={[howto, articleSchema(TITRE, CHEMIN, DESC, { image: A.image, publie: A.dateIso })]}>
      <Bloc titre="En bref">
        <ul className="s-liste">
          <li>On ne résilie l’ancien outil <b>qu’à la fin</b>, une fois le nouveau en place et les anciens rendez-vous passés.</li>
          <li>Le risque principal : un <b>ancien lien oublié</b> quelque part. Remplacez-les tous le même jour.</li>
          <li>Prévenez vos clients avec un message simple et un QR code au comptoir.</li>
        </ul>
      </Bloc>

      <Bloc titre="Le plan en 6 étapes">
        {ETAPES.map((e, i) => (
          <div key={e.t}>
            <h3 className="s-h3">{i + 1}. {e.t}</h3>
            <p>{e.d}</p>
          </div>
        ))}
      </Bloc>

      <Bloc titre="Où remplacer votre lien de réservation">
        <Figure src="/images/blog/changer-logiciel-liens.jpg" alt="Les 6 endroits où remplacer son lien de réservation : fiche Google, Instagram, Facebook, site internet, QR code au comptoir, message WhatsApp" legende="Faites le tour de cette liste le jour J, en cochant au fur et à mesure." />
        <ul className="s-liste">
          <li><b>Votre fiche Google</b> : dans « Modifier le profil », rubrique liens de réservation. <a href="/blog/bouton-reserver-google">Le pas-à-pas est ici</a>.</li>
          <li><b>Instagram</b> : le lien dans la bio, et le bouton d’action « Réserver » si vous en aviez un.</li>
          <li><b>Facebook</b> : le bouton de la page et la description.</li>
          <li><b>Votre site internet</b>, si vous en avez un : tous les boutons « Prendre rendez-vous ».</li>
          <li><b>Le QR code</b> au comptoir, en vitrine, sur les cartes de visite.</li>
          <li><b>Vos messages enregistrés</b> : réponse automatique WhatsApp, signature d’e-mail, répondeur.</li>
        </ul>
      </Bloc>

      <Bloc titre="Passer à Go RDV">
        <p>Go RDV se met en place seul, en quelques minutes : vous choisissez votre métier, vos horaires et vos prestations, et votre page est en ligne. Vous recevez votre lien et votre QR code à imprimer. C’est <b>19,99 € par mois</b>, sans engagement : si un jour vous voulez changer à nouveau, vous résiliez en deux clics. Si vous venez de Planity, Booksy, Treatwell ou Fresha, les différences sont détaillées sur <a href="/comparer">la page Comparer</a>.</p>
      </Bloc>
    </Article>
  );
}

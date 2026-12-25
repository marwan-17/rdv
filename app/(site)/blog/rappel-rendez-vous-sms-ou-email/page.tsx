import type { Metadata } from "next";
import { Article, Bloc, Figure, Tableau, articleSchema, metaArticle, verifierSortie } from "@/components/site/Article";
import { article } from "@/lib/site/contenu";

const SLUG = "rappel-rendez-vous-sms-ou-email";
const CHEMIN = `/blog/${SLUG}`;
const A = article(SLUG);
const TITRE = A.titre;
const DESC = "Le SMS est plus lu mais coûte à chaque envoi ; l’e-mail est gratuit et suffit pour la plupart des salons s’il part la veille avec un lien pour annuler. Comment choisir.";
export const metadata: Metadata = metaArticle(SLUG, "Rappel de rendez-vous en salon : SMS ou e-mail ?", DESC);
export const revalidate = 3600;

export default function SmsOuEmail() {
  verifierSortie(SLUG);
  return (
    <Article chemin={CHEMIN} fil={[{ label: "Blog", href: "/blog" }, { label: "Rappels : SMS ou e-mail" }]} titre={TITRE} auteur couverture={{ src: A.image, alt: A.alt }}
      chapoFort="Le SMS est plus lu, mais il coûte à chaque envoi ; l’e-mail est gratuit et suffit pour la plupart des salons, s’il part la veille avec un lien pour annuler."
      chapo="Le plus important n’est pas le canal, c’est d’envoyer un rappel, au bon moment, avec le bon contenu."
      faq={[
        { q: "Combien coûte un rappel par SMS ?", r: "Quelques centimes par SMS selon le fournisseur ou le logiciel. Certains logiciels incluent un quota de SMS dans l’abonnement, puis facturent au-delà." },
        { q: "Quand envoyer le rappel de rendez-vous ?", r: "La veille, en fin de journée ou le matin, avec l’heure, l’adresse et un lien pour annuler ou déplacer. Pour un rendez-vous pris très à l’avance, ajoutez une confirmation au moment de la réservation." },
        { q: "Faut-il l’accord du client pour envoyer un rappel ?", r: "Un rappel lié à un rendez-vous qu’il a pris est un message de service, pas de la publicité. Pour des messages promotionnels, il faut son accord." },
      ]}
      schema={[articleSchema(TITRE, CHEMIN, DESC, { image: A.image, publie: A.dateIso })]}>
      <Bloc titre="En bref">
        <ul className="s-liste">
          <li><b>Envoyer un rappel</b> compte plus que le choix entre SMS et e-mail.</li>
          <li>Le <b>SMS</b> est lu vite, mais il est payant et court.</li>
          <li>L’<b>e-mail</b> est gratuit, peut contenir l’adresse, un itinéraire et des boutons ; il suffit pour une clientèle de quartier.</li>
        </ul>
      </Bloc>
      <Bloc titre="SMS ou e-mail : la comparaison">
        <Tableau entetes={["", "SMS", "E-mail"]} lignes={[
          ["Coût", "Quelques centimes par envoi", "Gratuit"],
          ["Lu rapidement", { oui: "Oui, presque toujours" }, "Souvent, surtout la veille"],
          ["Contenu", "Court, un lien", "Heure, adresse, itinéraire, boutons Annuler / Déplacer"],
          ["Ajouter à l’agenda du client", { non: "Non" }, { oui: "Oui, en un clic" }],
          ["Numéro ou adresse nécessaire", "Numéro de mobile", "Adresse e-mail"],
        ]} />
      </Bloc>
      <Bloc titre="Ce que doit contenir un bon rappel">
        <Figure src="/images/blog/rappel-contenu.jpg" alt="Un e-mail de rappel type : nom du salon, date et heure, prestation, adresse avec itinéraire, boutons Je viens et Annuler ou déplacer" legende="Tout ce dont le client a besoin, sans avoir à vous appeler." />
        <ol className="s-liste">
          <li>Le nom du salon et le prénom du coiffeur ou barbier.</li>
          <li>Le jour et l’heure, écrits en toutes lettres (« demain, mardi à 9 h 30 »).</li>
          <li>La prestation réservée.</li>
          <li>L’adresse, avec un lien vers l’itinéraire.</li>
          <li>Un bouton pour annuler ou déplacer, jusqu’à une limite claire.</li>
        </ol>
      </Bloc>
      <Bloc titre="Quand le SMS vaut le coup">
        <p>Pour des prestations longues ou chères (couleur, mèches, extensions), une absence coûte cher : un SMS en plus de l’e-mail peut se justifier. Pour une coupe de 20 minutes, l’e-mail de la veille fait très bien le travail, surtout s’il permet d’annuler en un clic. <a href="/blog/rendez-vous-non-honores-salon">Nos 7 façons d’éviter les lapins</a>.</p>
      </Bloc>
      <Bloc titre="Avec Go RDV">
        <p>Go RDV envoie un e-mail de confirmation et un rappel la veille, avec l’adresse, un itinéraire, l’ajout à l’agenda et un lien pour déplacer ou annuler jusqu’à la limite que vous fixez. C’est inclus dans les 19,99 € par mois. Go RDV n’envoie pas de SMS pour l’instant. <a href="/tarifs">Voir les tarifs</a>.</p>
      </Bloc>
    </Article>
  );
}

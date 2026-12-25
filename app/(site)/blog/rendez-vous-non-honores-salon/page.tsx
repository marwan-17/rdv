import type { Metadata } from "next";
import { Article, Bloc, Figure, articleSchema, metaArticle, verifierSortie } from "@/components/site/Article";
import { article } from "@/lib/site/contenu";

const SLUG = "rendez-vous-non-honores-salon";
const CHEMIN = `/blog/${SLUG}`;
const A = article(SLUG);
const TITRE = A.titre;
const DESC = "Pour réduire les rendez-vous non honorés en salon : rappel la veille, annulation facile en ligne, confirmation à la première réservation, règle claire et liste d’attente.";
export const metadata: Metadata = metaArticle(SLUG, "Rendez-vous non honorés en salon : 7 solutions contre les lapins", DESC);
export const revalidate = 3600;

const FACONS = [
  { t: "Envoyez un rappel la veille", d: "C’est le geste qui fait le plus de différence. La plupart des clients qui ne viennent pas ont simplement oublié. Un message la veille, avec l’heure, l’adresse et un lien pour annuler, règle une bonne partie du problème. Avec un logiciel de réservation, il part tout seul." },
  { t: "Rendez l’annulation facile", d: "Ça paraît contre-intuitif, mais un client qui peut annuler en un clic vous prévient. Un client qui doit appeler pendant que vous avez les mains dans une coupe… ne vous prévient pas. Mettez un lien « Annuler ou déplacer » dans chaque confirmation et chaque rappel." },
  { t: "Fixez une limite d’annulation claire", d: "Par exemple : annulation en ligne jusqu’à 2 heures avant. Au-delà, le client doit appeler. Affichez-la sur votre page de réservation et dans les messages : une règle connue est une règle respectée." },
  { t: "Vérifiez les nouveaux clients", d: "Les faux rendez-vous viennent souvent de personnes qui réservent sans laisser de vrai contact. Demander une confirmation par e-mail (un code) à la première réservation filtre les erreurs et les petits malins, sans gêner vos clients fidèles." },
  { t: "Notez les absences", d: "Marquez « Absent » quand un client ne vient pas. Au deuxième lapin, vous saurez à qui demander de confirmer par téléphone, ou à qui proposer plutôt un créneau en fin de journée." },
  { t: "Gardez une liste d’attente", d: "Un cahier, une note sur le téléphone ou un groupe WhatsApp de clients « dispo au dernier moment » : quand un créneau se libère, vous envoyez un message et le fauteuil se remplit." },
  { t: "Parlez-en, simplement", d: "Une phrase sur votre page ou en vitrine suffit : « Un empêchement ? Prévenez-nous, un autre client attend peut-être ce créneau. » Rappeler qu’il y a quelqu’un derrière le créneau change les comportements." },
];

export default function NoShow() {
  verifierSortie("rendez-vous-non-honores-salon");
  const howto = { "@context": "https://schema.org", "@type": "HowTo", name: "Réduire les rendez-vous non honorés dans un salon", step: FACONS.map((f, i) => ({ "@type": "HowToStep", position: i + 1, name: f.t, text: f.d })) };
  return (
    <Article chemin={CHEMIN} fil={[{ label: "Blog", href: "/blog" }, { label: "Rendez-vous non honorés" }]} titre={TITRE} auteur couverture={{ src: A.image, alt: A.alt }}
      chapoFort="Pour réduire les rendez-vous non honorés, trois gestes comptent plus que tout : un rappel la veille, une annulation facile en ligne et une règle claire."
      chapo="Voici les 7 façons, de la plus simple à la plus organisée, de garder votre fauteuil plein."
      faq={[
        { q: "Comment éviter les rendez-vous non honorés chez le coiffeur ou le barbier ?", r: "Envoyez un rappel la veille avec un lien pour annuler, fixez une limite d’annulation claire, vérifiez les nouveaux clients par e-mail et notez les absences pour repérer les habitués du lapin." },
        { q: "Peut-on faire payer un rendez-vous non honoré ?", r: "Seulement si le client a accepté la règle avant de réserver, par exemple avec un acompte ou des conditions affichées. Sans accord préalable, il est difficile de facturer une absence." },
        { q: "Un rappel par e-mail suffit-il ?", r: "Pour la plupart des clients, oui, surtout s’il arrive la veille et contient un lien pour annuler. Le SMS est plus lu, mais il est souvent payant." },
        { q: "Go RDV envoie-t-il des rappels ?", r: "Oui. Go RDV envoie un e-mail de confirmation et un rappel la veille, avec un lien pour déplacer ou annuler en ligne, sans surcoût." },
      ]}
      schema={[howto, articleSchema(TITRE, CHEMIN, DESC, { image: A.image, publie: A.dateIso })]}>
      <Bloc titre="En bref">
        <ul className="s-liste">
          <li>La plupart des lapins sont des <b>oublis</b> : un rappel la veille en évite beaucoup.</li>
          <li>Un client qui peut <b>annuler en un clic</b> vous prévient, et vous pouvez redonner le créneau.</li>
          <li>Une <b>règle affichée</b> et des <b>absences notées</b> font le reste.</li>
        </ul>
      </Bloc>

      <Bloc titre="Les 7 façons d’en finir avec les lapins">
        {FACONS.map((f, i) => (
          <div key={f.t}>
            <h3 className="s-h3">{i + 1}. {f.t}</h3>
            <p>{f.d}</p>
            {i === 0 ? <Figure src="/images/blog/no-show-rappel.jpg" alt="Le parcours d’un rendez-vous : réservation, confirmation par e-mail, rappel la veille avec un lien pour annuler, puis le jour J" legende="Le bon timing : une confirmation tout de suite, un rappel la veille, et un lien pour annuler dans chaque message." /> : null}
          </div>
        ))}
      </Bloc>

      <Bloc titre="Et l’acompte ?">
        <p>Demander un acompte à la réservation fonctionne très bien contre les absences. Mais il a un coût : des frais sur chaque paiement, un outil plus complexe, et des clients qui hésitent à sortir leur carte pour une coupe à 20 €. Pour la plupart des barbiers et coiffeurs de quartier, rappel + annulation facile + liste d’attente suffisent. Gardez l’acompte pour les prestations longues ou chères.</p>
      </Bloc>

      <Bloc titre="Ce que fait Go RDV">
        <p>Avec Go RDV, chaque client reçoit un e-mail de confirmation, puis un <b>rappel la veille</b>, avec un lien pour <b>déplacer ou annuler en ligne</b> jusqu’à la limite que vous choisissez. À sa première réservation chez vous, il confirme son e-mail avec un code. Et dans votre espace, vous marquez « Venu » ou « Absent » : la fiche client garde le compte des absences. Tout est compris dans les 19,99 € par mois, sans engagement. <a href="/tarifs">Voir les tarifs</a>.</p>
      </Bloc>
    </Article>
  );
}

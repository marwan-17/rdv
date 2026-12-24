import type { Metadata } from "next";
import { Article, Bloc, Etapes, Tableau, articleSchema } from "@/components/site/Article";
import { article, estPublie } from "@/lib/site/contenu";

const CHEMIN = "/barbier/rendez-vous-en-dm";
const TITRE = "Rendez-vous en DM : comment arrêter quand on est barbier.";
const TITRE_ONGLET = "Barbier : comment arrêter les rendez-vous en DM Instagram";
const DESC = "Vous passez vos soirées à répondre « t’as une place demain ? » : mettez un lien de réservation dans votre bio, une réponse toute prête en DM, et vos clients réservent seuls. La méthode.";
const IMAGE = { url: "/images/pages/rendez-vous-en-dm.jpg", width: 1600, height: 900, alt: "Une conversation Instagram de sept messages pour fixer un rendez-vous, à côté de la même demande réglée en un lien" };
const MAJ = { texte: "24 décembre 2026", iso: "2026-12-24" };

// Rafraîchie chaque heure : le lien vers le guide Instagram apparaît à la sortie de l'article.
export const revalidate = 3600;
export const metadata: Metadata = {
  title: { absolute: TITRE_ONGLET }, description: DESC, alternates: { canonical: CHEMIN },
  openGraph: { siteName: "Go RDV", locale: "fr_FR", type: "article", title: "Rendez-vous en DM : comment arrêter", description: "Un lien dans la bio, une réponse toute prête, et vos clients réservent seuls. La méthode pour les barbiers.", url: CHEMIN, images: [IMAGE] },
};

const ETAPES = [
  "Créez une page de réservation avec vos prestations, vos prix et vos horaires.",
  "Mettez le lien dans votre bio Instagram, avec un titre clair : « Réserver ».",
  "Enregistrez une réponse toute prête, avec le lien, pour tous les DM qui demandent une place.",
  "Annoncez-le en story, puis gardez cette story dans vos « À la une ».",
  "Tenez bon : chaque demande de place reçoit le lien, même celle d’un habitué.",
];

const REPONSES = [
  { t: "« T’as une place demain ? »", d: "« Salut ! Toutes mes places libres sont ici, tu choisis ton heure et c’est réservé : [votre lien] »" },
  { t: "« C’est combien le dégradé + barbe ? »", d: "« Salut ! Les prix et les horaires sont là : [votre lien]. Tu peux réserver directement. »" },
  { t: "L’habitué qui écrit depuis des années", d: "« Yes ! Je ne note plus les rendez-vous en message, j’en oubliais. Prends ta place ici, ça t’envoie un rappel la veille : [votre lien] »" },
  { t: "« Je peux décaler à 18 h ? »", d: "« Oui, avec le lien dans ton mail de confirmation : tu vois les heures libres et tu changes toi-même. »" },
];

export default function RendezVousEnDm() {
  const guide = article("bouton-reserver-instagram");
  const howto = { "@context": "https://schema.org", "@type": "HowTo", name: "Arrêter de prendre ses rendez-vous en DM Instagram", step: ETAPES.map((e, i) => ({ "@type": "HowToStep", position: i + 1, text: e })) };
  return (
    <Article
      chemin={CHEMIN} fil={[{ label: "Barbier", href: "/barbier" }, { label: "Rendez-vous en DM" }]} surtitre="Pour les barbiers" titre={TITRE} auteur maj={MAJ}
      couverture={{ src: IMAGE.url, alt: IMAGE.alt }}
      chapoFort="Pour arrêter les rendez-vous en DM, mettez un lien de réservation dans votre bio et répondez à chaque demande avec ce lien."
      chapo="Vos clients continuent de vous trouver sur Instagram, mais ils choisissent leur heure eux-mêmes. Voici la méthode, et les messages à copier."
      faq={[
        { q: "Comment prendre des rendez-vous sur Instagram sans répondre aux DM ?", r: "Mettez un lien vers votre page de réservation dans votre bio et dans vos stories. Le client voit vos heures libres, choisit et reçoit sa confirmation par e-mail. Vous n’avez rien à répondre." },
        { q: "Mes clients vont-ils accepter de passer par un lien ?", r: "Le lien leur évite d’attendre votre réponse, et sur Go RDV ils n’ont ni compte à créer ni appli à installer. À leur première réservation, ils confirment leur e-mail avec un code. Pour ceux qui préfèrent vous parler, vous ajoutez le rendez-vous vous-même dans l’agenda." },
        { q: "Je coupe dans un salon qui n’est pas à moi, ça marche ?", r: "Oui. Vous pouvez créer votre propre page, avec l’adresse du salon où vous coupez. Et si le salon utilise déjà Go RDV, chaque barbier a son agenda et son lien personnel." },
        { q: "Combien ça coûte ?", r: "Go RDV coûte 19,99 € par mois de 1 à 3 personnes, sans engagement et sans commission. Il n’y a pas d’essai gratuit : vous payez le premier mois à la publication de la page, et vous arrêtez quand vous voulez." },
      ]}
      schema={[howto, articleSchema(TITRE, CHEMIN, DESC, { image: IMAGE.url, publie: MAJ.iso, maj: MAJ.iso })]}
      bandeau={{ titre: "Votre lien, prêt ce soir", texte: "19,99 € / mois · sans engagement · vos clients réservent sans compte" }}
      mention="Menus Instagram vérifiés le 24 décembre 2026 à partir de guides publics : leur nom peut changer selon votre version de l’application. Go RDV n’est pas affilié à Instagram."
    >
      <Bloc titre="Pourquoi les DM vous mangent vos soirées">
        <p>Un rendez-vous en DM, ce n’est jamais un seul message. « T’as une place demain ? » « Quelle heure ? » « 17 h ? » « C’est pris, 18 h 30 ? » « Ok, et c’est combien ? » Et il faut encore le noter quelque part.</p>
        <ul className="s-liste">
          <li><b>Vous répondez entre deux coupes</b>, ou le soir chez vous.</li>
          <li><b>Le client attend.</b> S’il est pressé, il écrit aussi à un autre barbier.</li>
          <li><b>Une demande se perd</b> dans les messages, ou deux clients arrivent à la même heure.</li>
          <li><b>Personne ne reçoit de rappel</b>, donc certains oublient.</li>
        </ul>
      </Bloc>

      <Bloc titre="La méthode en 5 étapes"><Etapes etapes={ETAPES} /></Bloc>

      <Bloc titre="Les réponses à copier">
        <p>Remplacez [votre lien] par l’adresse de votre page. Gardez votre ton : c’est vous qui parlez.</p>
        {REPONSES.map((r) => <div key={r.t}><h3 className="s-h3">{r.t}</h3><p>{r.d}</p></div>)}
      </Bloc>

      <Bloc titre="Ne plus retaper le message à chaque fois">
        <p>Avec un compte professionnel, Instagram garde vos <b>réponses enregistrées</b>. Sur votre profil, ouvrez le menu, puis « Outils professionnels et contrôles », puis « Réponses enregistrées ». Collez votre message et donnez-lui un raccourci, par exemple « rdv ». Dans une conversation, vous tapez le raccourci et le message complet apparaît.</p>
        <p>Au même endroit, les <b>questions/réponses</b> affichent des questions toutes prêtes à celui qui ouvre une conversation avec vous. Mettez « Comment prendre rendez-vous ? » en premier, avec votre lien dans la réponse automatique.</p>
        {estPublie(guide) ? <a className="s-lien-simple" href={`/blog/${guide.slug}`}>Mettre le lien dans la bio et les stories, pas à pas</a> : null}
      </Bloc>

      <Bloc titre="En DM ou avec un lien : ce qui change">
        <Tableau entetes={["", "En DM", "Avec votre lien"]} nous={2} lignes={[
          ["Voir vos heures libres", "Il faut vous demander", { oui: "Affichées, à jour" }],
          ["Réserver à 23 h", "Quand vous répondez", { oui: "Tout de suite" }],
          ["Connaître vos prix", "Un message de plus", { oui: "Affichés" }],
          ["Rappel la veille", "Si vous y pensez", { oui: "Par e-mail, tout seul" }],
          ["Décaler ou annuler", "Un nouvel échange", { oui: "Le client le fait seul" }],
          ["Deux clients à la même heure", "Ça arrive", { oui: "Impossible en ligne" }],
        ]} />
      </Bloc>

      <Bloc titre="Et ceux qui continuent d’écrire ?">
        <p>Il y en aura, surtout au début. Envoyez le lien, sans rouvrir la négociation sur l’heure. Pour un client qui n’y arrive vraiment pas, ajoutez son rendez-vous à la main : l’heure se bloque aussi sur votre page. L’important est d’avoir <b>un seul agenda</b>, pas un agenda et une boîte de messages.</p>
        <p>Vos DM restent utiles pour le reste : une photo de la coupe voulue, une question, un merci.</p>
      </Bloc>

      <Bloc titre="Ce que fait Go RDV, et ce qu’il ne fait pas">
        <p>Go RDV vous donne une page à votre nom (go-rdv.app/votre-nom), avec vos prestations, vos prix et vos heures libres. Le client choisit, laisse son prénom, son téléphone et son e-mail, et c’est réservé. Vous voyez tout dans votre agenda.</p>
        <p>Go RDV ne vous apporte pas de nouveaux clients et ne répond pas à vos DM à votre place. Il est fait pour les barbiers qui ont déjà du monde, et qui veulent arrêter d’organiser leur journée par message.</p>
        <a className="s-lien-simple" href="/barbier">Voir Go RDV pour les barbiers</a>
      </Bloc>
    </Article>
  );
}

import type { Metadata } from "next";
import { Article, Bloc, Figure, articleSchema, metaArticle, verifierSortie } from "@/components/site/Article";
import { article } from "@/lib/site/contenu";

const SLUG = "logiciel-reservation-gratuit-salon";
const CHEMIN = `/blog/${SLUG}`;
const A = article(SLUG);
const TITRE = A.titre;
const DESC = "Un logiciel de réservation « gratuit » se paie souvent autrement : commissions sur les nouveaux clients, SMS ou options payantes. Comment calculer le vrai coût sur un an.";
export const metadata: Metadata = metaArticle(SLUG, "Logiciel de réservation gratuit pour salon : le vrai coût (2027)", DESC);
export const revalidate = 3600;

export default function LogicielGratuit() {
  verifierSortie("logiciel-reservation-gratuit-salon");
  return (
    <Article chemin={CHEMIN} fil={[{ label: "Blog", href: "/blog" }, { label: "Logiciel de réservation gratuit" }]} titre={TITRE} auteur couverture={{ src: A.image, alt: A.alt }}
      chapoFort="Un logiciel de réservation gratuit se paie presque toujours autrement : commission sur les nouveaux clients, SMS facturés ou options payantes."
      chapo="Ce n’est pas forcément une mauvaise affaire, mais il faut faire le calcul sur un an avant de choisir."
      faq={[
        { q: "Existe-t-il un logiciel de réservation vraiment gratuit pour salon ?", r: "Il existe des offres gratuites, mais elles sont en général financées par des commissions sur les nouveaux clients, des SMS payants ou des options. Les agendas de réunion gratuits, eux, ne gèrent pas bien une équipe et des prestations." },
        { q: "Comment savoir si un logiciel gratuit me coûtera cher ?", r: "Estimez vos nouveaux clients venus de la plateforme, multipliez par le prix moyen et par la commission, ajoutez les SMS et options, puis comparez ce total sur 12 mois avec un abonnement fixe." },
        { q: "Quel est le prix d’un logiciel de réservation sans commission ?", r: "Les abonnements fixes vont d’environ 20 € à plus de 100 € par mois selon les fonctions. Go RDV coûte 19,99 € par mois pour 1 à 3 personnes, sans commission ni engagement." },
      ]}
      schema={[articleSchema(TITRE, CHEMIN, DESC, { image: A.image, publie: A.dateIso })]}
      mention="Prix et commissions relevés le 20 décembre 2026 sur les pages officielles des éditeurs. L’exemple chiffré est une simulation.">
      <Bloc titre="En bref">
        <ul className="s-liste">
          <li>« Gratuit » veut souvent dire : <b>commission</b> sur les clients venus de la plateforme, ou <b>options payantes</b>.</li>
          <li>Les agendas de réunion gratuits ne sont pas faits pour un salon : pas d’équipe, pas de prestations, pas de rappels adaptés.</li>
          <li>Le bon réflexe : calculer le <b>coût total sur 12 mois</b> et le comparer à un abonnement fixe.</li>
        </ul>
      </Bloc>

      <Bloc titre="Les 3 façons dont un outil gratuit gagne de l’argent">
        <h3 className="s-h3">1. La commission sur les nouveaux clients</h3>
        <p>Les plateformes avec une appli où les clients cherchent un salon (une « place de marché ») prennent souvent un pourcentage quand un nouveau client vous trouve chez elles. Le pourcentage et les pays concernés changent d’un outil à l’autre (Fresha, par exemple, n’en prend pas en France pour l’instant) : vérifiez sur la page tarifs de l’outil. Pour un client fidèle qui revient, c’est en général gratuit ; c’est la première visite qui est taxée.</p>
        <h3 className="s-h3">2. Les SMS et les options</h3>
        <p>L’agenda est gratuit, mais les rappels par SMS, le paiement en ligne, les statistiques ou les comptes de l’équipe sont payants. Le prix monte au fur et à mesure que vous en avez besoin.</p>
        <h3 className="s-h3">3. L’outil pas fait pour vous</h3>
        <p>Les agendas de réunion gratuits (ceux qu’on utilise pour caler un appel) fonctionnent pour une personne seule. Dès que vous avez plusieurs barbiers, des prestations de durées différentes et des pauses, ça coince, et c’est vous qui passez du temps à corriger.</p>
      </Bloc>

      <Bloc titre="Faites le calcul sur un an">
        <p>Prenons un exemple simple : un barbier qui reçoit chaque mois 8 nouveaux clients par une place de marché, avec une coupe à 25 €, et un outil qui prend 20 % sur ces nouveaux clients.</p>
        <Figure src="/images/blog/logiciel-gratuit-calcul.jpg" alt="Comparaison sur 12 mois : 480 € de commissions avec un outil gratuit contre 239,88 € pour un abonnement fixe à 19,99 € par mois" legende="Simulation : 8 nouveaux clients par mois × 25 € × 20 % = 40 € par mois, soit 480 € par an." />
        <p>Dans cet exemple, l’outil « gratuit » coûte <b>480 € par an</b>, soit deux fois plus qu’un abonnement fixe à 19,99 € par mois (<b>239,88 € par an</b>). Avec moins de nouveaux clients, le calcul peut s’inverser : c’est pour ça qu’il faut le faire avec vos propres chiffres.</p>
        <p>Mais la place de marché vous a aussi apporté ces 8 clients. La vraie question est donc : <b>en avez-vous besoin ?</b> Si votre fauteuil est déjà plein grâce à Google, Instagram et au bouche-à-oreille, vous payez pour des clients que vous auriez eus quand même.</p>
      </Bloc>

      <Bloc titre="Les 5 questions à se poser avant de choisir">
        <ol className="s-liste">
          <li>D’où viennent mes clients aujourd’hui : Google, Instagram, passage, bouche-à-oreille, ou une appli ?</li>
          <li>Combien de nouveaux clients par mois une place de marché m’apporterait vraiment ?</li>
          <li>Les rappels sont-ils compris, et par quel moyen (e-mail, SMS) ?</li>
          <li>Combien coûte l’outil quand j’ajoute un barbier ?</li>
          <li>Puis-je arrêter quand je veux, sans frais ?</li>
        </ol>
      </Bloc>

      <Bloc titre="Et Go RDV ?">
        <p>Go RDV n’est pas gratuit, et c’est un choix : <b>19,99 € par mois</b> pour 1 à 3 personnes, <b>29,99 €</b> dès 4, <b>sans commission</b> ni engagement. Le prix ne bouge pas, que vous ayez 10 ou 500 rendez-vous. Vos clients réservent depuis votre fiche Google ou votre Instagram, sans créer de compte, et reçoivent un rappel par e-mail la veille. Pour comparer en détail : <a href="/blog/prix-logiciel-reservation-salon">combien coûte un logiciel de réservation</a> et <a href="/comparatif/logiciels-reservation-barbier">le comparatif des logiciels pour barbier</a>.</p>
      </Bloc>
    </Article>
  );
}

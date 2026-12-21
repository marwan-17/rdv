import type { Metadata } from "next";
import { Article, Bloc, Figure, NoteErreur, Tableau, articleSchema, metaArticle, verifierSortie } from "@/components/site/Article";
import { article } from "@/lib/site/contenu";

const SLUG = "prix-planity";
const CHEMIN = `/blog/${SLUG}`;
const A = article(SLUG);
const TITRE = A.titre;
const DESC = "Planity ne publie pas ses tarifs : le prix se fixe sur devis avec un conseiller. Ce qui est public, les 8 questions à poser avant de signer et comment comparer.";
const RELEVE = "21 décembre 2026";
export const metadata: Metadata = metaArticle(SLUG, "Prix de Planity en 2027 : tarifs, devis et questions à poser", DESC);
export const revalidate = 3600;

export default function PrixPlanity() {
  verifierSortie("prix-planity");
  return (
    <Article chemin={CHEMIN} fil={[{ label: "Blog", href: "/blog" }, { label: "Prix de Planity" }]} titre={TITRE} auteur couverture={{ src: A.image, alt: A.alt }}
      chapoFort="Planity n’affiche pas ses prix : chaque salon reçoit un devis après un échange avec un conseiller."
      chapo="Voici ce qui est public, les questions à poser avant de signer, et comment comparer avec un logiciel à prix affiché."
      faq={[
        { q: "Combien coûte Planity par mois ?", r: "Planity ne publie pas ses tarifs. Le prix dépend de la formule choisie (agenda seul, avec caisse, avec terminal de paiement) et se fixe sur devis avec un conseiller." },
        { q: "Planity prend-il une commission sur les rendez-vous ?", r: "Planity indique ne pas prendre de commission sur les rendez-vous. Des frais peuvent s’appliquer sur les paiements par carte si vous utilisez son terminal ou le paiement en ligne." },
        { q: "Planity est-il sans engagement ?", r: "Les conditions dépendent de votre contrat. Demandez par écrit la durée minimale, le préavis et la façon de résilier avant de signer." },
        { q: "Existe-t-il une alternative à Planity à prix affiché ?", r: "Oui. Go RDV, par exemple, coûte 19,99 € par mois (29,99 € dès 4 personnes), sans engagement, avec un prix public sur go-rdv.app/tarifs. Il ne fait pas place de marché ni caisse." },
      ]}
      schema={[articleSchema(TITRE, CHEMIN, DESC, { image: A.image, publie: A.dateIso })]}
      mention={<>Article indépendant, non affilié à Planity. Planity est une marque de son propriétaire.</>}>
      <Bloc titre="En bref">
        <ul className="s-liste">
          <li>Planity ne publie pas de grille tarifaire : le prix se fixe <b>sur devis</b>.</li>
          <li>Le prix dépend surtout de la formule : agenda seul, agenda avec caisse, ou avec terminal de paiement.</li>
          <li>Planity indique ne pas prendre de commission sur les rendez-vous.</li>
          <li>Avant de signer, faites-vous confirmer <b>par écrit</b> le prix total, l’engagement et la résiliation.</li>
        </ul>
      </Bloc>

      <Bloc titre="Ce que Planity rend public">
        <p>Planity est un service de réservation très connu en France, avec une application où les clients cherchent un salon près de chez eux. Côté salon, il propose plusieurs formules, de l’agenda seul jusqu’à l’agenda avec caisse et terminal de paiement.</p>
        <p>Ce qu’on ne trouve pas sur son site, c’est un prix. Pour l’obtenir, il faut laisser ses coordonnées et échanger avec un conseiller, qui fait un devis selon votre salon : nombre de personnes, matériel, options.</p>
        <Tableau entetes={["", "Ce qui est public"]} lignes={[
          ["Prix de l’abonnement", "Non publié, sur devis"],
          ["Formules", "Agenda, agenda + caisse, agenda + caisse + terminal"],
          ["Commission sur les rendez-vous", "Aucune, selon Planity"],
          ["Engagement et résiliation", "Selon votre contrat (non publié)"],
          ["Compte client pour réserver", "Oui, compte Planity"],
          ["Place de marché (appli client)", "Oui"],
        ]} />
        <NoteErreur releve={`Informations relevées le ${RELEVE} à partir du site de Planity et de sources publiques.`} />
      </Bloc>

      <Bloc titre="Pourquoi le prix n’est pas affiché ?">
        <p>Beaucoup de logiciels qui vendent du matériel (caisse, terminal de carte, tablette) préfèrent faire un devis : le prix change selon ce que vous prenez. C’est courant, et ce n’est pas un défaut en soi.</p>
        <p>Pour vous, cela veut juste dire une chose : vous ne pouvez pas comparer avant d’avoir parlé à un commercial. D’où l’intérêt d’arriver avec les bonnes questions.</p>
      </Bloc>

      <Bloc titre="Les 8 questions à poser au conseiller">
        <Figure src="/images/blog/prix-planity-questions.jpg" alt="Liste des 8 questions à poser avant de signer un logiciel de réservation" legende="À garder sous les yeux pendant l’appel. Demandez les réponses par écrit." />
        <ol className="s-liste">
          <li><b>Quel est le prix total par mois, toutes options comprises ?</b> Hors taxe ou toutes taxes comprises ?</li>
          <li><b>Combien coûte chaque personne en plus</b> dans l’équipe ?</li>
          <li><b>Y a-t-il des frais de mise en service</b> ou de matériel à payer au départ ?</li>
          <li><b>Quelle est la durée d’engagement</b>, et quel est le préavis pour arrêter ?</li>
          <li><b>Comment résilier</b> : en ligne, par courrier, par téléphone ?</li>
          <li><b>Les rappels SMS sont-ils compris</b>, et combien coûtent-ils au-delà d’un certain nombre ?</li>
          <li><b>Quels frais sur les paiements par carte</b>, si vous encaissez avec leur outil ?</li>
          <li><b>Le prix peut-il augmenter</b> pendant le contrat, et avec quel préavis ?</li>
        </ol>
      </Bloc>

      <Bloc titre="Comment comparer avec un logiciel à prix affiché">
        <p>Une fois le devis en main, ramenez tout à un <b>coût sur 12 mois</b> : abonnement × 12, plus les frais de départ, plus les options. C’est le seul chiffre qui permet de comparer deux offres honnêtement.</p>
        <p>Posez-vous ensuite la vraie question : de quoi avez-vous besoin ? Si vous voulez une place de marché pour trouver de nouveaux clients, une caisse et un terminal de paiement, une offre complète comme Planity peut se justifier. Si vos clients vous trouvent déjà sur Google, Instagram ou par le bouche-à-oreille, et que vous voulez seulement qu’ils réservent seuls, un outil plus simple suffit.</p>
        <div className="s-encadre">
          <div className="s-h3">L’exemple de Go RDV</div>
          <p>Go RDV coûte <b>19,99 € par mois</b> pour 1 à 3 personnes et <b>29,99 €</b> dès 4, sans engagement ni commission, avec un prix public sur <a href="/tarifs">la page Tarifs</a>. Vos clients réservent sans créer de compte, depuis votre fiche Google ou votre Instagram. Il n’y a pas de place de marché, de caisse ni de paiement en ligne : c’est fait pour les salons qui ont déjà leurs clients. Le comparatif complet est sur <a href="/alternative-planity">Alternative à Planity</a>.</p>
        </div>
      </Bloc>
    </Article>
  );
}

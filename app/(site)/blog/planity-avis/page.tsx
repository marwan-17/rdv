import type { Metadata } from "next";
import { Article, Bloc, DeuxChoix, NoteErreur, Tableau, articleSchema, metaArticle, verifierSortie } from "@/components/site/Article";
import { article } from "@/lib/site/contenu";

const SLUG = "planity-avis";
const CHEMIN = `/blog/${SLUG}`;
const A = article(SLUG);
const TITRE = A.titre;
const DESC = "Planity avis : 4,5/5 sur Trustpilot et 4,7/5 sur l’App Store pour l’appli des salons. Ce que les gérants apprécient, les critiques qui reviennent et pour qui c’est fait.";
export const metadata: Metadata = metaArticle(SLUG, "Planity avis 2027 : ce qu’en disent les salons et les clients", DESC);
export const revalidate = 3600;

const TRUSTPILOT = "https://fr.trustpilot.com/review/www.planity.com";
const APPSTORE = "https://apps.apple.com/fr/app/id1192719904";

export default function PlanityAvis() {
  verifierSortie(SLUG);
  return (
    <Article chemin={CHEMIN} fil={[{ label: "Blog", href: "/blog" }, { label: "Planity avis" }]} titre={TITRE} auteur maj={{ texte: "23 décembre 2026", iso: "2026-12-23" }} couverture={{ src: A.image, alt: A.alt }}
      chapoFort="Les avis sur Planity sont bons : 4,5/5 sur Trustpilot (3 701 avis) et 4,7/5 sur l’App Store pour l’appli des salons (environ 3 000 notes)."
      chapo="Les salons saluent surtout l’accompagnement et la simplicité. Les critiques parlent du prix côté gérants, et des remboursements côté clients. Nous éditons un outil concurrent : chaque note est donc datée, avec le lien pour vérifier."
      faq={[
        { q: "Planity est-il fiable ?", r: "C’est un service très connu en France, noté 4,5/5 sur Trustpilot avec 3 701 avis au 23 décembre 2026. Planity annonce plus de 60 000 professionnels utilisateurs." },
        { q: "Quels sont les inconvénients de Planity pour un salon ?", r: "Dans les avis, des gérants citent le prix, surtout quand ils travaillent seuls, et des réglages à faire sur ordinateur plutôt que sur le téléphone. Le tarif n’est pas affiché : il faut demander un devis." },
        { q: "Planity est-il sans engagement ?", r: "Oui, selon Planity, qui annonce aussi ne prendre ni commission sur les rendez-vous ni frais d’installation." },
        { q: "Quelle alternative à Planity pour un petit salon ?", r: "Si vous avez déjà vos clients et voulez seulement qu’ils réservent seuls, une page de réservation simple suffit. Go RDV coûte 19,99 € par mois pour 1 à 3 personnes, sans place de marché ni caisse." },
      ]}
      schema={[articleSchema(TITRE, CHEMIN, DESC, { image: A.image, publie: A.dateIso, maj: A.dateIso })]}
      mention="Article écrit par l’équipe de Go RDV, un concurrent de Planity, sans lien avec Planity. Planity est une marque de son propriétaire.">
      <Bloc titre="En bref">
        <ul className="s-liste">
          <li><b>Les notes sont élevées</b>, sur Trustpilot comme sur l’App Store.</li>
          <li><b>Les salons aiment</b> la formation, la disponibilité des conseillers et la prise en main.</li>
          <li><b>Les gérants critiquent</b> surtout le prix et les limites de l’appli sur téléphone.</li>
          <li><b>Les clients critiquent</b> surtout les remboursements et les rendez-vous annulés par un salon.</li>
        </ul>
      </Bloc>

      <Bloc titre="Les notes de Planity, site par site">
        <Tableau entetes={["Site", "Note", "Nombre", "Qui écrit"]} lignes={[
          ["Trustpilot", "4,5 / 5", "3 701 avis", "Salons et clients mélangés"],
          ["App Store (Planity Pro, iPhone)", "4,7 / 5", "Environ 3 000 notes", "Salons"],
        ]} />
        <p>Sources : <a href={TRUSTPILOT} rel="nofollow noopener" target="_blank">Planity sur Trustpilot</a> et <a href={APPSTORE} rel="nofollow noopener" target="_blank">Planity Pro sur l’App Store</a>. Regardez toujours <b>qui</b> écrit : l’avis d’un client mécontent de sa coupe ne dit rien du logiciel.</p>
        <NoteErreur releve="Notes relevées le 23 décembre 2026." />
      </Bloc>

      <Bloc titre="Ce que les salons apprécient">
        <ul className="s-liste">
          <li><b>L’accompagnement.</b> C’est le compliment le plus fréquent : des conseillers disponibles et une formation claire au démarrage.</li>
          <li><b>La prise en main.</b> La plateforme est souvent jugée intuitive.</li>
          <li><b>La réservation en ligne.</b> Des gérants disent recevoir plus de rendez-vous grâce à elle.</li>
        </ul>
      </Bloc>

      <Bloc titre="Ce qui revient dans les critiques">
        <h3 className="s-h3">Du côté des gérants</h3>
        <ul className="s-liste">
          <li><b>Le prix.</b> Sur l’App Store, une gérante seule dans son salon regrette une hausse de tarif. Un autre avis juge le prix élevé au regard de l’appli.</li>
          <li><b>L’appli sur téléphone.</b> Un avis regrette de devoir passer par un ordinateur pour certains réglages. Planity répond que beaucoup se font aussi sur mobile.</li>
        </ul>
        <h3 className="s-h3">Du côté des clients</h3>
        <ul className="s-liste">
          <li><b>Les remboursements</b>, jugés longs ou refusés, par exemple après l’annulation d’un rendez-vous payé d’avance.</li>
          <li><b>Les salons fermés</b> dont des créneaux restaient affichés.</li>
        </ul>
        <p>Ce sont des témoignages isolés, pas des statistiques. Ils donnent surtout de bonnes questions à poser avant de signer.</p>
      </Bloc>

      <Bloc titre="Notre avis : pour qui Planity est fait">
        <p>Planity est un outil complet, avec une place de marché, une caisse et un terminal de paiement. La vraie question est de savoir si vous allez vous en servir.</p>
        <DeuxChoix nom="Planity"
          nous={["vos clients vous trouvent déjà sur Google, Instagram ou par le bouche-à-oreille", "vous voulez seulement qu’ils réservent seuls", "vous voulez un prix affiché : 19,99 € par mois de 1 à 3 personnes"]}
          eux={["vous cherchez de nouveaux clients sur une place de marché", "vous avez besoin d’une caisse et d’un terminal", "vous voulez des rappels par SMS et un conseiller au téléphone"]} />
        <p>Pour aller plus loin : <a href="/blog/prix-planity">le prix de l’abonnement Planity et les 8 questions à poser</a>, ou <a href="/alternative-planity">Go RDV face à Planity, point par point</a>.</p>
      </Bloc>
    </Article>
  );
}

import type { Metadata } from "next";
import { Article, Bloc } from "@/components/site/Article";
import { CONTACT, FAQ_NOM, ORGANISATION, SITE } from "@/lib/site/contenu";

export const metadata: Metadata = {
  title: "À propos : pourquoi Go RDV existe",
  description: "Go RDV est un logiciel de prise de rendez-vous en ligne créé en France en 2026 pour les commerces de quartier : un prix affiché, pas d’engagement, rien à installer.",
  alternates: { canonical: "/a-propos" },
};

export default function APropos() {
  return (
    <Article chemin="/a-propos" fil={[{ label: "À propos" }]} titre="Pourquoi Go RDV existe."
      chapoFort="Go RDV est un logiciel de prise de rendez-vous en ligne créé en France en 2026 par Marwan, pour les commerces de quartier."
      chapo="Une idée simple : un prix affiché, pas d’engagement, et rien à installer pour les clients."
      faq={[FAQ_NOM]}
      schema={[{ "@context": "https://schema.org", "@type": "AboutPage", url: `${SITE}/a-propos`, mainEntity: ORGANISATION }]}>
      <Bloc titre="L’histoire">
        <p>Beaucoup de barbiers et de salons de quartier prennent encore leurs rendez-vous au téléphone, entre deux coupes. Les outils existants sont souvent sur devis, avec engagement, et demandent aux clients de créer un compte. Go RDV fait l’inverse : une page de réservation à votre nom, en ligne en quelques minutes, au même prix pour tout le monde.</p>
      </Bloc>
      <Bloc titre="Nos engagements">
        <div className="s-deux">
          <div><h3 className="s-h3">Un prix affiché</h3><p>19,99 € par mois, le même pour tous, publié sur le site.</p></div>
          <div><h3 className="s-h3">Pas d’engagement</h3><p>Résiliable en ligne, en 2 clics.</p></div>
          <div><h3 className="s-h3">Vos données</h3><p>Hébergées en Europe, jamais revendues.</p></div>
          <div><h3 className="s-h3">Une vraie personne</h3><p>Une question ? <a href={`mailto:${CONTACT}`}>{CONTACT}</a>, réponse dans la journée.</p></div>
        </div>
      </Bloc>
      <Bloc titre="Qui édite Go RDV ?">
        <p>Go RDV est édité par un entrepreneur individuel. Nom, SIRET et adresse dans les <a href="/mentions-legales">mentions légales</a>. À ne pas confondre avec GOrendezvous, un logiciel canadien pour la santé : <a href="/comparatif/go-rdv-ou-gorendezvous">voir la différence</a>.</p>
      </Bloc>
    </Article>
  );
}

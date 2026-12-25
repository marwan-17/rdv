import type { Metadata } from "next";
import { Article, Bloc, NoteErreur, Tableau, articleSchema } from "@/components/site/Article";
import { FAQ_NOM, ORGANISATION, RESEAUX } from "@/lib/site/contenu";

const CHEMIN = "/comparatif/go-rdv-ou-gorendezvous";
const TITRE = "Go RDV et GOrendezvous : est-ce la même chose ?";
const DESC = "Non. Go RDV (go-rdv.app) est un logiciel français pour barbiers et salons. GOrendezvous (gorendezvous.com) est un logiciel canadien pour la santé. Comment les reconnaître.";
const MAJ = { texte: "23 décembre 2026", iso: "2026-12-23" };
export const metadata: Metadata = { title: { absolute: "Go RDV ou GOrendezvous : quelle différence ?" }, description: DESC, alternates: { canonical: CHEMIN } };

export default function GoRdvOuGorendezvous() {
  return (
    <Article chemin={CHEMIN} fil={[{ label: "Comparer", href: "/comparer" }, { label: "Go RDV ou GOrendezvous" }]} titre={TITRE} auteur maj={MAJ}
      chapoFort="Non. Go RDV (go-rdv.app) et GOrendezvous (gorendezvous.com) sont deux logiciels différents, édités par deux entreprises sans lien entre elles."
      chapo="Go RDV est français et s’adresse aux barbiers et aux salons. GOrendezvous est canadien et s’adresse aux professionnels de la santé."
      faq={[
        FAQ_NOM,
        { q: "J’ai un rendez-vous pris sur GOrendezvous, pouvez-vous m’aider ?", r: "Non, nous n’avons pas accès à vos rendez-vous GOrendezvous. Passez par gorendezvous.com ou contactez directement votre praticien." },
        { q: "Les avis sur GOrendezvous concernent-ils Go RDV ?", r: "Non. Les avis publiés sous le nom GOrendezvous, par exemple sur Capterra, portent sur le logiciel canadien." },
        { q: "Combien coûte Go RDV ?", r: "19,99 € par mois de 1 à 3 personnes, 29,99 € par mois dès la 4e, sans engagement ni commission." },
      ]}
      schema={[articleSchema(TITRE, CHEMIN, DESC, { publie: MAJ.iso, maj: MAJ.iso }), { "@context": "https://schema.org", ...ORGANISATION }]}
      mention="GOrendezvous est une marque de son détenteur. Go RDV n’est pas affilié à GOrendezvous.">
      <Bloc titre="Les deux en un coup d’œil">
        <Tableau nous={1} entetes={["", "Go RDV", "GOrendezvous"]} lignes={[
          ["Site", "go-rdv.app", "gorendezvous.com"],
          ["Pays", "France", "Canada (Montréal)"],
          ["Création", "2026", "2012"],
          ["Pour qui", "Barbiers, coiffeurs, instituts, indépendants", "Massothérapeutes, psychologues, ostéopathes, physiothérapeutes…"],
          ["Ce qu’il fait", "Page de réservation, agenda, rappels par e-mail", "Agenda, dossiers patients, facturation, annuaire de professionnels"],
          ["Prix", "19,99 € / mois (1 à 3 personnes), 29,99 € dès 4", "Dès 59 $ / mois pour un professionnel, hors taxes"],
        ]} />
        <NoteErreur releve="Informations GOrendezvous relevées le 23 décembre 2026 sur gorendezvous.com et Capterra." />
      </Bloc>
      <Bloc titre="Comment reconnaître Go RDV">
        <ul className="s-liste">
          <li>L’adresse du site est <b>go-rdv.app</b>, et celle des pages de réservation commence toujours par <b>go-rdv.app/</b>.</li>
          <li>L’adresse e-mail est <b>contact@go-rdv.app</b>.</li>
          <li>Nos comptes officiels : {RESEAUX.map((r, i) => <span key={r.nom}>{i ? (i === RESEAUX.length - 1 ? " et " : ", ") : ""}<a href={r.lien}>{r.nom}</a></span>)}.</li>
        </ul>
      </Bloc>
      <Bloc titre="Lequel vous faut-il ?">
        <p>Vous avez un salon ou un barbershop en France : <a href="/">Go RDV</a> est fait pour vous. Vous êtes professionnel de la santé au Canada : c’est GOrendezvous qu’il vous faut, avec ses dossiers patients et ses liens avec les assureurs.</p>
      </Bloc>
    </Article>
  );
}

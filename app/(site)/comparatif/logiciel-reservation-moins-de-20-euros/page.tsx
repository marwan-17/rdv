import type { Metadata } from "next";
import { Article, Bloc, NoteErreur, Tableau, articleSchema } from "@/components/site/Article";
import type { QR } from "@/lib/site/contenu";

const CHEMIN = "/comparatif/logiciel-reservation-moins-de-20-euros";
const TITRE = "Logiciels de réservation à moins de 20 € par mois, sans engagement.";
const DESC = "Barbier ou salon : six logiciels de réservation à moins de 20 € par mois, sans engagement. Go RDV, Rezaly, Gloova, BarbaSync, Cutz et Tifly, prix relevés le 23 décembre 2026.";
const MAJ = { texte: "23 décembre 2026", iso: "2026-12-23" };
export const metadata: Metadata = { title: { absolute: "Logiciel de réservation barbier à moins de 20 €/mois (2027)" }, description: DESC, alternates: { canonical: CHEMIN } };

const OUTILS = [
  { nom: "Go RDV", titre: "Go RDV : le même prix de 1 à 3 personnes", texte: "19,99 € par mois pour 1 à 3 personnes, 29,99 € dès la 4e, sans TVA à ajouter. Une page de réservation à votre nom, un agenda par personne, un rappel par e-mail la veille. Vos clients réservent sans créer de compte. Pas de SMS, pas de paiement en ligne, pas d’essai gratuit. Pour qui : un salon de 2 ou 3 personnes qui a déjà ses clients." },
  { nom: "Rezaly", titre: "Rezaly : pour un barbier seul", texte: "10 € par mois, rappels par e-mail inclus, SMS en option à 5 € par mois, 14 jours d’essai. Rezaly précise que son agenda convient à un barbier indépendant et ne permet pas de choisir entre plusieurs barbiers. Pour qui : un barbier qui travaille seul." },
  { nom: "Gloova", titre: "Gloova : pour la beauté, avec acompte", texte: "Une formule gratuite limitée à 5 rendez-vous par mois, puis 9,99 €, 13,99 € (avec acompte en ligne) ou 15,99 € TTC (équipe illimitée, un agenda par employé). 14 jours d’essai. Pour qui : les pros de la beauté, seuls ou en équipe, qui veulent demander un acompte." },
  { nom: "BarbaSync", titre: "BarbaSync : pour un ou deux barbiers", texte: "9,99 € par mois pour 1 barbier, 18,99 € pour 2, 27,99 € à partir de 3, avec les mêmes fonctions dans toutes les formules. 7 jours d’essai. L’éditeur donne un contact au Brésil. Pour qui : un barbershop de une ou deux personnes." },
  { nom: "Cutz", titre: "Cutz : la réservation par la vidéo", texte: "Une formule gratuite sans limite de rendez-vous, Solo à 19 € par mois, Salon à 29 € dès le premier employé. Vos coupes passent en vidéo dans l’appli, et les clients proches réservent depuis la vidéo. 30 jours d’essai. Pour qui : ceux qui filment leur travail et cherchent de nouveaux clients." },
  { nom: "Tifly", titre: "Tifly : pour une équipe jusqu’à 5", texte: "19 € HT par mois jusqu’à 5 personnes, 29 € HT au-delà, soit 22,80 € et 34,80 € avec une TVA à 20 %. Page à votre nom, rappels par e-mail, reprise de votre fichier clients. 14 jours d’essai. Pour qui : une équipe de 4 ou 5 qui récupère la TVA." },
];

const FAQ: QR[] = [
  { q: "Quel logiciel de réservation pour barbier coûte moins de 20 € par mois ?", r: "Au 23 décembre 2026 : Go RDV (19,99 € pour 1 à 3 personnes), Rezaly (10 €), Gloova (9,99 € à 15,99 €), BarbaSync (9,99 € pour 1 barbier, 18,99 € pour 2), Cutz Solo (19 €) et Tifly (19 € HT, soit 22,80 € TTC)." },
  { q: "Lequel est le moins cher pour un barbier seul ?", r: "En formule payante, Gloova et BarbaSync (9,99 € par mois), puis Rezaly (10 € par mois). Cutz a aussi une formule gratuite. Go RDV coûte 19,99 € par mois, que vous soyez seul ou trois." },
  { q: "Et pour une équipe de 3 personnes ?", r: "Gloova Ultra est à 15,99 € TTC, Go RDV à 19,99 €, Tifly à 19 € HT (22,80 € TTC), BarbaSync à 27,99 € et Cutz Salon à 29 € par mois. Rezaly est prévu pour une personne seule." },
  { q: "Ces logiciels sont-ils sans engagement ?", r: "Oui, les six annoncent un abonnement sans engagement. Vérifiez quand même la date de fin de votre mois en cours avant de résilier." },
  { q: "Faut-il regarder le prix HT ou TTC ?", r: "Le prix TTC si vous ne récupérez pas la TVA, ce qui est le cas de beaucoup de micro-entreprises. Le prix HT si vous la récupérez. Go RDV ne facture pas de TVA (article 293 B du CGI) : 19,99 € est le prix que vous payez." },
];

export default function MoinsDe20Euros() {
  const liste = { "@context": "https://schema.org", "@type": "ItemList", name: "Logiciels de réservation à moins de 20 € par mois", itemListElement: OUTILS.map((o, i) => ({ "@type": "ListItem", position: i + 1, name: o.nom })) };
  return (
    <Article chemin={CHEMIN} fil={[{ label: "Comparer", href: "/comparer" }, { label: "Moins de 20 € par mois" }]} titre={TITRE} auteur maj={MAJ}
      chapoFort="Six logiciels de réservation pour barbiers et salons affichent un prix de moins de 20 € par mois, sans engagement : Go RDV, Rezaly, Gloova, BarbaSync, Cutz et Tifly (hors taxes)."
      chapo="Seul, vous trouverez moins cher que Go RDV. À 2 ou 3, l’ordre change, parce que certains prix montent avec l’équipe. Voici les prix pour chaque taille de salon."
      faq={FAQ}
      schema={[articleSchema(TITRE, CHEMIN, DESC, { publie: MAJ.iso, maj: MAJ.iso }), liste]}
      mention="Marques citées propriété de leurs détenteurs. Go RDV n’est affilié à aucun des outils comparés.">
      <Bloc titre="Le prix selon la taille de votre salon">
        <Tableau nous={1} entetes={["Par mois", "Go RDV", "Rezaly", "Gloova", "BarbaSync", "Cutz", "Tifly"]} lignes={[
          ["1 personne", "19,99 €", "10 €", "9,99 €", "9,99 €", "0 € ou 19 €", "19 € HT"],
          ["2 personnes", "19,99 €", { non: "Non prévu" }, "15,99 €", "18,99 €", "29 €", "19 € HT"],
          ["3 personnes", "19,99 €", { non: "Non prévu" }, "15,99 €", "27,99 €", "29 €", "19 € HT"],
          ["4 personnes", "29,99 €", { non: "Non prévu" }, "15,99 €", "27,99 €", "29 €", "19 € HT"],
          ["Essai gratuit", { non: "Non" }, "14 jours", "14 jours", "7 jours", "30 jours", "14 jours"],
          ["Engagement", "Sans", "Sans", "Sans", "Sans", "Sans", "Sans"],
        ]} />
        <NoteErreur releve="Prix mensuels, sans remise annuelle, relevés le 23 décembre 2026 sur rezaly.fr, gloova.fr, barbasync.com, cutzpro.app et tifly.fr. Tifly affiche ses prix hors taxes (19 € HT = 22,80 € TTC). Rezaly, BarbaSync et Cutz ne précisent pas HT ou TTC." />
      </Bloc>
      {OUTILS.map((o) => <Bloc key={o.nom} titre={o.titre}><p>{o.texte}</p></Bloc>)}
      <Bloc titre="Comment choisir en trois questions">
        <ul className="s-liste">
          <li><b>Combien serez-vous dans un an ?</b> Un prix par barbier double vite. Regardez la ligne de votre future équipe, pas celle d’aujourd’hui.</li>
          <li><b>Avez-vous besoin d’un acompte ou de SMS ?</b> Si oui, regardez Gloova, Cutz ou Rezaly. Go RDV envoie des rappels par e-mail et n’encaisse pas.</li>
          <li><b>Vos clients vous trouvent-ils déjà ?</b> Si oui, une page de réservation sur votre fiche Google et votre Instagram suffit. Sinon, voyez aussi <a href="/comparatif/logiciels-reservation-barbier">les places de marché comme Planity ou Booksy</a>.</li>
        </ul>
      </Bloc>
      <Bloc titre="Notre méthode"><p>Nous éditons Go RDV : ce comparatif n’est donc pas neutre. Pour rester juste, nous citons les prix publiés par chaque éditeur, avec la date du relevé, y compris quand ils sont plus bas que le nôtre. Nous n’avons pas testé ces logiciels dans un salon. Le détail de notre prix est sur <a href="/tarifs">la page Tarifs</a>.</p></Bloc>
    </Article>
  );
}

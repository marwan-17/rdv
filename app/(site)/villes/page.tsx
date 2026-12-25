import type { Metadata } from "next";
import { Article, Bloc } from "@/components/site/Article";
import { VILLES } from "@/lib/site/contenu";

export const metadata: Metadata = {
  title: "Logiciel de rendez-vous pour salons, dans 15 grandes villes",
  description: "Go RDV, le logiciel de prise de rendez-vous en ligne des salons à Paris, Marseille, Lyon, Toulouse, Nice, Nantes et dans 15 grandes villes de France. 19,99 € par mois.",
  alternates: { canonical: "/villes" },
};

export default function Villes() {
  return (
    <Article chemin="/villes" fil={[{ label: "Villes" }]} titre="Le logiciel de rendez-vous des salons, ville par ville."
      chapoFort="Go RDV équipe les barbiers, coiffeurs et instituts partout en France, pour 19,99 € par mois sans engagement."
      chapo="Choisissez votre ville.">
      <Bloc titre="Choisissez votre ville">
        <div className="s-puces" style={{ justifyContent: "flex-start" }}>
          {VILLES.map((v) => <a key={v.slug} className="s-puce" href={`/logiciel-rendez-vous/${v.slug}`}>{v.nom}</a>)}
        </div>
      </Bloc>
      <Bloc titre="Votre ville n’est pas dans la liste ?">
        <p>Go RDV fonctionne partout : votre page de réservation est en ligne, vos clients réservent d’où ils veulent. Le prix est le même pour tous, 19,99 € par mois.</p>
      </Bloc>
    </Article>
  );
}

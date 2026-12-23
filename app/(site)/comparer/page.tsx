import type { Metadata } from "next";
import { Article, Bloc, CartesLiens } from "@/components/site/Article";

export const metadata: Metadata = {
  title: "Comparer Go RDV aux autres logiciels de réservation",
  description: "Go RDV face à Planity, Booksy, Treatwell et Fresha : prix, engagement, commissions, compte client. Des comparaisons datées, à partir d’informations publiques.",
  alternates: { canonical: "/comparer" },
};

export default function Comparer() {
  return (
    <Article chemin="/comparer" fil={[{ label: "Comparer" }]} titre="Comparer Go RDV aux autres logiciels."
      chapoFort="Go RDV est une page de réservation à 19,99 € par mois, sans engagement :"
      chapo="voici ce qui le distingue de Planity, Booksy, Treatwell et Fresha. Chaque comparaison est datée et ne cite que des informations publiques.">
      <Bloc titre="Les comparaisons">
        <CartesLiens liens={[
          { titre: "Alternative à Planity", texte: "Prix affiché, caisse, compte client.", href: "/alternative-planity" },
          { titre: "Alternative à Booksy", texte: "59 € HT/mois contre 19,99 €.", href: "/alternative-booksy" },
          { titre: "Alternative à Treatwell", texte: "Commission sur les nouveaux clients.", href: "/alternative-treatwell" },
          { titre: "Alternative à Fresha", texte: "Abonnement par membre, hors TVA.", href: "/alternative-fresha" },
          { titre: "Logiciels pour barbiers 2027", texte: "Le comparatif complet.", href: "/comparatif/logiciels-reservation-barbier" },
          { titre: "Moins de 20 € par mois", texte: "Six logiciels à petit prix, comparés.", href: "/comparatif/logiciel-reservation-moins-de-20-euros" },
          { titre: "Go RDV ou GOrendezvous ?", texte: "Deux noms proches, deux entreprises.", href: "/comparatif/go-rdv-ou-gorendezvous" },
          { titre: "Vous utilisiez Kiute ou Wavy ?", texte: "Ce qu’ils sont devenus.", href: "/migrer-depuis-kiute-wavy" },
        ]} />
      </Bloc>
    </Article>
  );
}

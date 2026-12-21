import type { Metadata } from "next";
import { Article, Bloc, CartesLiens } from "@/components/site/Article";

export const metadata: Metadata = {
  title: "Guides pour gérer vos rendez-vous en salon",
  description: "Des réponses courtes aux questions des gérants de salon : prix d’un logiciel de réservation, bouton Réserver sur Google, rappels, absences.",
  alternates: { canonical: "/guides" },
};

export default function Guides() {
  return (
    <Article chemin="/guides" fil={[{ label: "Guides" }]} titre="Guides pour gérer vos rendez-vous."
      chapo="Des réponses courtes aux questions que se posent les gérants de salon : prix, fiche Google, rappels, absences.">
      <Bloc titre="Tous les guides">
        <CartesLiens liens={[
          { titre: "Combien coûte un logiciel de réservation en 2027 ?", texte: "Abonnement, commissions, frais : le vrai prix.", href: "/guides/prix-logiciel-reservation-salon" },
          { titre: "Ajouter un bouton Réserver sur Google", texte: "Étape par étape, 5 minutes.", href: "/guides/bouton-reserver-google" },
        ]} />
      </Bloc>
    </Article>
  );
}

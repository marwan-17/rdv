import type { Metadata } from "next";
import { MiseEnPlace } from "@/app/mise-en-place/MiseEnPlace";

export const metadata: Metadata = { title: "Démo mise en place", robots: { index: false } };

// Démo de l'inscription sans compte ni base : rien n'est enregistré (brouillon local seulement).
export default function Demo() {
  return <MiseEnPlace salonCree={null} prenomCompte="Karim" demo />;
}

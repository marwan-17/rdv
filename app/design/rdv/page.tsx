import type { Metadata } from "next";
import { DemoRdv } from "./DemoRdv";

export const metadata: Metadata = { title: "Démo gérer son rendez-vous", robots: { index: false } };

// Démo de la page « gérer son rendez-vous » (lien de l'e-mail), sans base. ?bientot=1 : moins de 2 h avant.
export default async function Page({ searchParams }: { searchParams: Promise<{ bientot?: string }> }) {
  const { bientot } = await searchParams;
  return <DemoRdv bientot={bientot === "1"} />;
}

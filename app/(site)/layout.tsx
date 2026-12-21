import type { Metadata } from "next";
import { EnTete } from "@/components/site/EnTete";
import { Animations } from "@/components/site/Animations";
import { SITE } from "@/lib/site/contenu";
import "./site.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  openGraph: { siteName: "Go RDV", locale: "fr_FR", type: "website" },
  twitter: { card: "summary_large_image" },
};

export default function LayoutSite({ children }: { children: React.ReactNode }) {
  return (
    <div className="s-page">
      <EnTete />
      {children}
      <Animations />
    </div>
  );
}

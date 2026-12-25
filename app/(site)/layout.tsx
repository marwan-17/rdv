import type { Metadata } from "next";
import { EnTete } from "@/components/site/EnTete";
import { Animations } from "@/components/site/Animations";
import { SITE } from "@/lib/site/contenu";
import "./site.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  openGraph: { siteName: "Go RDV", locale: "fr_FR", type: "website" },
  twitter: { card: "summary_large_image" },
  // Vérification de propriété : Bing Webmaster Tools et Google Search Console.
  verification: { google: "99MYhGXCK5VA-XBaAWBqA0sci2UtG0v17vq2Z9lrCGs", other: { "msvalidate.01": "E8529882446BDEE226128FCED5B2B7A2" } },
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

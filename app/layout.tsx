import type { Metadata, Viewport } from "next";
import { Funnel_Display, Funnel_Sans } from "next/font/google";
import { BRAND } from "@/lib/config";
import "./globals.css";
import { MesureVisites } from "@/components/MesureVisites";
import { FournisseurLangue } from "@/components/i18n/Langue";
import { langueRequete } from "@/lib/i18n/serveur";
import { LiensAppli } from "@/components/LiensAppli";

const funnelDisplay = Funnel_Display({ subsets: ["latin"], weight: "variable", variable: "--font-funnel-display", display: "swap" });
const funnelSans = Funnel_Sans({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-funnel-sans", display: "swap" });

export const metadata: Metadata = {
  title: { default: BRAND, template: `%s · ${BRAND}` },
  description: "La prise de rendez-vous en ligne la plus simple pour les salons et commerces de quartier.",
};

export const viewport: Viewport = {
  themeColor: "#FAFAF9",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const langue = await langueRequete();
  return (
    <html lang={langue} className={`${funnelDisplay.variable} ${funnelSans.variable}`} suppressHydrationWarning>
      <head>
        {/* Appli mobile (lib/appli.ts) : classe « appli » pour laisser la place à l'heure et à l'encoche. */}
        <script dangerouslySetInnerHTML={{ __html: "if(navigator.userAgent.indexOf('GoRDVApp')>-1)document.documentElement.classList.add('appli')" }} />
      </head>
      <body><FournisseurLangue langue={langue}>{children}</FournisseurLangue><LiensAppli /><MesureVisites /></body>
    </html>
  );
}

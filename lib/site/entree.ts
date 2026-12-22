import { inject, pageview } from "@vercel/analytics";
import { suivreLiensAppli } from "@/lib/liens-appli";
import { appareilInterne } from "@/lib/visites-internes";
import { brancherSite } from "./navigateur";

/* Script des pages du site allégées (sans React), assemblé et posé dans la page par scripts/alleger-site.mjs. */

/** Configuration Vercel Analytics, remplacée au build. */
declare const CONFIG_MESURE: string;

brancherSite();
suivreLiensAppli();

// Même mesure d'audience que components/MesureVisites.tsx : la « route » sert au tri de /admin/statistiques.
const path = window.location.pathname;
inject({ framework: "next", disableAutoTrack: true, beforeSend: (e) => (appareilInterne() ? null : e) }, CONFIG_MESURE || undefined);
pageview({ route: path.replace(/^\/logiciel-rendez-vous\/[^/]+$/, "/logiciel-rendez-vous/[ville]"), path });

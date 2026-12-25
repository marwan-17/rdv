import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site/contenu";

const PRIVE = ["/espace", "/admin", "/connexion", "/design", "/auth", "/api", "/rdv", "/rejoindre", "/mise-en-place"];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: PRIVE },
      // Moteurs de réponse IA : accès explicite aux pages publiques.
      { userAgent: ["OAI-SearchBot", "ChatGPT-User", "PerplexityBot", "Claude-SearchBot", "Claude-User", "Googlebot", "Bingbot"], allow: "/", disallow: PRIVE },
    ],
    sitemap: `${SITE}/sitemap.xml`,
    host: SITE,
  };
}

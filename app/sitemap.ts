import type { MetadataRoute } from "next";
import { MAJ_ISO, PAGES, SITE } from "@/lib/site/contenu";

export default function sitemap(): MetadataRoute.Sitemap {
  return PAGES.map((p) => ({ url: `${SITE}${p.chemin === "/" ? "" : p.chemin}`, lastModified: MAJ_ISO, changeFrequency: p.priorite >= 0.8 ? "weekly" : "monthly", priority: p.priorite }));
}

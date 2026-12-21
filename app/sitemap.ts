import type { MetadataRoute } from "next";
import { MAJ_ISO, SITE, pagesSite } from "@/lib/site/contenu";

export const revalidate = 3600;

export default function sitemap(): MetadataRoute.Sitemap {
  return pagesSite().map((p) => ({ url: `${SITE}${p.chemin === "/" ? "" : p.chemin}`, lastModified: MAJ_ISO, changeFrequency: p.priorite >= 0.8 ? "weekly" : "monthly", priority: p.priorite }));
}

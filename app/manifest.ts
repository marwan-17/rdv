import type { MetadataRoute } from "next";
import { BRAND } from "@/lib/config";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: BRAND,
    short_name: BRAND,
    start_url: "/espace",
    display: "standalone",
    background_color: "#FAFAF9",
    theme_color: "#FAFAF9",
    icons: [
      { src: "/icone/go-rdv-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icone/go-rdv-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icone/go-rdv-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}

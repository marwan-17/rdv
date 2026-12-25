"use client";
import { useEffect } from "react";
import { estAppli } from "@/lib/appli";

type AppPlugin = { addListener: (evt: string, f: (x: { url?: string }) => void) => unknown };

/*
 * Dans l'appli iPhone : un lien universel go-rdv.app (ex. bouton « Me connecter directement » de l'e-mail)
 * ouvre l'appli ; on charge alors cette adresse dans la vue de l'appli (la session est créée ici, pas dans Safari).
 */
export function LiensAppli() {
  useEffect(() => {
    if (!estAppli(navigator.userAgent)) return;
    const app = (window as unknown as { Capacitor?: { Plugins?: { App?: AppPlugin } } }).Capacitor?.Plugins?.App;
    if (!app) return;
    app.addListener("appUrlOpen", ({ url }) => {
      if (!url) return;
      try {
        const u = new URL(url);
        if (u.host !== window.location.host) return;
        if (u.pathname + u.search !== window.location.pathname + window.location.search) window.location.assign(u.pathname + u.search + u.hash);
      } catch { /* adresse illisible : on ignore */ }
    });
  }, []);
  return null;
}

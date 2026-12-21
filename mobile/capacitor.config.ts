import type { CapacitorConfig } from "@capacitor/cli";

/*
 * L'appli ouvre directement l'espace gérant du site (/espace, qui renvoie vers /connexion
 * si personne n'est connecté). Le site reconnaît l'appli au marqueur « GoRDVApp » du
 * user-agent (lib/appli.ts) : connexion par code e-mail seulement, pas d'inscription,
 * pas d'abonnement ni de prix.
 *
 * Adresse ouverte : GO_RDV_URL au moment de « npx cap sync » (par défaut la production).
 * Exemple pour la préprod : GO_RDV_URL=https://…vercel.app npx cap sync ios
 * Les liens vers d'autres sites (Stripe, Google, Instagram…) s'ouvrent dans Safari.
 */
const url = (process.env.GO_RDV_URL ?? "https://go-rdv.app").replace(/\/$/, "");

const config: CapacitorConfig = {
  appId: "app.gordv.espace",
  appName: "Go RDV",
  webDir: "www",
  appendUserAgent: "GoRDVApp",
  backgroundColor: "#FAFAF9",
  server: {
    url: `${url}/espace`,
    cleartext: false,
    // Sans ça, toute page hors de /espace (ex. /connexion) partait dans Safari.
    allowNavigation: [new URL(url).host],
  },
  plugins: {
    // Notification affichée même quand l'appli est ouverte.
    PushNotifications: { presentationOptions: ["badge", "sound", "alert"] },
  },
  ios: {
    contentInset: "never", // le site gère les marges (env(safe-area-inset-*)) ; "automatic" décalait le menu du bas
  },
};

export default config;

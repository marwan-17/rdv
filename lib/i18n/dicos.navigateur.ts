import type { Langue } from "./index";

/** Côté navigateur : seul le dictionnaire de la langue affichée est téléchargé (rien à charger en français). */
export const DICOS: Partial<Record<Langue, Record<string, string>>> = { fr: {} };

const SOURCES: Record<Exclude<Langue, "fr">, () => Promise<{ default: Record<string, string> }>> = {
  en: () => import("./en"),
  es: () => import("./es"),
  de: () => import("./de"),
  it: () => import("./it"),
};
const enCours: Partial<Record<Langue, Promise<unknown>>> = {};

/** null = déjà prêt. En cas d'échec réseau, on garde le français plutôt que de bloquer la page. */
export function chargerDico(l: Langue): Promise<unknown> | null {
  if (DICOS[l] || l === "fr") return null;
  return (enCours[l] ??= SOURCES[l]().then((m) => { DICOS[l] = m.default; }, () => { DICOS[l] = {}; }));
}

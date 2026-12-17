/**
 * Multilingue minimal : le texte français sert de clé.
 * t("Choisissez une prestation") renvoie la traduction de la langue courante, ou le français s'il manque.
 * Variables : t("Renvoyer dans {n} s", { n: 30 }).
 */
import en from "./en";
import es from "./es";
import de from "./de";
import it from "./it";

export const LANGUES = ["fr", "en", "es", "de", "it"] as const;
export type Langue = (typeof LANGUES)[number];
export const NOMS_LANGUES: Record<Langue, string> = { fr: "Français", en: "English", es: "Español", de: "Deutsch", it: "Italiano" };
export const LOCALES: Record<Langue, string> = { fr: "fr-FR", en: "en-GB", es: "es-ES", de: "de-DE", it: "it-IT" };
const DICOS: Record<Langue, Record<string, string>> = { fr: {}, en, es, de, it };

/** Pays → langue de la page (par défaut pour un nouveau salon). */
export const PAYS: { code: string; nom: string; langue: Langue }[] = [
  { code: "FR", nom: "France", langue: "fr" },
  { code: "BE", nom: "Belgique", langue: "fr" },
  { code: "CH", nom: "Suisse", langue: "fr" },
  { code: "LU", nom: "Luxembourg", langue: "fr" },
  { code: "ES", nom: "España", langue: "es" },
  { code: "DE", nom: "Deutschland", langue: "de" },
  { code: "AT", nom: "Österreich", langue: "de" },
  { code: "IT", nom: "Italia", langue: "it" },
  { code: "GB", nom: "United Kingdom", langue: "en" },
  { code: "IE", nom: "Ireland", langue: "en" },
];
export function langueDuPays(pays: string | null | undefined): Langue {
  return PAYS.find((p) => p.code === (pays ?? "").toUpperCase())?.langue ?? "fr";
}
export function paysDeLaLangue(l: Langue): string {
  return ({ fr: "FR", en: "GB", es: "ES", de: "DE", it: "IT" } as const)[l];
}

export function estLangue(x: unknown): x is Langue {
  return typeof x === "string" && (LANGUES as readonly string[]).includes(x);
}

/** « fr-FR,fr;q=0.9,en;q=0.8 » → première langue gérée, sinon français. */
export function langueDuNavigateur(accept: string | null | undefined): Langue {
  for (const part of (accept ?? "").split(",")) {
    const code = part.trim().slice(0, 2).toLowerCase();
    if (estLangue(code)) return code;
  }
  return "fr";
}

// Langue de la page en cours (formats de date/heure). Fixée par le fournisseur de langue au rendu.
let courante: Langue = "fr";
export function definirLangue(l: Langue) { courante = l; }
export function langueCourante(): Langue { return courante; }
export function locale(): string { return LOCALES[courante]; }

export type Vars = Record<string, string | number>;
export function traduire(l: Langue, fr: string, vars?: Vars): string {
  let s = (l === "fr" ? undefined : DICOS[l][fr]) ?? fr;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.split(`{${k}}`).join(String(v));
  return s;
}
export type T = (fr: string, vars?: Vars) => string;
export const tPour = (l: Langue): T => (fr, vars) => traduire(l, fr, vars);
/** Traduction dans la langue courante (code hors composants : formats, messages d'erreur). */
export const t: T = (fr, vars) => traduire(courante, fr, vars);

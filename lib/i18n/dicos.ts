import en from "./en";
import es from "./es";
import de from "./de";
import it from "./it";
import type { Langue } from "./index";

/** Côté serveur : tous les dictionnaires. Côté navigateur, « #dicos » (package.json) pointe vers dicos.navigateur.ts. */
export const DICOS: Partial<Record<Langue, Record<string, string>>> = { fr: {}, en, es, de, it };

export function chargerDico(l: Langue): Promise<unknown> | null {
  return DICOS[l] ? null : Promise.resolve();
}

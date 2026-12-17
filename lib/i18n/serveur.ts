import { cookies, headers } from "next/headers";
import { estLangue, langueDuNavigateur, tPour, type Langue } from "./index";

/** Langue choisie (cookie « langue »), sinon celle du navigateur. `defaut` = langue du salon pour ses pages. */
export async function langueRequete(defaut?: Langue): Promise<Langue> {
  const c = (await cookies()).get("langue")?.value;
  if (estLangue(c)) return c;
  if (defaut) return defaut;
  return langueDuNavigateur((await headers()).get("accept-language"));
}
export async function tServeur(defaut?: Langue) {
  const l = await langueRequete(defaut);
  return { langue: l, t: tPour(l) };
}

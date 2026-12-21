import { headers } from "next/headers";
import { estAppli } from "./appli";

/** true si la page est ouverte depuis l'appli mobile Go RDV. */
export async function dansAppli(): Promise<boolean> {
  return estAppli((await headers()).get("user-agent"));
}

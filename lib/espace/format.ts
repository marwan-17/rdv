import { locale } from "@/lib/i18n";
import { TZ } from "@/lib/config";
import { parisDay, parisTime } from "@/lib/time";
import type { Rdv } from "./types";

/** "10:30" */
export const heure = (iso: string) => parisTime(new Date(iso));

/** "mer. 16 déc." */
export function jourCourtIso(iso: string | Date): string {
  return new Intl.DateTimeFormat(locale(), { timeZone: TZ, weekday: "short", day: "numeric", month: "short" }).format(new Date(iso));
}

/** "Mercredi 16 décembre" */
export function jourLong(d: Date | string): string {
  const s = new Intl.DateTimeFormat(locale(), { timeZone: TZ, weekday: "long", day: "numeric", month: "long" }).format(new Date(d));
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** "Dans 25 min", "Dans 2 h", "En cours", "Terminé" */
export function dans(r: Pick<Rdv, "starts_at" | "ends_at">, maintenant = Date.now()): string {
  const d = new Date(r.starts_at).getTime(), f = new Date(r.ends_at).getTime();
  if (maintenant >= f) return "Terminé";
  if (maintenant >= d) return "En cours";
  const min = Math.round((d - maintenant) / 60000);
  if (min < 60) return `Dans ${min} min`;
  const h = Math.floor(min / 60), m = min % 60;
  if (parisDay(new Date(d)) !== parisDay(new Date(maintenant))) return jourCourtIso(new Date(d));
  return m ? `Dans ${h} h ${String(m).padStart(2, "0")}` : `Dans ${h} h`;
}

export function nomClient(r: Pick<Rdv, "customers">): string {
  const c = r.customers;
  if (!c) return "Client";
  return `${c.first_name} ${c.last_name}`.trim() || "Client";
}

/** +33612345678 -> 06 12 34 56 78 */
export function telAffiche(t: string | null | undefined): string {
  if (!t) return "";
  if (t.startsWith("+33") && t.length === 12) return ("0" + t.slice(3)).replace(/(\d{2})(?=\d)/g, "$1 ");
  return t;
}

export const dureeMin = (r: Pick<Rdv, "starts_at" | "ends_at">) => Math.round((new Date(r.ends_at).getTime() - new Date(r.starts_at).getTime()) / 60000);

export const LIBELLE_STATUT: Record<Rdv["status"], string> = {
  confirmed: "Confirmé", done: "Venu", no_show: "Absent", cancelled: "Annulé",
};

export function libelleSource(r: Pick<Rdv, "source" | "created_at">): string {
  if (r.source === "web") return `en ligne, ${jourCourtIso(r.created_at)}`;
  return r.source === "phone" ? "par téléphone" : "au comptoir";
}

import { locale, t } from "@/lib/i18n";
import { parisDay, parisTime } from "./time";

export type CreneauBrut = { starts_at: string; member_id: string };
export type Horaire = { heure: string; starts_at: string; membres: string[] };
export type JourDispo = { jour: string; horaires: Horaire[] };

/** Regroupe les créneaux renvoyés par la base par jour (heure de Paris), puis par heure. */
export function grouperCreneaux(liste: CreneauBrut[]): JourDispo[] {
  const jours = new Map<string, Map<string, Horaire>>();
  for (const c of liste) {
    const d = new Date(c.starts_at);
    const jour = parisDay(d);
    const heure = parisTime(d);
    if (!jours.has(jour)) jours.set(jour, new Map());
    const parHeure = jours.get(jour)!;
    const h = parHeure.get(heure) ?? { heure, starts_at: d.toISOString(), membres: [] };
    if (!h.membres.includes(c.member_id)) h.membres.push(c.member_id);
    parHeure.set(heure, h);
  }
  return [...jours.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([jour, m]) => ({ jour, horaires: [...m.values()].sort((a, b) => a.heure.localeCompare(b.heure)) }));
}

const fmt = (opts: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale(), { timeZone: "Europe/Paris", ...opts });

/** "lun." / "15" pour la bande des jours */
export function etiquetteJour(jour: string): { court: string; numero: string } {
  const d = new Date(`${jour}T12:00:00Z`);
  return { court: fmt({ weekday: "short" }).format(d), numero: fmt({ day: "numeric" }).format(d) };
}

/** "Mar. 16 déc." */
export function jourCourt(jour: string): string {
  const s = fmt({ weekday: "short", day: "numeric", month: "short" }).format(new Date(`${jour}T12:00:00Z`));
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** "Décembre 2026" */
export function moisAnnee(jour: string): string {
  const s = fmt({ month: "long", year: "numeric" }).format(new Date(`${jour}T12:00:00Z`));
  return s.charAt(0).toUpperCase() + s.slice(1);
}

/** "aujourd'hui", "demain", "jeudi 18 décembre" */
export function quandRelatif(jour: string, aujourdhui: string): string {
  if (jour === aujourdhui) return t("aujourd'hui");
  const demain = new Date(`${aujourdhui}T12:00:00Z`);
  demain.setUTCDate(demain.getUTCDate() + 1);
  if (jour === demain.toISOString().slice(0, 10)) return t("demain");
  return fmt({ weekday: "long", day: "numeric", month: "long" }).format(new Date(`${jour}T12:00:00Z`));
}

/** "9:40" */
export function heureAffichee(hhmm: string): string {
  const [h, m] = hhmm.split(":");
  return `${Number(h)}:${m}`;
}

import { locale } from "@/lib/i18n";
import { TZ } from "./config";

/*
 * Règle : tout est stocké en UTC dans la base. Les horaires saisis par le
 * gérant (« 9h-12h ») sont des heures de Paris, converties ici au moment
 * du calcul. Ces fonctions gèrent les changements d'heure (fin mars, fin octobre).
 */

/** Décalage (ms) de Paris par rapport à UTC à un instant donné. */
export function tzOffsetMs(at: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: TZ, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit",
  }).formatToParts(at);
  const g = (t: string) => Number(parts.find((p) => p.type === t)!.value);
  const asUtc = Date.UTC(g("year"), g("month") - 1, g("day"), g("hour"), g("minute"), g("second"));
  return asUtc - Math.floor(at.getTime() / 1000) * 1000;
}

/**
 * "2027-03-28" + "09:00" (heure de Paris) -> instant UTC.
 * Heure inexistante (nuit du passage à l'heure d'été, 2h-3h) : décalée d'une heure plus tard.
 * Heure en double (nuit du passage à l'heure d'hiver, 2h-3h) : la seconde occurrence.
 */
export function parisToDate(day: string, hhmm: string): Date {
  const [y, m, d] = day.split("-").map(Number);
  const [hh, mm] = hhmm.split(":").map(Number);
  const guess = Date.UTC(y, m - 1, d, hh, mm);
  let t = guess - tzOffsetMs(new Date(guess));
  t = guess - tzOffsetMs(new Date(t));
  return new Date(t);
}

/** Instant -> "YYYY-MM-DD" à Paris. */
export function parisDay(d: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

/** Instant -> "HH:MM" à Paris. */
export function parisTime(d: Date): string {
  return new Intl.DateTimeFormat(locale(), { timeZone: TZ, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(d);
}

export function addDays(day: string, n: number): string {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

/** 0 = dimanche (comme member_hours.weekday). */
export function weekday(day: string): number {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function toMin(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

export function fromMin(n: number): string {
  return `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`;
}

/** "9h30", "14h" */
export function fmtHour(d: Date | string): string {
  const [h, m] = parisTime(new Date(d)).split(":");
  return m === "00" ? `${Number(h)}h` : `${Number(h)}h${m}`;
}

/** "mardi 16 décembre" */
export function fmtDayLong(d: Date | string): string {
  return new Intl.DateTimeFormat(locale(), { timeZone: TZ, weekday: "long", day: "numeric", month: "long" }).format(new Date(d));
}

/** Prix en centimes -> "20 €" ou "22,50 €" */
export function fmtPrice(cents: number | null | undefined): string {
  if (cents == null) return "";
  const euros = cents / 100;
  return new Intl.NumberFormat(locale(), { style: "currency", currency: "EUR", minimumFractionDigits: cents % 100 ? 2 : 0 }).format(euros);
}

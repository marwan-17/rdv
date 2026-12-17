import { parisDay, parisTime, weekday, addDays } from "./time";
import { JOURS, type Semaine } from "./metiers";
import { t, langueCourante } from "./i18n";

/** "09:00" → "9:00", "14:30:00" → "14:30" (format des maquettes) */
export function heureCourte(hhmm: string): string {
  const [h, m] = hhmm.slice(0, 5).split(":");
  return `${Number(h)}:${m}`;
}

/**
 * Ouvert ou fermé maintenant, avec une phrase courte :
 * « jusqu'à 19h », « rouvre à 14h », « ouvre demain à 9h », « ouvre mardi à 9h ».
 */
export function etatOuverture(semaine: Semaine, maintenant = new Date()): { ouvert: boolean; texte: string } {
  const jour = parisDay(maintenant);
  const heure = parisTime(maintenant);
  const plagesDuJour = semaine[weekday(jour)] ?? [];
  const enCours = plagesDuJour.find((p) => p.starts.slice(0, 5) <= heure && heure < p.ends.slice(0, 5));
  if (enCours) return { ouvert: true, texte: t("jusqu'à {heure}", { heure: heureCourte(enCours.ends) }) };
  const plusTard = plagesDuJour.find((p) => p.starts.slice(0, 5) > heure);
  if (plusTard) {
    const dejaOuvert = plagesDuJour.some((p) => p.ends.slice(0, 5) <= heure);
    return { ouvert: false, texte: t(dejaOuvert ? "rouvre à {heure}" : "ouvre à {heure}", { heure: heureCourte(plusTard.starts) }) };
  }
  for (let n = 1; n <= 7; n++) {
    const j = addDays(jour, n);
    const p = (semaine[weekday(j)] ?? [])[0];
    if (p) {
      const nom = ["en", "de"].includes(langueCourante()) ? JOURS[weekday(j)] : JOURS[weekday(j)].toLowerCase();
      return { ouvert: false, texte: n === 1 ? t("ouvre demain à {heure}", { heure: heureCourte(p.starts) }) : t("ouvre {jour} à {heure}", { jour: nom, heure: heureCourte(p.starts) }) };
    }
  }
  return { ouvert: false, texte: t("fermé pour le moment") };
}

/** Lignes de type « member_hours » → semaine (index = jour). */
export function semaineDepuisLignes(lignes: { weekday: number; starts: string; ends: string }[]): Semaine {
  const s: Semaine = [[], [], [], [], [], [], []];
  for (const l of lignes) s[l.weekday].push({ starts: l.starts.slice(0, 5), ends: l.ends.slice(0, 5) });
  s.forEach((j) => j.sort((a, b) => a.starts.localeCompare(b.starts)));
  return s;
}

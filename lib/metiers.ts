import { t } from "@/lib/i18n";

// Métiers proposés à l'inscription, avec les prestations suggérées.
// Le moteur est le même pour tous ; seul le vocabulaire et les suggestions changent.

export type Prestation = { title: string; duration_min: number; price_cents: number | null };
export type Metier = {
  cle: string;
  label: string;
  membre: string;          // « barbier », « coiffeur »…
  membres: string;         // pluriel
  quiQuestion: string;     // titre de l'écran équipe
  prestations: Prestation[];
  masque?: boolean;        // plus proposé à l'inscription, gardé pour les salons déjà créés
};

export const METIERS: Metier[] = [
  { cle: "barbier", label: "Barbier", membre: "barbier", membres: "barbiers", quiQuestion: "Qui coupe chez vous ?",
    prestations: [
      { title: "Coupe homme", duration_min: 30, price_cents: 2000 },
      { title: "Coupe + barbe", duration_min: 45, price_cents: 3000 },
      { title: "Barbe", duration_min: 20, price_cents: 1200 },
    ] },
  { cle: "coiffure", label: "Coiffure", membre: "coiffeur", membres: "coiffeurs", quiQuestion: "Qui coiffe chez vous ?",
    prestations: [
      { title: "Coupe femme", duration_min: 45, price_cents: 3500 },
      { title: "Coupe homme", duration_min: 30, price_cents: 2200 },
      { title: "Couleur", duration_min: 90, price_cents: 5500 },
    ] },
  { cle: "beaute", label: "Beauté, ongles", membre: "esthéticienne", membres: "esthéticiennes", quiQuestion: "Qui reçoit les clientes ?",
    prestations: [
      { title: "Pose de vernis semi-permanent", duration_min: 45, price_cents: 3000 },
      { title: "Soin du visage", duration_min: 60, price_cents: 5000 },
      { title: "Épilation sourcils", duration_min: 15, price_cents: 1200 },
    ] },
  { cle: "controle-technique", label: "Contrôle technique", membre: "contrôleur", membres: "contrôleurs", quiQuestion: "Qui contrôle chez vous ?", masque: true,
    prestations: [
      { title: "Contrôle technique", duration_min: 45, price_cents: 7900 },
      { title: "Contre-visite", duration_min: 20, price_cents: 1500 },
    ] },
  { cle: "garage", label: "Garage", membre: "mécanicien", membres: "mécaniciens", quiQuestion: "Qui travaille à l'atelier ?", masque: true,
    prestations: [
      { title: "Vidange", duration_min: 60, price_cents: null },
      { title: "Pneus", duration_min: 45, price_cents: null },
      { title: "Diagnostic", duration_min: 30, price_cents: null },
    ] },
  { cle: "sante", label: "Santé, bien-être", membre: "praticien", membres: "praticiens", quiQuestion: "Qui reçoit vos patients ?",
    prestations: [
      { title: "Séance", duration_min: 45, price_cents: 5000 },
      { title: "Première consultation", duration_min: 60, price_cents: 6000 },
    ] },
  { cle: "coach", label: "Coach sportif", membre: "coach", membres: "coachs", quiQuestion: "Qui encadre les séances ?",
    prestations: [
      { title: "Séance individuelle", duration_min: 60, price_cents: 5000 },
      { title: "Séance découverte", duration_min: 30, price_cents: 0 },
    ] },
  { cle: "autre", label: "Autre", membre: "membre", membres: "membres", quiQuestion: "Qui reçoit les clients ?",
    prestations: [
      { title: "Rendez-vous", duration_min: 30, price_cents: null },
    ] },
];

/** Métier traduit dans la langue courante (libellés, vocabulaire, prestations suggérées). */
export function metier(cle: string | null | undefined): Metier {
  return traduireMetier(METIERS.find((m) => m.cle === cle) ?? METIERS[0]);
}
export function traduireMetier(m: Metier): Metier {
  return { ...m, label: t(m.label), membre: t(m.membre), membres: t(m.membres), quiQuestion: t(m.quiQuestion),
    prestations: m.prestations.map((p) => ({ ...p, title: t(p.title) })) };
}
// Métiers proposés à l'inscription (sans les métiers masqués : contrôle technique, garage).
export function metiers(): Metier[] { return METIERS.filter((m) => !m.masque).map(traduireMetier); }

export const DUREES = [15, 20, 30, 45, 60, 90, 120];

export function libelleDuree(min: number): string {
  if (min < 60) return t("{n} min", { n: min });
  const h = Math.floor(min / 60), r = min % 60;
  return r ? t("{h} h {m}", { h, m: r }) : t("{h} h", { h });
}

// Horaires proposés par défaut (comme sur la maquette) : 0 = dimanche.
export type Plage = { starts: string; ends: string };
export type Semaine = Plage[][]; // index = jour de la semaine
export const SEMAINE_TYPE: Semaine = [
  [],
  [],
  [{ starts: "09:00", ends: "12:00" }, { starts: "14:00", ends: "19:00" }],
  [{ starts: "09:00", ends: "12:00" }, { starts: "14:00", ends: "19:00" }],
  [{ starts: "09:00", ends: "12:00" }, { starts: "14:00", ends: "19:00" }],
  [{ starts: "09:00", ends: "12:00" }, { starts: "14:00", ends: "19:00" }],
  [{ starts: "09:00", ends: "18:00" }],
];
const JOURS_FR = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];
/** Noms des jours, traduits à la lecture (JOURS[1] = « Lundi » ou « Monday »…). */
export const JOURS: readonly string[] = new Proxy(JOURS_FR, {
  get: (cible, cle) => (typeof cle === "string" && /^\d+$/.test(cle) ? t(cible[Number(cle)]) : Reflect.get(cible, cle)),
});
export const ORDRE_JOURS = [1, 2, 3, 4, 5, 6, 0]; // affichage du lundi au dimanche

/** Vérifie une semaine : plages valides, dans l'ordre, sans chevauchement. Renvoie un message ou null. */
export function verifierSemaine(s: Semaine): string | null {
  let ouvert = false;
  for (const j of ORDRE_JOURS) {
    const plages = s[j] ?? [];
    let fin = "";
    for (const p of plages) {
      if (!/^\d{2}:\d{2}$/.test(p.starts) || !/^\d{2}:\d{2}$/.test(p.ends)) return t("{jour} : heure incomplète.", { jour: JOURS[j] });
      if (p.ends <= p.starts) return t("{jour} : la fin doit être après le début.", { jour: JOURS[j] });
      if (fin && p.starts < fin) return t("{jour} : deux plages se chevauchent.", { jour: JOURS[j] });
      fin = p.ends;
      ouvert = true;
    }
  }
  return ouvert ? null : t("Indiquez au moins un jour d'ouverture.");
}

/** Convertit les horaires d'une fiche Google (periods) en semaine. */
export function semaineDepuisGoogle(periods: { open?: { day: number; hour: number; minute: number }; close?: { day: number; hour: number; minute: number } }[]): Semaine | null {
  if (!periods?.length) return null;
  const s: Semaine = [[], [], [], [], [], [], []];
  const hh = (h: number, m: number) => `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
  for (const p of periods) {
    if (!p.open) continue;
    const debut = hh(p.open.hour, p.open.minute);
    // Fermeture le lendemain (ouvert après minuit) ou absente (24 h/24) : on coupe à minuit moins une.
    const fin = p.close && p.close.day === p.open.day ? hh(p.close.hour, p.close.minute) : "23:59";
    if (fin > debut) s[p.open.day].push({ starts: debut, ends: fin });
  }
  s.forEach((j) => j.sort((a, b) => a.starts.localeCompare(b.starts)));
  return s;
}

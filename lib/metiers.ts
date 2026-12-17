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
  { cle: "controle-technique", label: "Contrôle technique", membre: "contrôleur", membres: "contrôleurs", quiQuestion: "Qui contrôle chez vous ?",
    prestations: [
      { title: "Contrôle technique", duration_min: 45, price_cents: 7900 },
      { title: "Contre-visite", duration_min: 20, price_cents: 1500 },
    ] },
  { cle: "garage", label: "Garage", membre: "mécanicien", membres: "mécaniciens", quiQuestion: "Qui travaille à l'atelier ?",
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

export function metier(cle: string | null | undefined): Metier {
  return METIERS.find((m) => m.cle === cle) ?? METIERS[0];
}

export const DUREES = [15, 20, 30, 45, 60, 90, 120];

export function libelleDuree(min: number): string {
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60), r = min % 60;
  return r ? `${h} h ${r}` : `${h} h`;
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
export const JOURS = ["Dimanche", "Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi"];
export const ORDRE_JOURS = [1, 2, 3, 4, 5, 6, 0]; // affichage du lundi au dimanche

/** Vérifie une semaine : plages valides, dans l'ordre, sans chevauchement. Renvoie un message ou null. */
export function verifierSemaine(s: Semaine): string | null {
  let ouvert = false;
  for (const j of ORDRE_JOURS) {
    const plages = s[j] ?? [];
    let fin = "";
    for (const p of plages) {
      if (!/^\d{2}:\d{2}$/.test(p.starts) || !/^\d{2}:\d{2}$/.test(p.ends)) return `${JOURS[j]} : heure incomplète.`;
      if (p.ends <= p.starts) return `${JOURS[j]} : la fin doit être après le début.`;
      if (fin && p.starts < fin) return `${JOURS[j]} : deux plages se chevauchent.`;
      fin = p.ends;
      ouvert = true;
    }
  }
  return ouvert ? null : "Indiquez au moins un jour d'ouverture.";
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

import type { SalonData } from "@/app/[slug]/Reservation";
import { metier } from "./metiers";

/** Page préparée pour un salon avant son inscription (table « brouillons », adresse /demo/<code>). */
export type Brouillon = {
  code: string; nom: string; metier: string; ville: string; adresse: string; telephone: string; instagram: string;
  horaires: { weekday: number; starts: string; ends: string }[] | null;
  prestations: { title: string; duration_min: number; price_cents: number | null }[] | null;
};

export const CODE_BROUILLON = /^[a-z0-9-]{3,60}$/;

const HORAIRES_EXEMPLE = [2, 3, 4, 5, 6].map((weekday) => ({ weekday, starts: "09:00", ends: "19:00" }));

/** Ce qui est inventé faute d'information : on le dit au salon, on ne le fait jamais passer pour vrai. */
export function exemples(b: Brouillon): string {
  const liste = [b.prestations ? "" : "prestations", b.horaires ? "" : "horaires"].filter(Boolean);
  return liste.length ? `Les ${liste.join(" et les ")} sont des exemples.` : "";
}

export function salonDepuisBrouillon(b: Brouillon): SalonData {
  // Prestations d'exemple sans prix : on n'affiche pas un tarif que le salon n'a jamais donné.
  const services = (b.prestations ?? metier(b.metier).prestations.map((p) => ({ ...p, price_cents: null })))
    .map((p, i) => ({ ...p, id: `b${i}` }));
  return {
    id: `brouillon-${b.code}`, slug: b.code, name: b.nom, trade: b.metier, address: b.adresse, postal_code: "", city: b.ville,
    phone: b.telephone, photos: [], socials: b.instagram ? { instagram: `https://www.instagram.com/${b.instagram}/` } : {},
    google_review_url: null, booking_days: 30, cancel_notice_minutes: 120, reservable: true, services,
    members: [{ id: "m1", first_name: "votre barbier", slug: "barbier", services: services.map((s) => s.id) }],
    hours: b.horaires ?? HORAIRES_EXEMPLE,
  };
}

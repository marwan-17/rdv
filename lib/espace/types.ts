import type { CreneauBrut } from "@/lib/creneaux";
import { t } from "@/lib/i18n";

export type Salon = {
  id: string; slug: string; name: string; trade: string;
  address: string; postal_code: string; city: string; phone: string;
  photos: string[]; socials: Record<string, string>; google_review_url: string | null;
  min_notice_minutes: number; booking_days: number; cancel_notice_minutes: number;
  options: { alerts?: { email?: boolean; push?: boolean }; hours?: Ligne[]; [k: string]: unknown };
  status: "draft" | "published" | "paused";
};

export type Membre = {
  id: string; first_name: string; role: "owner" | "staff"; slug: string; email: string | null;
  invite_status: "none" | "sent" | "accepted"; bookable: boolean; active: boolean;
  custom_hours: boolean; user_id: string | null; position: number;
};

/** membres : qui réalise la prestation (vide = toute l'équipe). */
export type Prestation = { id: string; title: string; duration_min: number; price_cents: number | null; position: number; active: boolean; membres?: string[] };

export type Statut = "confirmed" | "done" | "no_show" | "cancelled";

export type Rdv = {
  id: string; member_id: string; service_id: string | null; customer_id: string;
  starts_at: string; ends_at: string; service_title: string; price_cents: number | null;
  status: Statut; source: "web" | "phone" | "counter"; notes: string; created_at: string;
  customers: { first_name: string; last_name: string; phone: string | null; email: string | null } | null;
};

export type Absence = { id: string; member_id: string | null; starts_at: string; ends_at: string; reason: string };

/** Une plage horaire telle qu'en base : 0 = dimanche. */
export type Ligne = { weekday: number; starts: string; ends: string };

export type Client = {
  id: string; first_name: string; last_name: string; phone: string | null; email: string | null; note: string;
  visites: number; absences: number; dernier: string | null; prochain: string | null; created_at: string;
  /** Absents tant que la migration 0009 n'est pas appliquée. */
  depense_cents?: number; barbier?: string | null;
};

export type Contexte = {
  salon: Salon;
  moi: Membre;
  gerant: boolean;
  membres: Membre[];        // actifs, dans l'ordre
  prestations: Prestation[]; // actives
  abonnement: { plan: "salon" | "equipe" | null; status: string; current_period_end: string | null; etat?: "ok" | "relance" | "ferme" | "hors_ligne" } | null;
};

/** Toutes les lectures et écritures de l'espace (Supabase en vrai, mémoire en démo). */
export type Api = {
  rdvEntre(debut: string, fin: string): Promise<Rdv[]>;
  creneaux(service: string, membre: string | null, debut: string, jours: number): Promise<CreneauBrut[]>;
  ajouterRdv(p: { service: string; membre: string | null; starts_at: string; prenom: string; nom: string; tel: string; source: "phone" | "counter" }): Promise<void>;
  deplacerRdv(id: string, starts_at: string, membre: string | null): Promise<void>;
  statutRdv(id: string, statut: Statut): Promise<void>;
  historique(client: string): Promise<{ venues: number; absences: number } | null>;
  absences(): Promise<Absence[]>;
  ajouterAbsence(a: Omit<Absence, "id">): Promise<void>;
  supprimerAbsence(id: string): Promise<void>;
  horairesSalon(): Promise<Ligne[]>;
  reglerHorairesSalon(l: Ligne[]): Promise<void>;
  horairesMembre(membre: string): Promise<Ligne[]>;
  reglerHorairesMembre(membre: string, l: Ligne[] | null): Promise<void>;
  majSalon(p: Partial<Salon>): Promise<void>;
  ajouterPrestation(p: Omit<Prestation, "id" | "active">): Promise<Prestation>;
  majPrestation(id: string, p: Partial<Prestation>): Promise<void>;
  retirerPrestation(id: string): Promise<void>;
  /** Remplace la liste des membres qui réalisent la prestation (au moins un). */
  membresPrestation(id: string, membres: string[]): Promise<void>;
  ajouterMembre(prenom: string, email: string): Promise<Membre>;
  majMembre(id: string, p: Partial<Pick<Membre, "first_name" | "email" | "bookable">>): Promise<void>;
  retirerMembre(id: string): Promise<void>;
  inviter(membre: string, email: string): Promise<{ envoye: boolean; lien: string }>;
  clients(): Promise<Client[]>;
  majNoteClient(id: string, note: string): Promise<void>;
  rdvClient(id: string): Promise<Rdv[]>;
  stats(debut: string, fin: string, membre: string | null): Promise<Stats>;
  envoyerPhoto(f: Blob): Promise<string>;
  notifier(evenement: "annulation_salon" | "deplacement_salon", id: string, ancien?: string): void;
};

export const ERREURS: Record<string, string> = {
  SLOT_TAKEN: "Ce créneau vient d'être pris. Choisissez-en un autre.",
  INVALID_NAME: "Indiquez le prénom du client.",
  INVALID_PHONE: "Ce numéro de téléphone ne semble pas complet.",
  INVALID_EMAIL: "Cette adresse e-mail ne semble pas complète.",
  INVALID_HOURS: "Une plage horaire finit avant de commencer.",
  HAS_UPCOMING: "Ce barbier a encore des rendez-vous à venir. Déplacez-les ou annulez-les d'abord.",
  LAST_OWNER: "Le gérant ne peut pas être retiré.",
  ALREADY_JOINED: "Cette personne a déjà rejoint l'équipe.",
  RATE_LIMITED: "Trop d'envois aujourd'hui. Réessayez demain.",
  NOT_CONFIRMED: "Ce rendez-vous n'est plus modifiable.",
  FORBIDDEN: "Vous n'avez pas accès à cette action.",
  TOO_MANY_MEMBERS: "Limite de 30 membres atteinte.",
};

export function messageErreur(e: unknown): string {
  const brut = e instanceof Error ? e.message : typeof e === "object" && e && "message" in e ? String((e as { message: unknown }).message) : String(e);
  const cle = Object.keys(ERREURS).find((k) => brut.includes(k));
  return cle ? t(ERREURS[cle]) : t("Ça n'a pas marché. Vérifiez votre connexion et réessayez.");
}

export type Stats = { vues: number; reservations: number; parJour?: { jour: string; vues: number; reservations: number }[] };

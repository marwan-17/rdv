import type { Metadata } from "next";
import { Reservation, type SalonData } from "@/app/[slug]/Reservation";

export const metadata: Metadata = { title: "Démo page salon", robots: { index: false } };

const SALON: SalonData = {
  id: "demo", slug: "maison-fade", name: "Maison Fade", trade: "barbier", address: "8 rue Mercière", postal_code: "69002", city: "Lyon 2e",
  phone: "04 78 12 34 56", photos: ["/demo/maison-fade-1.jpg", "/demo/maison-fade-2.jpg", "/demo/maison-fade-3.jpg", "/demo/maison-fade-4.jpg"], socials: { instagram: "https://instagram.com/" }, google_review_url: "https://www.google.com/maps",
  booking_days: 30, cancel_notice_minutes: 120, reservable: true,
  services: [
    { id: "s1", title: "Coupe homme", duration_min: 30, price_cents: 2000 },
    { id: "s2", title: "Coupe et barbe", duration_min: 45, price_cents: 3000 },
    { id: "s3", title: "Barbe", duration_min: 20, price_cents: 1500 },
    { id: "s4", title: "Dégradé", duration_min: 30, price_cents: 2200 },
    { id: "s5", title: "Coupe enfant", duration_min: 20, price_cents: 1500 },
  ],
  members: [
    { id: "m1", first_name: "Yanis", slug: "yanis", services: ["s1", "s2", "s3", "s4", "s5"] },
    { id: "m2", first_name: "Karim", slug: "karim", services: ["s1", "s2", "s3", "s4", "s5"] },
  ],
  hours: [2, 3, 4, 5].flatMap((d) => [{ weekday: d, starts: "09:00", ends: "12:00" }, { weekday: d, starts: "14:00", ends: "20:00" }]).concat([{ weekday: 6, starts: "09:00", ends: "18:00" }]),
};

// Démo du parcours client sans base : créneaux fictifs, rien n'est réservé.
export default function Demo() {
  return <Reservation salon={SALON} demo />;
}

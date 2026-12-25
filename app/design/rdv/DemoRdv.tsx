"use client";
import { useCallback } from "react";
import { GestionRdv, type RdvClient } from "@/app/rdv/[token]/GestionRdv";
import { parisDay } from "@/lib/time";
import type { CreneauBrut } from "@/lib/creneaux";

export function DemoRdv({ bientot }: { bientot: boolean }) {
  const debut = new Date(Date.now() + (bientot ? 90 : 3 * 24 * 60) * 60000);
  debut.setMinutes(debut.getMinutes() < 30 ? 40 : 10, 0, 0);
  const rdv: RdvClient = {
    id: "demo", status: "confirmed", starts_at: debut.toISOString(), ends_at: new Date(debut.getTime() + 45 * 60000).toISOString(),
    service_id: "s2", service: "Coupe et barbe", price_cents: 3000, duration_min: 45, member_id: "m1", member: "Yanis", customer: "Camille Durand",
    email: "camille@exemple.fr", modifiable_jusqua: new Date(debut.getTime() - 2 * 3600000).toISOString(), modifiable: !bientot,
    salon: { slug: "maison-fade", name: "Maison Fade", address: "8 rue Mercière", city: "Lyon 2e", phone: "04 78 12 34 56", trade: "barbier",
      google_review_url: "https://www.google.com/maps", socials: {}, booking_days: 30 },
  };
  const charger = useCallback(async (membre: string | null): Promise<CreneauBrut[]> => {
    const out: CreneauBrut[] = [];
    for (let j = 1; j < 10; j++) {
      const jour = parisDay(new Date(Date.now() + j * 86400000));
      const wd = new Date(`${jour}T12:00:00Z`).getUTCDay();
      if (wd === 0 || wd === 1) continue;
      for (let min = 9 * 60; min < 18 * 60; min += 45) {
        const hh = `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
        out.push({ starts_at: new Date(`${jour}T${hh}:00+01:00`).toISOString(), member_id: membre ?? "m1" });
      }
    }
    return out;
  }, []);
  return <GestionRdv token="demo" rdvInitial={rdv} membres={[{ id: "m1", first_name: "Yanis" }, { id: "m2", first_name: "Karim" }]} chargerCreneaux={charger} />;
}

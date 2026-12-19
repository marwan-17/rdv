"use client";
import { PageSalon, type PrestationPublique } from "@/components/salon/PageSalon";
import { DoublePilule } from "@/components/ui/DoublePilule";
import { t } from "@/lib/i18n";

/**
 * Panneau de gauche « Bienvenue » (maquette Parcours gérant · ordinateur, écran 1) :
 * trois colonnes de vraies pages salon en réduction qui défilent lentement
 * (haut, bas, haut), sur fond rose très léger, fondu en haut et en bas.
 */
const PHOTOS = [1, 2, 3, 4].map((n) => `/demo/maison-fade-${n}.jpg`);
const tourner = (k: number) => [...PHOTOS.slice(k), ...PHOTOS.slice(0, k)];
const SALONS: [string, string, string][] = [
  ["Maison Fade", "Barbier", "Lyon 2e"],
  ["Atelier Coupe", "Coiffeur", "Lyon 3e"],
  ["Studio Brio", "Coiffeur", "Lyon 6e"],
  ["Le Comptoir", "Barbier", "Lyon 7e"],
  ["Fade Club", "Barbier", "Villeurbanne"],
];
const COLONNES = [[0, 1, 0], [2, 3, 2], [4, 0, 4]];

function Mini({ i }: { i: number }) {
  const [nom, metier, ville] = SALONS[i];
  const prestations: PrestationPublique[] = [
    { id: "a", title: t("Coupe homme"), duration_min: 30, price_cents: 2000 },
    { id: "b", title: t("Coupe + barbe"), duration_min: 45, price_cents: 3000 },
  ];
  return (
    <div className="ex-mini">
      <div className="ecran-tel">
        <PageSalon apercu
          salon={{ nom, metier: t(metier), ville, adresse: "8 rue Mercière", telephone: "0612345678", photos: tourner(i % 4),
            ouverture: { ouvert: true, texte: t("jusqu'à {heure}", { heure: "20:00" }) }, reseaux: { instagram: "x", tiktok: "x", facebook: "x" } }}
          prestations={prestations} choisie="b"
          pied={<div className="cl-pied"><DoublePilule gauche={t("Prochain créneau")} droite={t("aujourd'hui {heure}", { heure: "17:15" })}><span className="btn bloc">{t("Choisir un créneau")}</span></DoublePilule></div>} />
      </div>
    </div>
  );
}

export function ExemplesDefilants() {
  return (
    <div className="ex-defile" aria-hidden="true">
      {COLONNES.map((col, c) => (
        <div key={c} className="col" data-sens={c === 1 ? "bas" : "haut"}>
          <div className="piste">
            {[...col, ...col].map((i, k) => <Mini key={k} i={i} />)}
          </div>
        </div>
      ))}
    </div>
  );
}

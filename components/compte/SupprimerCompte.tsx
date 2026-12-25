"use client";
import { useState } from "react";
import { Bouton } from "@/components/ui/Bouton";
import { Champ } from "@/components/ui/Champs";
import { t } from "@/lib/i18n";

/**
 * Suppression définitive du compte (exigée par Apple, règle 5.1.1(v)).
 * Gérant : salon, page, équipe, clients et rendez-vous supprimés, abonnement arrêté.
 * Membre de l'équipe : seul son accès est supprimé, le salon garde son agenda.
 */
export function SupprimerCompte({ gerant, nomSalon }: { gerant: boolean | "sans-salon"; nomSalon?: string }) {
  const [ouvert, setOuvert] = useState(false);
  const [saisie, setSaisie] = useState("");
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState("");
  const mot = t("SUPPRIMER");

  async function supprimer() {
    setOccupe(true);
    setErreur("");
    const r = await fetch("/api/compte/supprimer", { method: "POST" }).then((x) => x.json()).catch(() => null);
    if (!r?.ok) {
      setOccupe(false);
      return setErreur(t("La suppression n'a pas abouti. Réessayez, ou écrivez à contact@go-rdv.app."));
    }
    window.location.replace("/connexion?supprime=1");
  }

  if (!ouvert) {
    return <button type="button" className="es-resilier" onClick={() => setOuvert(true)}>{t("Supprimer mon compte")}</button>;
  }
  return (
    <div className="pile" style={{ gap: 12 }}>
      <p className="message erreur" style={{ margin: 0 }}>
        {gerant === "sans-salon"
          ? t("Votre compte et votre inscription en cours seront supprimés définitivement.")
          : gerant
          ? t("Votre compte et le salon {nom} seront supprimés définitivement : page de réservation, équipe, clients et rendez-vous. L'abonnement est arrêté tout de suite, sans remboursement de la période en cours.", { nom: nomSalon ?? "" })
          : t("Votre accès sera supprimé définitivement. Vos rendez-vous restent dans l'agenda du salon.")}
      </p>
      <Champ label={t("Tapez {mot} pour confirmer", { mot })} value={saisie} onChange={(e) => setSaisie(e.target.value)} autoCapitalize="characters" autoComplete="off" />
      <Bouton bloc disabled={occupe || saisie.trim().toUpperCase() !== mot.toUpperCase()} onClick={supprimer}>
        {occupe ? t("Suppression…") : t("Supprimer définitivement")}
      </Bouton>
      <button type="button" className="cl-lien simple" onClick={() => { setOuvert(false); setSaisie(""); }} disabled={occupe}>{t("Annuler")}</button>
      {erreur ? <p className="message erreur" role="alert" style={{ margin: 0 }}>{erreur}</p> : null}
    </div>
  );
}

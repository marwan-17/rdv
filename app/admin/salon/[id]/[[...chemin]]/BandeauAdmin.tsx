"use client";
import { useState } from "react";

export function BandeauAdmin({ id, nom }: { id: string; nom: string }) {
  const [etat, setEtat] = useState("");
  async function prevenir() {
    setEtat("Envoi…");
    const r = await fetch("/api/admin/prevenir", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ id }) })
      .then((x) => x.json()).catch(() => null);
    setEtat(r?.envoye ? `Gérant prévenu (${r.lignes} changement${r.lignes > 1 ? "s" : ""}).` : r?.lignes === 0 ? "Aucun changement à signaler." : "E-mail non envoyé (SMTP absent ?).");
  }
  return (
    <div className="bandeau-admin" role="status">
      <span><strong>Mode admin</strong> · {nom} · chaque modification est notée dans le journal.</span>
      <span className="rang" style={{ gap: 8 }}>
        {etat ? <span>{etat}</span> : null}
        <button className="mini" onClick={prevenir}>Terminer et prévenir le gérant</button>
        <a className="mini" href="/admin">Retour admin</a>
      </span>
    </div>
  );
}

"use client";
import { useEffect, useMemo, useState } from "react";
import { TitreDegressif } from "@/components/ui/TitreDegressif";
import { Fenetre } from "@/components/ui/Fenetre";
import type { Client, Rdv } from "@/lib/espace/types";
import { heure, jourCourtIso, LIBELLE_STATUT, telAffiche } from "@/lib/espace/format";
import { useEspace } from "./Contexte";

/** Fichier clients (ordinateur) : recherche, visites, absences, note privée. */
export function Clients() {
  const { api } = useEspace();
  const [liste, setListe] = useState<Client[] | null>(null);
  const [q, setQ] = useState("");
  const [ouvert, setOuvert] = useState<Client | null>(null);

  useEffect(() => { api.clients().then(setListe).catch(() => setListe([])); }, [api]);

  const filtres = useMemo(() => {
    const t = q.trim().toLowerCase().replace(/\s/g, "");
    if (!t) return liste ?? [];
    return (liste ?? []).filter((c) => `${c.first_name}${c.last_name}`.toLowerCase().replace(/\s/g, "").includes(t)
      || (c.phone ?? "").replace("+33", "0").includes(t));
  }, [liste, q]);

  return (
    <div className="pile" style={{ gap: 20 }}>
      <div className="rang" style={{ justifyContent: "space-between", alignItems: "flex-end" }}>
        <div className="pile serree">
          <span className="surtitre">{liste ? `${liste.length} client${liste.length > 1 ? "s" : ""}` : "\u00a0"}</span>
          <TitreDegressif texte="Clients" />
        </div>
        <label className="champ" style={{ width: "min(320px, 100%)" }}>
          <span className="sr">Rechercher</span>
          <input type="search" placeholder="Nom ou téléphone" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
      </div>

      <div className="carte" style={{ padding: 0, overflowX: "auto" }}>
        <table className="table-clients">
          <thead>
            <tr><th>Client</th><th>Téléphone</th><th>Visites</th><th>Absences</th><th>Dernière visite</th><th>Prochain RDV</th></tr>
          </thead>
          <tbody>
            {liste === null ? <tr><td colSpan={6} className="legende">Chargement…</td></tr> : null}
            {liste && filtres.length === 0 ? <tr><td colSpan={6} className="legende">{q ? "Aucun client trouvé." : "Vos clients apparaîtront ici après leur premier rendez-vous."}</td></tr> : null}
            {filtres.map((c) => (
              <tr key={c.id} onClick={() => setOuvert(c)} tabIndex={0} onKeyDown={(e) => { if (e.key === "Enter") setOuvert(c); }}>
                <td><span className="rang" style={{ gap: 10, flexWrap: "nowrap" }}><span className="avatar petit clair">{(c.first_name[0] ?? "?").toUpperCase()}</span><strong>{`${c.first_name} ${c.last_name}`.trim()}</strong></span></td>
                <td className="chiffre">{telAffiche(c.phone) || "—"}</td>
                <td className="chiffre">{c.visites}</td>
                <td className="chiffre">{c.absences ? <span className="badge contour">{c.absences}</span> : "0"}</td>
                <td>{c.dernier ? jourCourtIso(c.dernier) : "—"}</td>
                <td>{c.prochain ? `${jourCourtIso(c.prochain)} · ${heure(c.prochain)}` : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <FicheClient client={ouvert} onFermer={() => setOuvert(null)} onNote={(id, note) => setListe((l) => l?.map((c) => c.id === id ? { ...c, note } : c) ?? l)} />
    </div>
  );
}

function FicheClient({ client, onFermer, onNote }: { client: Client | null; onFermer: () => void; onNote: (id: string, note: string) => void }) {
  const { api } = useEspace();
  const [hist, setHist] = useState<Rdv[] | null>(null);
  const [note, setNote] = useState("");
  const [etat, setEtat] = useState("");
  useEffect(() => {
    setHist(null); setNote(client?.note ?? ""); setEtat("");
    if (client) api.rdvClient(client.id).then(setHist).catch(() => setHist([]));
  }, [client, api]);
  if (!client) return null;
  async function enregistrer() {
    if (!client || note === client.note) return;
    setEtat("Enregistrement…");
    try { await api.majNoteClient(client.id, note); onNote(client.id, note); setEtat("Enregistré"); }
    catch { setEtat("Pas enregistré, réessayez."); }
  }
  return (
    <Fenetre ouverte onFermer={onFermer} titre={`${client.first_name} ${client.last_name}`.trim()} tiroir>
      {client.phone ? (
        <div className="grille-2">
          <a className="btn secondaire" href={`tel:${client.phone}`}>Appeler</a>
          <a className="btn secondaire" href={`sms:${client.phone}`}>SMS</a>
        </div>
      ) : null}
      <dl className="recap" style={{ margin: 0 }}>
        {client.phone ? <div><dt>Téléphone</dt><dd>{telAffiche(client.phone)}</dd></div> : null}
        {client.email ? <div><dt>E-mail</dt><dd>{client.email}</dd></div> : null}
        <div><dt>Venues</dt><dd>{client.visites} fois, {client.absences} absence{client.absences > 1 ? "s" : ""}</dd></div>
      </dl>
      <label className="champ">
        Note privée (visible par l&apos;équipe)
        <textarea rows={3} value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} onBlur={enregistrer} placeholder="Ex. dégradé bas, allergie…" />
        <span className="aide">{etat || "Enregistrée quand vous quittez le champ."}</span>
      </label>
      <div className="pile serree">
        <span className="titre-s">Historique</span>
        {hist === null ? <span className="legende">Chargement…</span> : null}
        {hist?.map((r) => (
          <div key={r.id} className="rang" style={{ justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid var(--brume)" }}>
            <span>{jourCourtIso(r.starts_at)} · {heure(r.starts_at)}<br /><span className="legende">{r.service_title}</span></span>
            <span className="legende">{LIBELLE_STATUT[r.status]}</span>
          </div>
        ))}
      </div>
    </Fenetre>
  );
}

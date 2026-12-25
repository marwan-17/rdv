"use client";
import { locale, t } from "@/lib/i18n";
import { fmtPrice } from "@/lib/time";
import { useEffect, useMemo, useState } from "react";
import { TitreDegressif } from "@/components/ui/TitreDegressif";
import type { Client, Rdv } from "@/lib/espace/types";
import { jourCourtIso, telAffiche } from "@/lib/espace/format";
import { useEspace } from "./Contexte";
import { Retour } from "@/components/ui/Bouton";

type Filtre = "tous" | "fideles" | "nouveaux" | "relancer" | "absents";
const PAR_PAGE = 25;
const JOUR = 86400000;

/** Statut affiché dans le fichier : fidèle (5 visites et plus), nouveau (arrivé ce mois), à relancer (plus venu depuis 45 jours). */
function statut(c: Client, maintenant: number): "Fidèle" | "Nouveau" | "À relancer" | null {
  if (!c.prochain && c.dernier && maintenant - new Date(c.dernier).getTime() > 45 * JOUR) return "À relancer";
  if (c.visites >= 5) return "Fidèle";
  if (maintenant - new Date(c.created_at).getTime() < 31 * JOUR) return "Nouveau";
  return null;
}
const nom = (c: Client) => `${c.first_name} ${c.last_name}`.trim();
const initiales = (c: Client) => `${c.first_name[0] ?? ""}${c.last_name[0] ?? ""}`.toUpperCase() || "?";
const euros = (cents: number | undefined) => cents === undefined ? "—" : fmtPrice(Math.round(cents / 100) * 100);

/** Fichier clients (ordinateur) : filtres, recherche, export, fiche en tiroir. */
export function Clients() {
  const { api, ctx, appli, lien } = useEspace();
  const [liste, setListe] = useState<Client[] | null>(null);
  const [q, setQ] = useState("");
  const [filtre, setFiltre] = useState<Filtre>("tous");
  const [page, setPage] = useState(0);
  const [ouvert, setOuvert] = useState<Client | null>(null);
  const [maintenant] = useState(() => Date.now());

  useEffect(() => { api.clients().then(setListe).catch(() => setListe([])); }, [api]);

  const compte = useMemo(() => {
    const l = liste ?? [];
    return {
      tous: l.length,
      fideles: l.filter((c) => statut(c, maintenant) === "Fidèle").length,
      nouveaux: l.filter((c) => maintenant - new Date(c.created_at).getTime() < 31 * JOUR).length,
      relancer: l.filter((c) => statut(c, maintenant) === "À relancer").length,
      absents: l.filter((c) => c.absences > 0).length,
    };
  }, [liste, maintenant]);

  const filtres = useMemo(() => {
    const cherche = q.trim().toLowerCase().replace(/\s/g, "");
    return (liste ?? []).filter((c) => {
      if (filtre === "fideles" && statut(c, maintenant) !== "Fidèle") return false;
      if (filtre === "nouveaux" && maintenant - new Date(c.created_at).getTime() >= 31 * JOUR) return false;
      if (filtre === "relancer" && statut(c, maintenant) !== "À relancer") return false;
      if (filtre === "absents" && c.absences === 0) return false;
      if (!cherche) return true;
      return `${c.first_name}${c.last_name}`.toLowerCase().replace(/\s/g, "").includes(cherche) || (c.phone ?? "").replace("+33", "0").includes(cherche);
    });
  }, [liste, q, filtre, maintenant]);
  const pages = Math.max(1, Math.ceil(filtres.length / PAR_PAGE));
  const visibles = filtres.slice(page * PAR_PAGE, (page + 1) * PAR_PAGE);

  function exporter() {
    const lignes = [["Prénom", "Nom", "Téléphone", "E-mail", "Visites", "Absences", "Dernière visite", "Barbier", "Dépensé (€)", "Note"].map((x) => t(x)),
      ...filtres.map((c) => [c.first_name, c.last_name, telAffiche(c.phone), c.email ?? "", String(c.visites), String(c.absences),
        c.dernier ? c.dernier.slice(0, 10) : "", c.barbier ?? "", c.depense_cents === undefined ? "" : (c.depense_cents / 100).toFixed(2).replace(".", ","), c.note])];
    const csv = "\ufeff" + lignes.map((l) => l.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(";")).join("\r\n");
    const nomFichier = `clients-${ctx.salon.slug}.csv`;
    // Dans l'appli iPhone, un téléchargement ne s'ouvre pas : on passe par le menu de partage (Fichiers, Mail, AirDrop…).
    const fichier = typeof File !== "undefined" ? new File([csv], nomFichier, { type: "text/csv" }) : null;
    if (appli && fichier && navigator.canShare?.({ files: [fichier] })) {
      navigator.share({ files: [fichier], title: nomFichier }).catch(() => {});
      return;
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = nomFichier;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const FILTRES: [Filtre, string, number][] = [["tous", t("Tous"), compte.tous], ["fideles", t("Fidèles"), compte.fideles], ["nouveaux", t("Nouveaux ce mois"), compte.nouveaux], ["relancer", t("À relancer"), compte.relancer], ["absents", t("Absents"), compte.absents]];
  return (
    <div className="es-clients">
      <div className="mobile-seul"><Retour href={lien("reglages")} label={t("Réglages")} /></div>
      <div className="es-entete">
        <div className="textes">
          <span className="date">{ctx.salon.name} · {t("fichier clients")}</span>
          <TitreDegressif texte={t("Clients.")} className="es-titre" />
        </div>
        <div className="es-actions">
          <label className="es-recherche">
            <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M16 16l4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
            <span className="sr">{t("Rechercher")}</span>
            <input type="search" placeholder={t("Nom ou téléphone")} value={q} onChange={(e) => { setQ(e.target.value); setPage(0); }} />
          </label>
          <button type="button" className="es-pil grand" onClick={exporter} disabled={!filtres.length}>{t("Exporter")}</button>
        </div>
      </div>

      <div className="es-puces" role="tablist" aria-label={t("Filtrer")}>
        {FILTRES.map(([cle, label, n]) => (
          <button key={cle} type="button" role="tab" aria-pressed={filtre === cle} onClick={() => { setFiltre(cle); setPage(0); }}>{label} <small>{n}</small></button>
        ))}
      </div>

      <div className="es-table">
        <table className="table-clients">
          <thead>
            <tr><th>{t("Client")}</th><th>{t("Téléphone")}</th><th>{t("Visites")}</th><th>{t("Dernière visite")}</th><th>{t("Barbier")}</th><th>{t("Dépensé")}</th><th>{t("Statut")}</th><th aria-hidden="true" /></tr>
          </thead>
          <tbody>
            {liste === null ? <tr><td colSpan={8} className="legende">{t("Chargement…")}</td></tr> : null}
            {liste && filtres.length === 0 ? <tr><td colSpan={8} className="legende">{q || filtre !== "tous" ? t("Aucun client trouvé.") : t("Vos clients apparaîtront ici après leur premier rendez-vous.")}</td></tr> : null}
            {visibles.map((c) => {
              const st = statut(c, maintenant);
              return (
                <tr key={c.id} onClick={() => setOuvert(c)} tabIndex={0} onKeyDown={(e) => { if (e.key === "Enter") setOuvert(c); }} aria-selected={ouvert?.id === c.id}>
                  <td><span className="es-client-nom"><span className="avatar-mini grand">{initiales(c)}</span><strong>{nom(c)}</strong></span></td>
                  <td className="chiffre">{telAffiche(c.phone) || "—"}</td>
                  <td className="chiffre">{c.visites}</td>
                  <td className="gris">{c.dernier ? jourCourtIso(c.dernier).replace(/^\S+\s/, "") : "—"}</td>
                  <td className="gris">{c.barbier ?? "—"}</td>
                  <td className="chiffre">{euros(c.depense_cents)}</td>
                  <td>{st ? <span className={`es-statut ${st === "Fidèle" ? "noir" : st === "Nouveau" ? "contour" : "gris"}`}>{t(st)}</span> : null}</td>
                  <td className="fleche" aria-hidden="true">›</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {liste && filtres.length ? (
        <div className="es-pagination">
          <span>{t("{a} à {b} sur {n} clients", { a: page * PAR_PAGE + 1, b: Math.min(filtres.length, (page + 1) * PAR_PAGE), n: filtres.length })}</span>
          <span>
            <button type="button" disabled={page === 0} onClick={() => setPage(page - 1)} aria-label={t("Page précédente")}>‹</button>
            {t("Page {n} sur {total}", { n: page + 1, total: pages })}
            <button type="button" disabled={page >= pages - 1} onClick={() => setPage(page + 1)} aria-label={t("Page suivante")}>›</button>
          </span>
        </div>
      ) : null}

      {ouvert ? <FicheClient client={ouvert} maintenant={maintenant} onFermer={() => setOuvert(null)} onNote={(id, note) => setListe((l) => l?.map((c) => c.id === id ? { ...c, note } : c) ?? l)} /> : null}
    </div>
  );
}

const STATUT_RDV: Record<string, string> = { confirmed: "À venir", done: "Venu", no_show: "Absent", cancelled: "Annulé" };

function FicheClient({ client, maintenant, onFermer, onNote }: { client: Client; maintenant: number; onFermer: () => void; onNote: (id: string, note: string) => void }) {
  const { api, ctx, lien } = useEspace();
  const [hist, setHist] = useState<Rdv[] | null>(null);
  const [tout, setTout] = useState(false);
  const [note, setNote] = useState(client.note);
  const [etat, setEtat] = useState("");
  useEffect(() => {
    setHist(null); setNote(client.note); setEtat(""); setTout(false);
    api.rdvClient(client.id).then(setHist).catch(() => setHist([]));
  }, [client, api]);
  useEffect(() => {
    const f = (e: KeyboardEvent) => { if (e.key === "Escape") onFermer(); };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [onFermer]);
  async function enregistrer() {
    if (note === client.note) return;
    setEtat(t("Enregistrement…"));
    try { await api.majNoteClient(client.id, note); onNote(client.id, note); setEtat(t("Enregistré")); }
    catch { setEtat(t("Pas enregistré, réessayez.")); }
  }
  const st = statut(client, maintenant);
  const depuis = new Intl.DateTimeFormat(locale(), { month: "long", year: "numeric" }).format(new Date(client.created_at));
  const membre = (id: string) => ctx.membres.find((m) => m.id === id)?.first_name ?? "";
  const histo = (hist ?? []).filter((r) => r.status !== "cancelled");
  return (
    <div className="es-voile-tiroir" onMouseDown={(e) => { if (e.target === e.currentTarget) onFermer(); }}>
      <aside className="es-tiroir" role="dialog" aria-modal="true" aria-label={t("Fiche de {nom}", { nom: nom(client) })}>
        <div className="es-tiroir-tete"><span>{t("Fiche client")}</span><button type="button" className="es-fermer" onClick={onFermer} aria-label={t("Fermer")}>×</button></div>
        <div className="es-client-titre">
          <span className="avatar-mini enorme">{initiales(client)}</span>
          <span><TitreDegressif texte={nom(client)} as="h2" className="es-titre" /><small>{t("Client depuis {date}", { date: depuis })}{st ? ` · ${t(st)}` : ""}</small></span>
        </div>
        <div className="es-trois-boutons">
          {client.phone ? <a className="es-pil grand" href={`tel:${client.phone}`}>{t("Appeler")}</a> : null}
          {client.phone ? <a className="es-pil grand" href={`sms:${client.phone}`}>{t("SMS")}</a> : null}
          <a className="es-pil grand noir" href={`${lien("agenda")}#planifier`}>{t("Nouveau RDV")}</a>
        </div>
        <div className="es-chiffres trois">
          <div><strong>{client.visites}</strong><span>{client.visites > 1 ? t("visites") : t("visite")}</span></div>
          <div><strong>{euros(client.depense_cents)}</strong><span>{t("dépensés")}</span></div>
          <div><strong>{client.absences}</strong><span>{client.absences > 1 ? t("absences") : t("absence")}</span></div>
        </div>
        <dl className="es-infos">
          {client.phone ? <div><dt>{t("Téléphone")}</dt><dd>{telAffiche(client.phone)}</dd></div> : null}
          {client.email ? <div><dt>{t("E-mail")}</dt><dd>{client.email}</dd></div> : null}
          {client.barbier ? <div><dt>{t("Habitude")}</dt><dd>{habitude(histo)}{client.barbier ? ` · ${t("avec {nom}", { nom: client.barbier })}` : ""}</dd></div> : null}
        </dl>
        <div className="es-section"><strong>{t("Historique")}</strong>{histo.length > 4 ? <button type="button" onClick={() => setTout(!tout)}>{tout ? t("Réduire") : t("Tout voir")}</button> : null}</div>
        {hist === null ? <p className="es-note">{t("Chargement…")}</p> : histo.length === 0 ? <p className="es-note">{t("Aucun rendez-vous.")}</p> : (
          <div className="es-histo">
            {(tout ? histo : histo.slice(0, 4)).map((r) => (
              <div key={r.id}>
                <span className="d">{jourCourtIso(r.starts_at).replace(/^\S+\s/, "")}</span>
                <span className="s">{r.service_title}{ctx.membres.length > 1 ? ` · ${membre(r.member_id)}` : ""}</span>
                <span className="p">{r.price_cents != null ? fmtPrice(r.price_cents) : ""}</span>
                <span className={`es-statut ${r.status === "confirmed" ? "contour" : "gris"}`}>{STATUT_RDV[r.status] ? t(STATUT_RDV[r.status]) : r.status}</span>
              </div>
            ))}
          </div>
        )}
        <label className="es-note-privee">
          <span>{t("Note privée (visible par l'équipe)")}</span>
          <textarea rows={2} value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} onBlur={enregistrer} placeholder={t("Ex. dégradé bas, allergie…")} />
          {etat ? <small>{etat}</small> : null}
        </label>
      </aside>
    </div>
  );
}

function habitude(l: Rdv[]): string {
  const n = new Map<string, number>();
  for (const r of l) n.set(r.service_title, (n.get(r.service_title) ?? 0) + 1);
  return [...n.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "—";
}

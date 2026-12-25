"use client";
import { useEffect, useState } from "react";
import { t } from "@/lib/i18n";
import { Bouton } from "@/components/ui/Bouton";

/*
 * Notifications push dans l'appli iPhone (Capacitor) : le module natif « PushNotifications »
 * est exposé à la page par le pont Capacitor. Sur le site web, rien ne se passe.
 */

type Etat = "granted" | "denied" | "prompt" | "prompt-with-rationale";
type Ecouteur = { remove: () => Promise<void> };
type Plugin = {
  checkPermissions: () => Promise<{ receive: Etat }>;
  requestPermissions: () => Promise<{ receive: Etat }>;
  register: () => Promise<void>;
  addListener: (evt: string, f: (x: unknown) => void) => Promise<Ecouteur>;
};
type Prefs = { nouveau: boolean; annulation: boolean; infos: boolean };

const plugin = (): Plugin | null =>
  (typeof window !== "undefined" && (window as unknown as { Capacitor?: { Plugins?: { PushNotifications?: Plugin } } }).Capacitor?.Plugins?.PushNotifications) || null;

const CLE = "gordv_push_jeton";
const plateforme = () => (/android/i.test(navigator.userAgent) ? "android" : "ios");

async function enregistrer(token: string) {
  localStorage.setItem(CLE, token);
  await fetch("/api/push/jeton", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token, plateforme: plateforme() }) }).catch(() => undefined);
}

/** À l'ouverture de l'espace dans l'appli : demande l'autorisation une fois, puis enregistre le téléphone. */
export function usePushAppli(appli: boolean) {
  useEffect(() => {
    const p = plugin();
    if (!appli || !p) return;
    const ecouteurs: Promise<Ecouteur>[] = [
      p.addListener("registration", (x) => { const v = (x as { value?: string }).value; if (v) void enregistrer(v); }),
      p.addListener("registrationError", (x) => console.warn("push : enregistrement refusé", x)),
      // Toucher une notification ouvre l'agenda.
      p.addListener("pushNotificationActionPerformed", (x) => {
        const lien = (x as { notification?: { data?: { lien?: string } } }).notification?.data?.lien;
        if (lien && lien.startsWith("/")) window.location.assign(lien);
      }),
    ];
    (async () => {
      let { receive } = await p.checkPermissions();
      if (receive === "prompt" || receive === "prompt-with-rationale") receive = (await p.requestPermissions()).receive;
      if (receive === "granted") await p.register();
    })().catch((e) => console.warn("push", e));
    return () => { for (const e of ecouteurs) void e.then((l) => l.remove()); };
  }, [appli]);
}

/** Réglages > « Sur ce téléphone » : interrupteurs des notifications de ce téléphone (appli seulement). */
export function NotifsTelephone() {
  const [etat, setEtat] = useState<Etat | "absent" | null>(null);
  const [prefs, setPrefs] = useState<Prefs | null>(null);
  const [souci, setSouci] = useState("");

  const charger = async () => {
    const p = plugin();
    if (!p) { setEtat("absent"); return; }
    const { receive } = await p.checkPermissions();
    setEtat(receive);
    if (receive !== "granted") return;
    const token = localStorage.getItem(CLE);
    const r = await fetch(`/api/push/jeton${token ? `?token=${encodeURIComponent(token)}` : ""}`).then((x) => x.json()).catch(() => null);
    setPrefs(r?.prefs ?? { nouveau: true, annulation: true, infos: true });
  };
  useEffect(() => {
    charger().catch((e) => { setEtat("absent"); setSouci(String((e as Error)?.message ?? e)); });
  }, []);

  const activer = async () => {
    const p = plugin();
    if (!p) return;
    const { receive } = await p.requestPermissions();
    if (receive === "granted") await p.register();
    await charger();
  };
  const changer = async (k: keyof Prefs, v: boolean) => {
    const suivant = { ...(prefs ?? { nouveau: true, annulation: true, infos: true }), [k]: v };
    setPrefs(suivant);
    await fetch("/api/push/jeton", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token: localStorage.getItem(CLE), prefs: suivant }) }).catch(() => undefined);
  };

  if (etat === null) return null;
  if (etat === "absent") {
    // Diagnostic : ce que le pont de l'appli expose (à retirer quand les notifications marchent partout).
    const cap = (window as unknown as { Capacitor?: { Plugins?: Record<string, unknown>; PluginHeaders?: { name: string }[] } }).Capacitor;
    const infos = cap ? `pont ok · modules : ${Object.keys(cap.Plugins ?? {}).join(", ") || "aucun"} · en-têtes : ${(cap.PluginHeaders ?? []).map((h) => h.name).join(", ") || "aucun"}` : "pont absent";
    return <p className="es-note">{t("Notifications indisponibles sur ce téléphone.")} <small style={{ opacity: .6 }}>({infos}{souci ? ` · ${souci}` : ""})</small></p>;
  }
  const ligne = (k: keyof Prefs, titre: string, detail: string) => (
    <label className="gp-ligne">
      <span className="texte"><strong>{t(titre)}</strong><span>{t(detail)}</span></span>
      <span className="bascule"><input type="checkbox" role="switch" checked={prefs?.[k] !== false} onChange={(e) => void changer(k, e.target.checked)} /><span className="piste" aria-hidden="true" /></span>
    </label>
  );
  return (
    <div className="pile serree">
      <span className="es-note" style={{ textTransform: "uppercase", letterSpacing: ".1em", fontSize: 11 }}>{t("Sur ce téléphone")}</span>
      {etat === "granted" ? (
        <>
          {ligne("nouveau", "Nouveaux rendez-vous", "Une notification à chaque réservation en ligne")}
          {ligne("annulation", "Annulations et déplacements", "Quand un client annule ou change d'heure")}
          {ligne("infos", "Conseils et nouveautés", "Les messages de l'équipe Go RDV")}
        </>
      ) : etat === "denied" ? (
        <p className="es-note">{t("Les notifications sont coupées. Pour les activer : Réglages de l'iPhone > Go RDV > Notifications.")}</p>
      ) : (
        <Bouton variante="secondaire" onClick={() => void activer()}>{t("Activer les notifications")}</Bouton>
      )}
    </div>
  );
}

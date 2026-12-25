"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";
import { Bouton, Retour } from "@/components/ui/Bouton";
import { Champ, SaisieCode } from "@/components/ui/Champs";
import { LogoGoogle } from "@/components/ui/Icone";
import { TitreDegressif } from "@/components/ui/TitreDegressif";
import { t } from "@/lib/i18n";
import { EMAIL_DEMO } from "@/lib/appli";
import { SelecteurLangue } from "@/components/i18n/Langue";

const DELAI_RENVOI = 60; // secondes avant de pouvoir redemander un code

function messageErreur(e: { status?: number; message?: string } | null, etape: "email" | "code"): string {
  if (!e) return "";
  if (e.status === 429) return t("Trop de demandes pour le moment. Réessayez dans quelques minutes.");
  if (etape === "code") return t("Code incorrect ou expiré. Vérifiez le dernier e-mail reçu, ou demandez un nouveau code.");
  return t("Impossible d'envoyer le code. Vérifiez l'adresse e-mail et réessayez.");
}

/**
 * Connexion et inscription sur le même écran, sans mot de passe :
 * Google, ou code à 6 chiffres reçu par e-mail (vérifié tout seul au 6e chiffre).
 */
export function Connexion({ erreurLien, suite = "/espace", emailInitial = "", invitation = false, appli: depuisAppli = false, admin = false }: {
  erreurLien: boolean; suite?: string; emailInitial?: string; invitation?: boolean;
  /** Connexion à l'espace admin (/admin/connexion) : code e-mail seulement, aucun compte créé. */
  admin?: boolean;
  /** Ouvert depuis l'appli mobile : code e-mail seulement, aucun compte créé ici (inscription sur le site). */
  appli?: boolean;
}) {
  const appli = depuisAppli || admin;
  const router = useRouter();
  const [etape, setEtape] = useState<"email" | "code">("email");
  const [email, setEmail] = useState(emailInitial);
  const [code, setCode] = useState("");
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState(erreurLien ? t("Ce lien de connexion a expiré ou a déjà servi. Demandez un nouveau code.") : "");
  const [attente, setAttente] = useState(0);

  useEffect(() => {
    if (attente <= 0) return;
    const t = setTimeout(() => setAttente((a) => a - 1), 1000);
    return () => clearTimeout(t);
  }, [attente]);

  // Dans l'appli : le bouton « Copier le code » de l'e-mail rouvre l'appli avec le code, qu'on remplit et vérifie ici.
  useEffect(() => {
    if (etape !== "code") return;
    const recu = (e: Event) => {
      const valeur = (e as CustomEvent<string>).detail;
      if (occupe || !/^\d{6}$/.test(valeur)) return;
      setCode(valeur);
      verifier(valeur);
    };
    window.addEventListener("gordv:code", recu);
    return () => window.removeEventListener("gordv:code", recu);
  });

  async function google() {
    setOccupe(true);
    setErreur("");
    const { error } = await supabaseBrowser().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback?suite=${encodeURIComponent(suite)}`, queryParams: { prompt: "select_account" } },
    });
    if (error) {
      setOccupe(false);
      setErreur(t("La connexion avec Google n'est pas disponible pour le moment. Utilisez votre e-mail."));
    }
  }

  async function envoyerCode(e?: React.FormEvent) {
    e?.preventDefault();
    const adresse = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adresse)) return setErreur(t("Cette adresse e-mail ne semble pas complète."));
    setOccupe(true);
    setErreur("");
    if (adresse === EMAIL_DEMO) { // compte de démo Apple : pas d'e-mail, code fixe
      setOccupe(false); setEmail(adresse); setCode(""); setEtape("code"); setAttente(DELAI_RENVOI);
      return;
    }
    const { error } = await supabaseBrowser().auth.signInWithOtp({
      email: adresse,
      options: { shouldCreateUser: !appli, data: { langue: document.documentElement.lang || "fr" }, emailRedirectTo: `${window.location.origin}/auth/callback?suite=${encodeURIComponent(suite)}` },
    });
    setOccupe(false);
    if (error && appli && /signup|not allowed|not found/i.test(error.message ?? "")) {
      return setErreur(t("Aucun compte avec cette adresse. Créez votre compte sur go-rdv.app depuis votre navigateur, puis revenez ici."));
    }
    if (error) return setErreur(messageErreur(error, "email"));
    setEmail(adresse);
    setCode("");
    setEtape("code");
    setAttente(DELAI_RENVOI);
  }

  async function verifier(valeur: string) {
    setOccupe(true);
    setErreur("");
    if (email === EMAIL_DEMO) {
      const r = await fetch("/api/auth/demo", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, code: valeur }) }).then((x) => x.json()).catch(() => ({}));
      if (r.demo) { router.replace(suite); router.refresh(); return; }
      setOccupe(false); setCode("");
      return setErreur(t("Code incorrect."));
    }
    const { error } = await supabaseBrowser().auth.verifyOtp({ email, token: valeur, type: "email" });
    if (error) {
      setOccupe(false);
      setCode("");
      return setErreur(messageErreur(error, "code"));
    }
    router.replace(suite);
    router.refresh();
  }

  return (
    <div className="pile" style={{ gap: 20 }}>
      {etape === "email" ? (
        <>
          {appli ? (
            <>
              <div className="rang" style={{ justifyContent: "flex-end" }}><SelecteurLangue /></div>
              <TitreDegressif texte={admin ? "Espace admin." : t("Connectez-vous.")} />
              <p className="secondaire" style={{ margin: 0 }}>{admin ? "Entrez votre e-mail d'administrateur. Vous recevrez un code à 6 chiffres." : t("Entrez l'e-mail de votre compte Go RDV. Vous recevrez un code à 6 chiffres.")}</p>
            </>
          ) : !invitation ? (
            <>
              <div className="rang" style={{ justifyContent: "space-between" }}><Retour href="/" /><SelecteurLangue /></div>
              <TitreDegressif texte={t("Créons votre compte.")} />
              <p className="secondaire" style={{ margin: 0 }}>{t("Même écran pour vous reconnecter plus tard. Pas de mot de passe à retenir.")}</p>
            </>
          ) : null}
          {!appli ? (
            <>
              <Bouton bloc onClick={google} disabled={occupe}>
                <LogoGoogle /> {t("Continuer avec Google")}
              </Bouton>
              <div className="ou">{t("ou")}</div>
            </>
          ) : null}
          <form className="pile" onSubmit={envoyerCode} noValidate>
            <Champ label={t("Votre e-mail")} type="email" inputMode="email" autoComplete="email" placeholder={t("vous@exemple.fr")}
              value={email} onChange={(e) => setEmail(e.target.value)} required />
            <Bouton variante={appli ? "principal" : "secondaire"} bloc type="submit" disabled={occupe || !email.trim()}>
              {occupe ? t("Envoi…") : t("Recevoir un code par e-mail")}
            </Bouton>
          </form>
          {appli && !admin ? <p className="legende" style={{ margin: 0 }}>{t("Pas encore de compte ? Créez-le sur go-rdv.app depuis votre navigateur.")}</p> : null}
          {!invitation && !appli ? <p className="legende" style={{ margin: 0 }}>{t("Recommandé : avec Google, on retrouve votre fiche et vos horaires tout seuls.")}</p> : null}
        </>
      ) : (
        <>
          <Retour onClick={() => { setEtape("email"); setErreur(""); }} label={t("Changer d'adresse")} />
          <TitreDegressif texte={t("Entrez le code reçu.")} />
          <p className="secondaire" style={{ margin: 0 }}>
            {t("Envoyé à")} <strong style={{ color: "var(--noir)", fontWeight: 500 }}>{email}</strong>. {t("Il est valable 1 heure. Regardez aussi dans les courriers indésirables.")}
          </p>
          <SaisieCode valeur={code} onChange={setCode} surComplet={verifier} desactive={occupe} />
          <div className="rang legende" style={{ justifyContent: "space-between" }}>
            <span>{occupe ? t("Vérification…") : t("Vérification automatique au 6e chiffre.")}</span>
            {attente > 0 ? (
              <span>{t("Renvoyer dans {n} s", { n: attente })}</span>
            ) : (
              <button type="button" className="btn lien" style={{ fontSize: 13 }} onClick={() => envoyerCode()} disabled={occupe}>{t("Renvoyer")}</button>
            )}
          </div>
          {!appli ? <p className="legende" style={{ margin: 0 }}>{t("Vous pouvez aussi toucher le bouton de l'e-mail depuis ce téléphone.")}</p> : null}
        </>
      )}
      {erreur ? <p className="message erreur" role="alert" style={{ margin: 0 }}>{erreur}</p> : null}
    </div>
  );
}

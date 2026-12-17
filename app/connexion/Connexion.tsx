"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";
import { Bouton, Retour } from "@/components/ui/Bouton";
import { Champ, SaisieCode } from "@/components/ui/Champs";
import { LogoGoogle } from "@/components/ui/Icone";
import { TitreDegressif } from "@/components/ui/TitreDegressif";

const DELAI_RENVOI = 60; // secondes avant de pouvoir redemander un code

function messageErreur(e: { status?: number; message?: string } | null, etape: "email" | "code"): string {
  if (!e) return "";
  if (e.status === 429) return "Trop de demandes pour le moment. Réessayez dans quelques minutes.";
  if (etape === "code") return "Code incorrect ou expiré. Vérifiez le dernier e-mail reçu, ou demandez un nouveau code.";
  return "Impossible d'envoyer le code. Vérifiez l'adresse e-mail et réessayez.";
}

/**
 * Connexion et inscription sur le même écran, sans mot de passe :
 * Google, ou code à 6 chiffres reçu par e-mail (vérifié tout seul au 6e chiffre).
 */
export function Connexion({ erreurLien, suite = "/espace", emailInitial = "", invitation = false }: {
  erreurLien: boolean; suite?: string; emailInitial?: string; invitation?: boolean;
}) {
  const router = useRouter();
  const [etape, setEtape] = useState<"email" | "code">("email");
  const [email, setEmail] = useState(emailInitial);
  const [code, setCode] = useState("");
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState(erreurLien ? "Ce lien de connexion a expiré ou a déjà servi. Demandez un nouveau code." : "");
  const [attente, setAttente] = useState(0);

  useEffect(() => {
    if (attente <= 0) return;
    const t = setTimeout(() => setAttente((a) => a - 1), 1000);
    return () => clearTimeout(t);
  }, [attente]);

  async function google() {
    setOccupe(true);
    setErreur("");
    const { error } = await supabaseBrowser().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback?suite=${encodeURIComponent(suite)}`, queryParams: { prompt: "select_account" } },
    });
    if (error) {
      setOccupe(false);
      setErreur("La connexion avec Google n'est pas disponible pour le moment. Utilisez votre e-mail.");
    }
  }

  async function envoyerCode(e?: React.FormEvent) {
    e?.preventDefault();
    const adresse = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adresse)) return setErreur("Cette adresse e-mail ne semble pas complète.");
    setOccupe(true);
    setErreur("");
    const { error } = await supabaseBrowser().auth.signInWithOtp({
      email: adresse,
      options: { shouldCreateUser: true, emailRedirectTo: `${window.location.origin}/auth/callback?suite=${encodeURIComponent(suite)}` },
    });
    setOccupe(false);
    if (error) return setErreur(messageErreur(error, "email"));
    setEmail(adresse);
    setCode("");
    setEtape("code");
    setAttente(DELAI_RENVOI);
  }

  async function verifier(valeur: string) {
    setOccupe(true);
    setErreur("");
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
          {!invitation ? (
            <>
              <Retour href="/" />
              <TitreDegressif texte="Créons votre compte." />
              <p className="secondaire" style={{ margin: 0 }}>Même écran pour vous reconnecter plus tard. Pas de mot de passe à retenir.</p>
            </>
          ) : null}
          <Bouton bloc onClick={google} disabled={occupe}>
            <LogoGoogle /> Continuer avec Google
          </Bouton>
          <div className="ou">ou</div>
          <form className="pile" onSubmit={envoyerCode} noValidate>
            <Champ label="Votre e-mail" type="email" inputMode="email" autoComplete="email" placeholder="vous@exemple.fr"
              value={email} onChange={(e) => setEmail(e.target.value)} required />
            <Bouton variante="secondaire" bloc type="submit" disabled={occupe || !email.trim()}>
              {occupe ? "Envoi…" : "Recevoir un code par e-mail"}
            </Bouton>
          </form>
          {!invitation ? <p className="legende" style={{ margin: 0 }}>Recommandé : avec Google, on retrouve votre fiche et vos horaires tout seuls.</p> : null}
        </>
      ) : (
        <>
          <Retour onClick={() => { setEtape("email"); setErreur(""); }} label="Changer d'adresse" />
          <TitreDegressif texte="Entrez le code reçu." />
          <p className="secondaire" style={{ margin: 0 }}>
            Envoyé à <strong style={{ color: "var(--noir)", fontWeight: 500 }}>{email}</strong>. Il est valable 1 heure.
            Regardez aussi dans les courriers indésirables.
          </p>
          <SaisieCode valeur={code} onChange={setCode} surComplet={verifier} desactive={occupe} />
          <div className="rang legende" style={{ justifyContent: "space-between" }}>
            <span>{occupe ? "Vérification…" : "Vérification automatique au 6e chiffre."}</span>
            {attente > 0 ? (
              <span>Renvoyer dans {attente} s</span>
            ) : (
              <button type="button" className="btn lien" style={{ fontSize: 13 }} onClick={() => envoyerCode()} disabled={occupe}>Renvoyer</button>
            )}
          </div>
          <p className="legende" style={{ margin: 0 }}>Vous pouvez aussi toucher le bouton de l&apos;e-mail depuis ce téléphone.</p>
        </>
      )}
      {erreur ? <p className="message erreur" role="alert" style={{ margin: 0 }}>{erreur}</p> : null}
    </div>
  );
}

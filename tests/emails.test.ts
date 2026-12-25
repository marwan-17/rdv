import { describe, expect, it } from "vitest";
import { readFileSync, writeFileSync } from "node:fs";
import { codeConnexion, confirmationRdv, impaye, invitationEquipe } from "@/lib/emails/modeles";
import { esc } from "@/lib/emails/layout";

/*
 * Les modèles d'e-mail de Supabase (code de connexion) sont générés à partir
 * de lib/emails. Pour les régénérer : UPDATE_TEMPLATES=1 npx vitest run tests/emails.test.ts
 */
// Le bouton pointe directement sur go-rdv.app (et pas sur supabase.co) : avec les liens universels,
// l'iPhone ouvre alors l'appli Go RDV au lieu du navigateur. /auth/callback vérifie le jeton.
const LIEN = "{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=email";
// Le code passe après « # » : il n'est jamais envoyé au serveur ni noté dans un journal.
const supabase = codeConnexion({ code: "{{ .Token }}", lien: LIEN, base: "{{ .SiteURL }}", lienCopier: "{{ .SiteURL }}/code#{{ .Token }}" });
const fichiers = {
  "supabase/templates/code-connexion.html": supabase.html,
  "supabase/templates/code-connexion.sujet.txt": supabase.sujet + "\n",
};

describe("modèles Supabase", () => {
  for (const [chemin, contenu] of Object.entries(fichiers)) {
    it(`${chemin} est à jour`, () => {
      if (process.env.UPDATE_TEMPLATES) writeFileSync(chemin, contenu);
      expect(readFileSync(chemin, "utf8")).toBe(contenu);
    });
  }
  it("garde les variables Supabase intactes", () => {
    expect(supabase.html).toContain("{{ .Token }}");
    expect(supabase.html).toContain("{{ .TokenHash }}");
  });
});

describe("e-mails", () => {
  const salon = { nom: "Maison Fade", adresse: "12 rue Mercière, Lyon", telephone: "04 78 00 00 01" };
  const rdv = { debut: "2027-01-12T09:30:00Z", prestation: "Coupe homme", membre: "Yanis", prix: 2000, dureeMin: 30 };

  it("confirmation : heure de Paris, prix, lien de gestion", () => {
    const e = confirmationRdv({ salon, rdv, lienGestion: "https://exemple.fr/rdv/abc" });
    expect(e.sujet).toContain("10h30");
    expect(e.html).toContain("https://exemple.fr/rdv/abc");
    expect(e.html.replace(/\s/g, " ")).toContain("20 €");
    expect(e.texte).toContain("Modifier ou annuler");
  });
  it("échappe les noms saisis par les utilisateurs", () => {
    const e = invitationEquipe({ salon: { nom: "<b>Salon</b>" }, gerant: "Karim", prenom: "Yanis", email: "y@exemple.fr", lien: "https://x" });
    expect(e.html).not.toContain("<b>Salon</b>");
    expect(esc("<script>")).toBe("&lt;script&gt;");
  });
  it("anti-spam : mots entiers dans le HTML, titre rempli, rien de chargé hors du site", () => {
    const e = confirmationRdv({ salon, rdv, lienGestion: "https://exemple.fr/rdv/abc" });
    expect(e.html).toContain(">C&#39;est réservé.</h1>");
    expect(e.html).not.toContain("<title></title>");
    expect(e.html).not.toContain("fonts.googleapis.com");
  });
  it("impayé : 3 étapes distinctes", () => {
    const sujets = (["echec", "j7", "j30"] as const).map((etape) => impaye({ salon, etape, montant: 1999, lienPaiement: "https://x" }).sujet);
    expect(new Set(sujets).size).toBe(3);
  });
});

import type { Metadata } from "next";
import {
  alerteAdminAbonnement, alerteAdminBrouillon, annulationMembre, changementOffre, codeConnexion, codeReservation, modificationsAdmin, confirmationRdv, impaye, invitationEquipe,
  nouveauRdvMembre, paiementRecu, rappelVeille, rdvAnnule, rdvModifie,
} from "@/lib/emails/modeles";
import type { Email } from "@/lib/emails/layout";

export const metadata: Metadata = { title: "E-mails", robots: { index: false, follow: false } };

const salon = { nom: "Maison Fade", adresse: "12 rue Mercière, 69002 Lyon", telephone: "04 78 00 00 01" };
const rdv = { debut: "2027-01-12T09:30:00Z", prestation: "Coupe et barbe", membre: "Yanis", prix: 3000, dureeMin: 45 };
const lien = "https://exemple.fr";

const exemples: { groupe: string; nom: string; email: Email }[] = [
  { groupe: "Connexion", nom: "Code de connexion", email: codeConnexion({ code: "482913", lien }) },
  { groupe: "Clients", nom: "Code de 1re réservation", email: codeReservation({ salon, code: "731045" }) },
  { groupe: "Clients", nom: "Confirmation", email: confirmationRdv({ salon, rdv, lienGestion: lien, lienAgenda: lien }) },
  { groupe: "Clients", nom: "Rappel la veille", email: rappelVeille({ salon, rdv, lienGestion: lien, lienItineraire: lien }) },
  { groupe: "Clients", nom: "Rendez-vous déplacé", email: rdvModifie({ salon, rdv, ancienDebut: "2027-01-11T15:00:00Z", lienGestion: lien }) },
  { groupe: "Clients", nom: "Rendez-vous annulé", email: rdvAnnule({ salon, rdv, lienReserver: lien }) },
  { groupe: "Équipe", nom: "Nouveau rendez-vous", email: nouveauRdvMembre({ salon, rdv, client: "Lucas Martin", telephone: "06 12 34 56 78", lienAgenda: lien }) },
  { groupe: "Équipe", nom: "Annulation", email: annulationMembre({ salon, rdv, client: "Lucas Martin", lienAgenda: lien }) },
  { groupe: "Équipe", nom: "Invitation", email: invitationEquipe({ salon, gerant: "Karim", prenom: "Yanis", email: "yanis@exemple.fr", lien }) },
  { groupe: "Abonnement", nom: "Page en ligne (1er paiement)", email: paiementRecu({ salon, offre: "Salon", montant: 1999, premier: true, lienPage: lien, lienFacture: lien }) },
  { groupe: "Abonnement", nom: "Paiement refusé", email: impaye({ salon, etape: "echec", montant: 1999, lienPaiement: lien }) },
  { groupe: "Abonnement", nom: "J+7 : réservations en pause", email: impaye({ salon, etape: "j7", montant: 1999, lienPaiement: lien }) },
  { groupe: "Abonnement", nom: "J+30 : page hors ligne", email: impaye({ salon, etape: "j30", montant: 1999, lienPaiement: lien }) },
  { groupe: "Abonnement", nom: "Passage à l'offre Équipe", email: changementOffre({ salon, vers: "Équipe", nbMembres: 4, lienAbonnement: lien }) },
  { groupe: "Admin", nom: "Espace modifié par l'équipe", email: modificationsAdmin({ salon, lignes: ["Horaires du samedi : 9:00 – 18:00", "Prestation « Barbe » : 15 €"], lienEspace: lien }) },
  { groupe: "Admin", nom: "Nouveau salon abonné", email: alerteAdminAbonnement({ salon: "Maison Fade", offre: "Salon", evt: "nouveau", lienAdmin: lien }) },
  { groupe: "Admin", nom: "Résiliation programmée", email: alerteAdminAbonnement({ salon: "Maison Fade", offre: "Équipe", evt: "resiliation_prevue", fin: "2027-01-20T10:00:00Z", lienAdmin: lien }) },
  { groupe: "Admin", nom: "Salon créé sans paiement", email: alerteAdminBrouillon({ salon: "Maison Fade", gerant: "Karim", telephone: "06 12 34 56 78", email: "karim@exemple.fr", creeLe: "2026-12-20T14:05:00Z", lienAdmin: lien }) },
  { groupe: "Admin", nom: "Impayé définitif", email: alerteAdminAbonnement({ salon: "Maison Fade", offre: "Salon", evt: "impaye", lienAdmin: lien }) },
];

export default function PageEmails() {
  return (
    <main style={{ maxWidth: 1240, margin: "0 auto", padding: "48px 20px" }}>
      <p className="surtitre">Design system · e-mails</p>
      <h1 className="titre-l">Tous les e-mails</h1>
      <p className="secondaire" style={{ maxWidth: 620 }}>Aperçu avec des données d&apos;exemple. Le code de connexion est envoyé par Supabase ; les autres partiront par Brevo.</p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(360px, 1fr))", gap: 24, marginTop: 32 }}>
        {exemples.map((x) => (
          <section key={x.nom} className="pile serree">
            <span className="legende">{x.groupe}</span>
            <strong style={{ fontWeight: 500 }}>{x.nom}</strong>
            <span className="legende">Objet : {x.email.sujet}</span>
            <iframe title={x.nom} srcDoc={x.email.html} style={{ width: "100%", height: 760, border: "1px solid var(--perle)", borderRadius: 20, background: "var(--brume)" }} />
          </section>
        ))}
      </div>
    </main>
  );
}

"use client";
import { useState } from "react";
import { Bouton, Retour } from "@/components/ui/Bouton";
import { Champ, Interrupteur, SaisieCode } from "@/components/ui/Champs";
import { Choix, Creneaux, Progression } from "@/components/ui/Choix";
import { DoublePilule } from "@/components/ui/DoublePilule";
import { Fenetre } from "@/components/ui/Fenetre";
import { BarreOnglets, MenuLateral, type Onglet } from "@/components/ui/Navigation";
import { Icone, LogoGoogle } from "@/components/ui/Icone";
import { TitreDegressif } from "@/components/ui/TitreDegressif";

const COULEURS = [
  ["Noir", "#0F0F10", "Boutons, trait, volumes"],
  ["Graphite", "#2A2A2D", "Barre d'onglets"],
  ["Gris texte", "#5F6064", "Texte secondaire"],
  ["Gris perle", "#D6D6DA", "Bordures, séparateurs"],
  ["Brume", "#EBEBED", "Fond des écrans"],
  ["Blanc cassé", "#FAFAF9", "Fond général"],
  ["Blanc", "#FFFFFF", "Cartes, champs"],
  ["Rose vif", "#FF4F8B", "Onde des boutons, rien d'autre"],
];

const ONGLETS: Onglet[] = [
  { href: "#accueil", label: "Accueil", icone: "accueil" },
  { href: "#agenda", label: "Agenda", icone: "agenda" },
  { href: "#page", label: "Ma page", icone: "page" },
  { href: "#reglages", label: "Réglages", icone: "reglages" },
];

const HEURES = ["09:00", "09:30", "10:00", "10:30", "11:00", "11:30", "14:00", "14:30", "15:00", "15:30", "16:00", "16:30", "17:00", "17:30", "18:00", "18:30"];

function Section({ titre, children }: { titre: string; children: React.ReactNode }) {
  return (
    <section className="pile" style={{ gap: 20 }}>
      <h2 className="titre-m">{titre}</h2>
      {children}
    </section>
  );
}

export function Demo() {
  const [metier, setMetier] = useState("Barbier");
  const [heure, setHeure] = useState("10:00");
  const [code, setCode] = useState("");
  const [push, setPush] = useState(true);
  const [mail, setMail] = useState(false);
  const [fenetre, setFenetre] = useState(false);
  const [tiroir, setTiroir] = useState(false);

  return (
    <div style={{ maxWidth: 1080, margin: "0 auto", padding: "48px 20px 140px", display: "flex", flexDirection: "column", gap: 64 }}>
      <header className="pile">
        <p className="surtitre">Design system · DA v7</p>
        <TitreDegressif texte="Simple à l'usage, rare à regarder." className="titre-xl" />
        <p className="texte-l secondaire" style={{ maxWidth: 560, margin: 0 }}>
          Chaque brique des maquettes, telle qu&apos;elle sera utilisée dans l&apos;application. Page de référence, non indexée.
        </p>
      </header>

      <Section titre="Couleurs">
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: 12 }}>
          {COULEURS.map(([nom, hex, usage]) => (
            <div key={hex} className="pile serree">
              <div style={{ height: 110, borderRadius: 20, background: hex, border: "1px solid var(--perle)" }} />
              <strong style={{ fontSize: 14, fontWeight: 500 }}>{nom}</strong>
              <span className="legende">{hex} · {usage}</span>
            </div>
          ))}
        </div>
        <p className="legende" style={{ margin: 0 }}>Dosage : environ 70 % de gris et blanc cassé, 15 % de blanc, 10 % de noir. Le rose n&apos;apparaît que pendant l&apos;onde d&apos;un bouton.</p>
      </Section>

      <Section titre="Typographie">
        <div className="carte pile">
          <span className="legende">Titres · Funnel Display variable, graisse dégressive 800 → 300</span>
          <TitreDegressif texte="Votre journée" className="titre-xl" anime />
          <TitreDegressif texte={"Quel est votre métier\u00a0?"} as="p" />
          <p className="titre-m">Mardi 16 décembre</p>
          <span className="legende">Texte · Funnel Sans 400 et 500</span>
          <p className="texte-l" style={{ margin: 0 }}>Choisissez un créneau, on s&apos;occupe du reste. Vous recevez une confirmation tout de suite.</p>
          <p className="secondaire" style={{ margin: 0 }}>Texte courant 16 px. Le texte secondaire reste en gris texte pour garder le contraste.</p>
          <div className="rang"><span style={{ fontSize: 15, fontWeight: 500 }}>Bouton 15 Medium</span><span className="legende">Légende 13</span><span className="surtitre">Sur-titre 11</span></div>
          <p className="chiffre titre-xl" style={{ margin: 0 }}>9:40</p>
        </div>
      </Section>

      <Section titre="Boutons">
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 24 }}>
          <div className="bloc-brume pile">
            <span className="legende">Signature : la double pilule</span>
            <DoublePilule gauche="Créneaux demain" droite="3 libres">
              <Bouton bloc>+ Réserver</Bouton>
            </DoublePilule>
            <span className="legende">L&apos;action principale de chaque écran. Touchez : l&apos;onde rose part du doigt.</span>
          </div>
          <div className="carte pile">
            <span className="legende">Pilules</span>
            <Bouton bloc>Continuer</Bouton>
            <Bouton variante="secondaire" bloc>Plus tard</Bouton>
            <Bouton bloc><LogoGoogle /> Continuer avec Google</Bouton>
            <Bouton bloc disabled>Désactivé</Bouton>
          </div>
          <div className="carte pile" style={{ background: "var(--noir)" }}>
            <span className="legende" style={{ color: "var(--gris-clair)" }}>Exception : aperçu avant publication</span>
            <Bouton variante="rose" bloc>Publier ma page</Bouton>
            <div className="rang">
              <Retour onClick={() => undefined} />
              <span className="legende" style={{ color: "var(--gris-clair)" }}>Retour : toujours juste au-dessus du titre</span>
            </div>
          </div>
        </div>
      </Section>

      <Section titre="Champs">
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 24 }}>
          <div className="carte pile">
            <Champ label="Votre e-mail" type="email" placeholder="karim@maisonfade.fr" />
            <Champ label="Téléphone" type="tel" defaultValue="06 12" erreur="Numéro incomplet : 10 chiffres attendus." />
            <Champ label="Prénom" aide="Affiché aux clients sur votre page." />
          </div>
          <div className="carte pile">
            <span className="legende">Code reçu par e-mail : vérification automatique au 6e chiffre</span>
            <SaisieCode valeur={code} onChange={setCode} />
            <span className="legende">{code.length === 6 ? `Code complet : ${code}` : `${code.length} / 6`}</span>
            <Interrupteur label="Notifications sur ce téléphone" detail="À chaque nouveau rendez-vous" checked={push} onChange={setPush} />
            <Interrupteur label="E-mail récapitulatif" checked={mail} onChange={setMail} />
          </div>
        </div>
      </Section>

      <Section titre="Cartes de choix et progression">
        <div className="carte pile" style={{ maxWidth: 440 }}>
          <Progression etape={1} total={3} />
          <TitreDegressif texte={"Quel est votre métier\u00a0?"} as="p" />
          <div className="grille-2">
            {["Barbier", "Coiffure", "Beauté, ongles", "Santé, bien-être", "Coach sportif", "Autre"].map((m) => (
              <Choix key={m} choisi={metier === m} onClick={() => setMetier(m)}>{m}</Choix>
            ))}
          </div>
          <Choix choisi onClick={() => undefined} detail="30 min · 20 €">Coupe homme</Choix>
          <div className="rang">
            <span className="badge ouvert"><span className="point" />Ouvert</span>
            <span className="badge ferme"><span className="point" />Fermé</span>
            <span className="badge contour">Nouveau</span>
          </div>
        </div>
      </Section>

      <Section titre="Créneaux qui défilent">
        <div className="carte pile" style={{ maxWidth: 440, overflow: "hidden" }}>
          <span className="titre-s">Mardi 12 janvier</span>
          <Creneaux heures={HEURES} choisi={heure} pris={["11:00", "15:30"]} onChoisir={setHeure} />
          <span className="legende">2 lignes, défilement horizontal, la dernière colonne est coupée pour montrer la suite.</span>
        </div>
      </Section>

      <Section titre="Navigation">
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 24, alignItems: "start" }}>
          <div className="bloc-brume pile">
            <span className="legende">Barre d&apos;onglets du téléphone</span>
            <BarreOnglets onglets={ONGLETS} actif="#accueil" statique />
          </div>
          <div className="bloc-brume">
            <MenuLateral
              onglets={[...ONGLETS.slice(0, 2), { href: "#clients", label: "Clients", icone: "clients" }, ...ONGLETS.slice(2)]}
              actif="#agenda"
              marque={<span className="titre-s">Maison Fade</span>}
            />
          </div>
        </div>
      </Section>

      <Section titre="Fenêtre et tiroir">
        <div className="rang">
          <Bouton variante="secondaire" onClick={() => setFenetre(true)}>Ouvrir une fenêtre</Bouton>
          <Bouton variante="secondaire" onClick={() => setTiroir(true)}>Ouvrir un tiroir</Bouton>
        </div>
        <Fenetre ouverte={fenetre} onFermer={() => setFenetre(false)} titre="Passer à l'offre Équipe ?">
          <p className="secondaire" style={{ margin: 0 }}>Avec un 4e barbier, votre abonnement passe de 19,99 € à 29,99 € par mois, au prorata.</p>
          <Bouton bloc onClick={() => setFenetre(false)}>Ajouter et passer à 29,99 €</Bouton>
          <Bouton variante="secondaire" bloc onClick={() => setFenetre(false)}>Annuler</Bouton>
        </Fenetre>
        <Fenetre ouverte={tiroir} onFermer={() => setTiroir(false)} titre="Rendez-vous" tiroir>
          <div className="pile serree">
            <span className="chiffre titre-l">10h00</span>
            <span className="secondaire">Coupe homme avec Yanis · 30 min · 20 €</span>
          </div>
          <div className="carte bord pile serree">
            <strong style={{ fontWeight: 500 }}>Lucas Martin</strong>
            <span className="legende">06 00 00 00 01</span>
          </div>
          <div className="grille-2">
            <Bouton variante="secondaire" bloc><Icone nom="appel" /> Appeler</Bouton>
            <Bouton variante="secondaire" bloc>Déplacer</Bouton>
          </div>
          <Bouton bloc>Venu</Bouton>
        </Fenetre>
      </Section>

      <Section titre="Animation « onde »">
        <div className="rang">
          <div style={{ position: "relative", overflow: "hidden", width: 160, height: 110, borderRadius: 20, background: "var(--noir)" }}>
            <span className="onde boucle" style={{ left: "50%", top: "50%" }} />
          </div>
          <span className="legende" style={{ maxWidth: 320 }}>Rose vif sur noir, 1,8 s, s&apos;efface seule. Réduite si le téléphone demande moins d&apos;animations.</span>
        </div>
      </Section>
    </div>
  );
}

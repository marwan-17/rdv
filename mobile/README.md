# Appli Go RDV (iPhone)

Appli pour les gérants et leur équipe. C'est une coque Capacitor qui ouvre l'espace
`/espace` du site. Le site reconnaît l'appli au marqueur `GoRDVApp` du user-agent
(`lib/appli.ts`) et y applique les règles Apple :

- connexion par code e-mail seulement (pas de « Continuer avec Google », règle 4.8) ;
- aucun compte créé dans l'appli : l'inscription se fait sur go-rdv.app (texte sans lien) ;
- ni abonnement, ni prix, ni paiement (règles 3.1.1 et 3.1.3) ;
- suppression du compte dans Réglages > Mon compte (règle 5.1.1(v)).

## Construire et envoyer sur TestFlight (sur le Mac)

Prérequis : Xcode à jour, Node 24 ou plus, compte Apple Developer.

```sh
cd mobile
npm install
# Adresse ouverte par l'appli (par défaut https://go-rdv.app) :
GO_RDV_URL=https://adresse-du-site npx cap sync ios
npx cap open ios
```

Dans Xcode : cible « App » > Signing & Capabilities > Team = le compte Apple Developer,
puis Product > Archive, puis Distribute App > App Store Connect > Upload.

Identifiant de l'appli (bundle id) : `app.gordv.espace`. Chaque nouvel envoi doit avoir un
numéro de build plus grand (cible App > General > Build).

## Icône et écran de lancement

Sources dans `assets/` (icône carrée 1024 px sans transparence, écran de lancement 2732 px).
Pour les régénérer : `npm run icones`.

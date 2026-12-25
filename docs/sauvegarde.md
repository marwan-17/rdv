# Sauvegarde de la base

Chaque nuit (vers 3 h à Paris), GitHub copie la base de production (et celle
de test si son adresse est renseignée) : salons, rendez-vous, clients et
comptes. Les copies restent **14 jours** dans le dépôt privé.

Les photos des salons (stockage Supabase) ne sont pas dans cette copie.

## Mise en place (une seule fois)

1. Supabase › projet **go-rdv-prod** › bouton **Connect** en haut ›
   onglet **Connection string** › choisir **Session pooler**.
   Copier l'adresse `postgresql://postgres.xxxx:[YOUR-PASSWORD]@…pooler.supabase.com:5432/postgres`
   et remplacer `[YOUR-PASSWORD]` par le mot de passe de la base
   (Project Settings › Database › Reset database password si oublié).
2. GitHub › dépôt **rdv** › Settings › Secrets and variables › Actions ›
   **New repository secret** :
   - Name : `SUPABASE_PROD_DB_URL`
   - Secret : l'adresse ci-dessus.
3. (Facultatif) même chose pour la base de test avec `SUPABASE_PREPROD_DB_URL`.

La sauvegarde ne tourne que lorsque ce fichier est sur la branche `main`
(règle de GitHub pour les tâches planifiées).

## Où sont les copies

GitHub › dépôt **rdv** › onglet **Actions** › « Sauvegarde de la base » ›
cliquer sur une nuit › en bas, **Artifacts** › `prod-AAAA-MM-JJ` (fichier zip).

## Restaurer

Dans un nouveau projet Supabase vide (ou le même, après accord) :

```sh
unzip prod-AAAA-MM-JJ.zip
pg_restore --no-owner --no-privileges --clean --if-exists \
  -d "postgresql://postgres.xxxx:MOTDEPASSE@…pooler.supabase.com:5432/postgres" \
  prod-AAAA-MM-JJ.dump
```

Pour une seule table (ex. rendez-vous effacés par erreur), restaurer dans un
projet de test puis recopier les lignes voulues.

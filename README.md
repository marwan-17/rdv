# Prise de RDV

Prise de rendez-vous en ligne ultra simple pour les petits commerces à agenda, en commençant par les barbiers.
Le gérant crée sa page depuis sa fiche Google, ses clients réservent sans rien installer, l'équipe voit son agenda sur téléphone ou ordinateur.

Références : cahier des charges, plan d'action et maquettes DA v7 (liens dans le projet).

## Stack

| Couche | Choix |
| --- | --- |
| Front et serveur | Next.js 16 (App Router), React 19, TypeScript |
| Base, connexion, fichiers | Supabase (Postgres, RLS, Auth, Storage), région Paris |
| Hébergement | Vercel (aperçu par pull request) |
| Paiement | Stripe (phase 3) |
| E-mails | Brevo SMTP (à brancher) |

## Arborescence

```
app/                 pages (App Router)
  connexion/         connexion et inscription : Google ou code à 6 chiffres
  auth/              retour de connexion, déconnexion
  espace/            espace connecté (provisoire en phase 1)
  design/            page de référence du design system (non indexée)
components/ui/       briques de la DA v7 (boutons, double pilule, champs, créneaux…)
lib/                 heures de Paris <-> UTC, configuration, clients Supabase
supabase/
  migrations/        schéma de la base, dans l'ordre
  seed/preprod.sql   données de test de la préproduction (jamais en production)
  tests/             tests des droits d'accès (RLS) et stub local
  templates/         modèle de l'e-mail de code de connexion
tests/               tests automatiques (vitest)
```

## Règles

- Toutes les dates sont stockées en UTC ; les horaires saisis sont des heures de Paris, convertis par `lib/time.ts`.
- Les prix sont en centimes.
- Les droits sont dans la base (RLS) : gérant (owner), barbier (staff), admin. Le public ne lit aucune table directement.
- Deux rendez-vous actifs ne peuvent pas se chevaucher pour un même membre (contrainte `appointments_no_overlap`).
- Aucun secret dans le code : les clés se collent dans Vercel.

## Travailler en local

```bash
npm install
cp .env.example .env.local   # puis remplir
npm run dev
npm run typecheck && npm test
```

Tests de la base avec un Postgres local :

```bash
psql -f supabase/tests/_local_stub.sql
for f in supabase/migrations/*.sql; do psql -f "$f"; done
psql -f supabase/seed/preprod.sql
psql -f supabase/tests/rls_test.sql
```

## Variables d'environnement (Vercel)

| Variable | Rôle | Secrète |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Adresse du projet Supabase | non |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Clé publique Supabase | non |
| `NEXT_PUBLIC_SITE_URL` | Adresse du site, sans / final | non |

Les variables secrètes (Stripe, Brevo, clé serveur Supabase) arriveront avec les phases qui en ont besoin.

## Réglages Supabase à faire dans le tableau de bord

1. **Authentication › URL Configuration** : Site URL = adresse de production ; Redirect URLs = `https://*-marwan-bece.vercel.app/**`, l'adresse de production suivie de `/**`, et `http://localhost:3000/**`.
2. **Authentication › Providers › Google** : activer, coller l'ID client et le secret OAuth créés dans Google Cloud (URI de redirection autorisée : `https://ojuwuvokewoctfrnpidh.supabase.co/auth/v1/callback`).
3. **Authentication › Email Templates** (« Magic Link » et « Confirm signup ») : coller `supabase/templates/code-connexion.html`, objet dans `code-connexion.sujet.txt`. Ces fichiers sont générés depuis `lib/emails` (voir `tests/emails.test.ts`).
4. **Authentication › SMTP** : brancher Brevo dès que le compte existe (le SMTP intégré de Supabase est limité à quelques e-mails par heure).

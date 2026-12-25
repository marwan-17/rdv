-- Notifications push de l'appli (iPhone) : un jeton par téléphone, relié au compte connecté.
create table if not exists public.push_tokens (
  token text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  plateforme text not null default 'ios' check (plateforme in ('ios', 'android')),
  prefs jsonb not null default '{"nouveau": true, "annulation": true}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists push_tokens_user_idx on public.push_tokens (user_id);
alter table public.push_tokens enable row level security;
-- Aucune règle : seul le serveur (clé secrète) lit et écrit les jetons.
revoke all on public.push_tokens from anon, authenticated;

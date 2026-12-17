-- Phase 6 : journal des e-mails automatiques (évite les doublons : un envoi par événement).
create table if not exists public.email_log (
  id bigint generated always as identity primary key,
  business_id uuid references public.businesses(id) on delete cascade,
  kind text not null,
  cle text not null,
  destinataire text not null default '',
  created_at timestamptz not null default now(),
  unique (kind, cle)
);
create index if not exists email_log_business_idx on public.email_log (business_id, created_at desc);
alter table public.email_log enable row level security;
-- Aucune règle : seul le serveur (clé secrète) lit et écrit ce journal.
revoke all on public.email_log from anon, authenticated;

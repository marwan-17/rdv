-- Pages en brouillon préparées pour un salon avant son inscription (/demo/<code>).
-- Rien à voir avec les vrais salons : aucune réservation possible, adresse connue du seul destinataire.
create table if not exists public.brouillons (
  code text primary key check (code ~ '^[a-z0-9-]{3,60}$'),
  nom text not null,
  metier text not null default 'barbier',
  ville text not null default '',
  adresse text not null default '',
  telephone text not null default '',
  instagram text not null default '',
  horaires jsonb,                 -- [{weekday, starts, ends}] ; null = horaires d'exemple
  prestations jsonb,              -- [{title, duration_min, price_cents}] ; null = prestations d'exemple
  created_at timestamptz not null default now(),
  expire_le timestamptz not null default now() + interval '60 days'
);
alter table public.brouillons enable row level security;
-- Aucune règle : la liste n'est pas lisible, on ne lit qu'une page dont on connaît le code.
revoke all on public.brouillons from anon, authenticated;

create or replace function public.brouillon_public(p_code text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('code', b.code, 'nom', b.nom, 'metier', b.metier, 'ville', b.ville, 'adresse', b.adresse,
    'telephone', b.telephone, 'instagram', b.instagram, 'horaires', b.horaires, 'prestations', b.prestations)
  from public.brouillons b where b.code = p_code and b.expire_le > now()
$$;
revoke all on function public.brouillon_public(text) from public;
grant execute on function public.brouillon_public(text) to anon, authenticated;

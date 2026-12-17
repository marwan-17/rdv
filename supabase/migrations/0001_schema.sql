-- =====================================================================
-- Prise de RDV : schéma de base (établissement + équipe)
--
-- Règles générales
--   * Toutes les dates sont stockées en UTC (timestamptz). Les heures
--     d'ouverture (member_hours) sont des heures « murales » de Paris,
--     converties au moment du calcul des créneaux.
--   * Les prix sont en centimes (int) pour éviter les arrondis.
--   * Le public (page de réservation) ne lit jamais les tables
--     directement : il passe par des fonctions security definer
--     (ajoutées en phase 2).
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;
create extension if not exists btree_gist with schema extensions;

-- ---------------------------------------------------------------------
-- Établissements
-- ---------------------------------------------------------------------
create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9](?:[a-z0-9-]{1,58}[a-z0-9])$'),
  name text not null default '',
  trade text not null default 'barbier',             -- clé du métier (lib/trades.ts)
  address text not null default '',
  postal_code text not null default '',
  city text not null default '',
  phone text not null default '',
  email text not null default '',
  google_place_id text,                              -- seul élément gardé de la fiche Google
  photos text[] not null default '{}' check (cardinality(photos) <= 8),
  socials jsonb not null default '{}'::jsonb,        -- {"instagram":"…","tiktok":"…","facebook":"…"}
  google_review_url text,
  min_notice_minutes int not null default 60 check (min_notice_minutes between 0 and 4320),
  booking_days int not null default 30 check (booking_days between 1 and 180),
  cancel_notice_minutes int not null default 120 check (cancel_notice_minutes between 0 and 4320),
  options jsonb not null default '{}'::jsonb,        -- options propres au métier (ex. plaque pour le CT)
  status text not null default 'draft' check (status in ('draft','published','paused')),
  directory_hidden boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Membres de l'équipe (le gérant est un membre de rôle owner)
-- ---------------------------------------------------------------------
create table public.members (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,   -- nul tant que l'invitation n'est pas acceptée
  first_name text not null check (length(first_name) between 1 and 60),
  email text,
  role text not null default 'staff' check (role in ('owner','staff')),
  slug text not null check (slug ~ '^[a-z0-9](?:[a-z0-9-]{0,38}[a-z0-9])?$'),
  invite_status text not null default 'none' check (invite_status in ('none','sent','accepted')),
  bookable boolean not null default true,            -- le gérant peut ne pas prendre de clients
  position int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (business_id, slug)
);
create unique index members_business_user_uq on public.members (business_id, user_id) where user_id is not null;
create index members_user_idx on public.members (user_id);

-- ---------------------------------------------------------------------
-- Horaires par membre : plusieurs plages par jour = pauses
-- (ex. lundi 09:00-12:00 et 14:00-20:00)
-- ---------------------------------------------------------------------
create table public.member_hours (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id) on delete cascade,
  weekday smallint not null check (weekday between 0 and 6),   -- 0 = dimanche (comme JS)
  starts time not null,
  ends time not null,
  check (ends > starts)
);
create index member_hours_member_idx on public.member_hours (member_id, weekday);

-- ---------------------------------------------------------------------
-- Absences, congés et fermetures (member_id nul = tout l'établissement)
-- ---------------------------------------------------------------------
create table public.absences (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  member_id uuid references public.members(id) on delete cascade,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  reason text not null default '',
  created_at timestamptz not null default now(),
  check (ends_at > starts_at)
);
create index absences_business_idx on public.absences (business_id, starts_at);

-- ---------------------------------------------------------------------
-- Prestations
-- ---------------------------------------------------------------------
create table public.services (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  title text not null check (length(title) between 1 and 80),
  duration_min int not null check (duration_min between 5 and 600),
  price_cents int check (price_cents is null or price_cents between 0 and 1000000),
  position int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index services_business_idx on public.services (business_id, position);

-- Qui réalise quelle prestation (aucune ligne = tous les membres)
create table public.service_members (
  service_id uuid not null references public.services(id) on delete cascade,
  member_id uuid not null references public.members(id) on delete cascade,
  primary key (service_id, member_id)
);

-- ---------------------------------------------------------------------
-- Fichier clients (un par établissement, retrouvé par téléphone)
-- ---------------------------------------------------------------------
create table public.customers (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  first_name text not null default '',
  last_name text not null default '',
  phone text not null check (phone ~ '^\+?[0-9]{6,15}$'),   -- chiffres seuls, format E.164 conseillé
  email text,
  note text not null default '',                    -- note privée pour l'équipe
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (business_id, phone)
);

-- ---------------------------------------------------------------------
-- Rendez-vous
-- ---------------------------------------------------------------------
create table public.appointments (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  member_id uuid not null references public.members(id) on delete restrict,
  service_id uuid references public.services(id) on delete set null,
  customer_id uuid not null references public.customers(id) on delete restrict,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  during tstzrange generated always as (tstzrange(starts_at, ends_at, '[)')) stored,
  service_title text not null default '',            -- copie au moment de la réservation
  price_cents int,
  status text not null default 'confirmed' check (status in ('confirmed','done','no_show','cancelled')),
  source text not null default 'web' check (source in ('web','phone','counter')),
  manage_token text not null unique default encode(extensions.gen_random_bytes(18), 'hex'),
  notes text not null default '',
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (ends_at > starts_at),
  -- Anti double réservation : la base refuse deux RDV actifs qui se chevauchent pour un même membre.
  constraint appointments_no_overlap exclude using gist (member_id with =, during with &&)
    where (status <> 'cancelled')
);
create index appointments_business_idx on public.appointments (business_id, starts_at);
create index appointments_member_idx on public.appointments (member_id, starts_at);
create index appointments_customer_idx on public.appointments (customer_id, starts_at);

-- ---------------------------------------------------------------------
-- Invitations des membres (jeton haché, valable 7 jours)
-- ---------------------------------------------------------------------
create table public.invitations (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.members(id) on delete cascade,
  email text not null,
  token_hash text not null unique,
  expires_at timestamptz not null default now() + interval '7 days',
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Visites de la page (compteur par jour, établissement et membre)
-- ---------------------------------------------------------------------
create table public.page_views (
  id bigint generated always as identity primary key,
  business_id uuid not null references public.businesses(id) on delete cascade,
  member_id uuid references public.members(id) on delete cascade,
  day date not null,
  views int not null default 0
);
create unique index page_views_uq on public.page_views
  (business_id, coalesce(member_id, '00000000-0000-0000-0000-000000000000'::uuid), day);

-- ---------------------------------------------------------------------
-- Abonnement (écrit uniquement côté serveur, par le webhook Stripe)
-- ---------------------------------------------------------------------
create table public.billing (
  business_id uuid primary key references public.businesses(id) on delete cascade,
  stripe_customer_id text,
  stripe_subscription_id text,
  plan text check (plan in ('salon','equipe')),
  status text not null default 'none'
    check (status in ('none','active','past_due','unpaid','canceled','incomplete')),
  current_period_end timestamptz,
  past_due_since timestamptz,
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Admins de la plateforme et journal des actions sensibles
-- ---------------------------------------------------------------------
create table public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.audit_log (
  id bigint generated always as identity primary key,
  actor_id uuid references auth.users(id) on delete set null,
  business_id uuid references public.businesses(id) on delete set null,
  action text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_log_business_idx on public.audit_log (business_id, created_at desc);

-- ---------------------------------------------------------------------
-- updated_at automatique
-- ---------------------------------------------------------------------
create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end $$;

create trigger businesses_touch before update on public.businesses for each row execute function public.touch_updated_at();
create trigger members_touch before update on public.members for each row execute function public.touch_updated_at();
create trigger customers_touch before update on public.customers for each row execute function public.touch_updated_at();
create trigger appointments_touch before update on public.appointments for each row execute function public.touch_updated_at();

-- Un rendez-vous, son membre, sa prestation et son client appartiennent au même établissement.
create or replace function public.check_appointment_business() returns trigger
language plpgsql set search_path = '' as $$
begin
  if not exists (select 1 from public.members m where m.id = new.member_id and m.business_id = new.business_id) then
    raise exception 'MEMBER_NOT_IN_BUSINESS';
  end if;
  if not exists (select 1 from public.customers c where c.id = new.customer_id and c.business_id = new.business_id) then
    raise exception 'CUSTOMER_NOT_IN_BUSINESS';
  end if;
  if new.service_id is not null and not exists (
    select 1 from public.services s where s.id = new.service_id and s.business_id = new.business_id) then
    raise exception 'SERVICE_NOT_IN_BUSINESS';
  end if;
  if new.status = 'cancelled' and new.cancelled_at is null then
    new.cancelled_at = now();
  end if;
  return new;
end $$;

create trigger appointments_check before insert or update on public.appointments
for each row execute function public.check_appointment_business();

-- Une absence de membre appartient à l'établissement indiqué.
create or replace function public.check_absence_business() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.member_id is not null and not exists (
    select 1 from public.members m where m.id = new.member_id and m.business_id = new.business_id) then
    raise exception 'MEMBER_NOT_IN_BUSINESS';
  end if;
  return new;
end $$;

create trigger absences_check before insert or update on public.absences
for each row execute function public.check_absence_business();

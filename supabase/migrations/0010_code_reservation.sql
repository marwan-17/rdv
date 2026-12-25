-- 0010 · Code de confirmation par e-mail à la PREMIÈRE réservation d'un client (anti-robots).
-- Un client déjà connu du salon (même numéro, au moins un RDV non annulé) réserve sans code.
-- Le code est créé et envoyé par le serveur (/api/reservation/code, clé secrète) ; seul son empreinte est gardée.

create table if not exists public.codes_resa (
  business_id uuid not null references public.businesses(id) on delete cascade,
  email text not null,
  code_hash text not null,
  expires_at timestamptz not null,
  essais int not null default 0,
  created_at timestamptz not null default now(),
  primary key (business_id, email)
);
alter table public.codes_resa enable row level security; -- aucune policy : invisible depuis le navigateur

create or replace function public.client_connu(p_business uuid, p_tel text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.customers c join public.appointments a on a.customer_id = c.id
    where c.business_id = p_business and c.phone = p_tel and a.status <> 'cancelled'
  );
$$;

create or replace function public.empreinte_code(p_code text) returns text
language sql immutable set search_path = '' as $$
  select encode(pg_catalog.sha256(convert_to(coalesce(p_code, ''), 'UTF8')), 'hex');
$$;

-- Appelée par le serveur seulement. Renvoie 'inutile' (client connu), 'envoyer' (code enregistré, à envoyer),
-- ou lève BOOKING_CLOSED / INVALID_PHONE / EMAIL_REQUIRED / INVALID_EMAIL / CODE_TOO_SOON / RATE_LIMITED.
create or replace function public.preparer_code_resa(p_slug text, p_phone text, p_email text, p_code text)
returns text language plpgsql volatile security definer set search_path = '' as $$
declare
  biz public.businesses;
  tel text := public.normaliser_tel(p_phone);
  mail text := nullif(lower(btrim(coalesce(p_email, ''))), '');
  ligne public.codes_resa;
begin
  select * into biz from public.businesses where slug = lower(p_slug);
  if biz.id is null or not public.reservable(biz.id) then raise exception 'BOOKING_CLOSED'; end if;
  if tel is null then raise exception 'INVALID_PHONE'; end if;
  if public.client_connu(biz.id, tel) then return 'inutile'; end if;
  if mail is null then raise exception 'EMAIL_REQUIRED'; end if;
  if mail !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'INVALID_EMAIL'; end if;
  select * into ligne from public.codes_resa where business_id = biz.id and email = mail;
  if ligne.created_at is not null and ligne.created_at > now() - interval '30 seconds' then raise exception 'CODE_TOO_SOON'; end if;
  if (select count(*) from public.codes_resa where business_id = biz.id and created_at > now() - interval '1 hour') >= 60 then
    raise exception 'RATE_LIMITED';
  end if;
  insert into public.codes_resa (business_id, email, code_hash, expires_at)
  values (biz.id, mail, public.empreinte_code(p_code), now() + interval '15 minutes')
  on conflict (business_id, email) do update
    set code_hash = excluded.code_hash, expires_at = excluded.expires_at, essais = 0, created_at = now();
  return 'envoyer';
end $$;

-- reserver : même logique qu'en 0004, avec le code pour un nouveau client.
-- Les erreurs de code sont RENVOYÉES ({"erreur": ...}) et non levées, pour que le compteur d'essais soit gardé.
drop function if exists public.reserver(text, uuid, uuid, timestamptz, text, text, text, text);
create or replace function public.reserver(
  p_slug text, p_service uuid, p_member uuid, p_starts timestamptz,
  p_first_name text, p_last_name text, p_phone text, p_email text, p_code text default null
) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  biz public.businesses;
  srv public.services;
  jour date := (p_starts at time zone 'Europe/Paris')::date;
  mid uuid;
  tel text := public.normaliser_tel(p_phone);
  mail text := nullif(lower(btrim(coalesce(p_email, ''))), '');
  cid uuid;
  rdv public.appointments;
  ligne public.codes_resa;
begin
  select * into biz from public.businesses where slug = lower(p_slug);
  if biz.id is null or not public.reservable(biz.id) then raise exception 'BOOKING_CLOSED'; end if;
  select * into srv from public.services where id = p_service and business_id = biz.id and active;
  if srv.id is null then raise exception 'UNKNOWN_SERVICE'; end if;
  if length(btrim(coalesce(p_first_name, ''))) not between 1 and 60 or length(btrim(coalesce(p_last_name, ''))) > 60 then
    raise exception 'INVALID_NAME';
  end if;
  if tel is null then raise exception 'INVALID_PHONE'; end if;
  if mail is not null and mail !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'INVALID_EMAIL'; end if;

  -- Nouveau client : code reçu par e-mail obligatoire.
  if not public.client_connu(biz.id, tel) then
    if mail is null then return jsonb_build_object('erreur', 'EMAIL_REQUIRED'); end if;
    select * into ligne from public.codes_resa where business_id = biz.id and email = mail for update;
    if ligne.email is null or ligne.expires_at < now() or ligne.essais >= 5 then
      return jsonb_build_object('erreur', 'CODE_EXPIRED');
    end if;
    if ligne.code_hash <> public.empreinte_code(btrim(coalesce(p_code, ''))) then
      update public.codes_resa set essais = essais + 1 where business_id = biz.id and email = mail;
      return jsonb_build_object('erreur', 'CODE_INVALID');
    end if;
  end if;

  if (select count(*) from public.appointments a join public.customers c on c.id = a.customer_id
      where a.business_id = biz.id and c.phone = tel and a.status = 'confirmed' and a.starts_at > now()) >= 3 then
    raise exception 'TOO_MANY_BOOKINGS';
  end if;
  if (select count(*) from public.appointments where business_id = biz.id and source = 'web'
      and created_at > now() - interval '1 hour') >= 40 then
    raise exception 'RATE_LIMITED';
  end if;

  select c.member_id into mid
  from public.creneaux_libres(biz.id, srv.id, p_member, jour, jour) c
  where c.starts_at = p_starts
  order by (select count(*) from public.appointments a where a.member_id = c.member_id and a.status <> 'cancelled'
            and (a.starts_at at time zone 'Europe/Paris')::date = jour), random()
  limit 1;
  if mid is null then raise exception 'SLOT_TAKEN'; end if;

  insert into public.customers (business_id, first_name, last_name, phone, email)
  values (biz.id, btrim(p_first_name), btrim(coalesce(p_last_name, '')), tel, mail)
  on conflict (business_id, phone) do update
    set first_name = excluded.first_name,
        last_name = case when excluded.last_name <> '' then excluded.last_name else public.customers.last_name end,
        email = coalesce(excluded.email, public.customers.email)
  returning id into cid;

  begin
    insert into public.appointments (business_id, member_id, service_id, customer_id, starts_at, ends_at,
                                     service_title, price_cents, source)
    values (biz.id, mid, srv.id, cid, p_starts, p_starts + make_interval(mins => srv.duration_min),
            srv.title, srv.price_cents, 'web')
    returning * into rdv;
  exception when exclusion_violation then
    raise exception 'SLOT_TAKEN';
  end;

  if ligne.email is not null then delete from public.codes_resa where business_id = biz.id and email = mail; end if;

  return jsonb_build_object('token', rdv.manage_token, 'starts_at', rdv.starts_at, 'ends_at', rdv.ends_at,
    'member', (select first_name from public.members where id = mid), 'service', srv.title);
end $$;

revoke all on function public.client_connu(uuid, text), public.preparer_code_resa(text, text, text, text) from public, anon, authenticated;
grant execute on function public.preparer_code_resa(text, text, text, text) to service_role;
grant execute on function public.reserver(text, uuid, uuid, timestamptz, text, text, text, text, text) to anon, authenticated;

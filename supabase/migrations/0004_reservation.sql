-- Phase 3 : page publique du salon et réservation client (sans compte).
-- Tout passe par des fonctions serveur : le visiteur (anon) n'a aucun accès direct aux tables.

-- Adresses réservées aux pages de l'appli.
create or replace function public.slug_reserve(s text) returns boolean
language sql immutable set search_path = '' as $$
  select s = any (array['admin','api','auth','connexion','design','espace','mise-en-place','rdv','inscription',
    'aide','tarifs','confidentialite','mentions-legales','cgu','cgv','contact','blog','robots','sitemap','salon','salons'])
$$;

create or replace function public.slug_libre(nom text, ville text) returns text
language plpgsql stable security definer set search_path = '' as $$
declare
  base text := left(public.slugifier(nom), 50);
  essai text;
  n int := 2;
begin
  base := trim(both '-' from base);
  if length(base) < 3 then base := 'salon-' || coalesce(nullif(base, ''), 'rdv'); end if;
  essai := base;
  if not public.slug_reserve(essai) and not exists (select 1 from public.businesses where slug = essai) then return essai; end if;
  if coalesce(ville, '') <> '' then
    essai := trim(both '-' from left(base || '-' || public.slugifier(ville), 60));
    if not exists (select 1 from public.businesses where slug = essai) then return essai; end if;
  end if;
  loop
    essai := base || '-' || n;
    exit when not exists (select 1 from public.businesses where slug = essai);
    n := n + 1;
  end loop;
  return essai;
end $$;

-- La réservation en ligne est-elle ouverte pour ce salon ?
-- (Phase abonnement : fermée à J+7 d'un impayé.)
create or replace function public.reservable(b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.businesses where id = b and status = 'published')
$$;

-- Créneaux libres d'une prestation, pour un membre ou n'importe lequel (m nul), du jour d1 au jour d2 inclus.
-- Pas de 15 min à partir du début de chaque plage. Heures de Paris, résultat en UTC.
-- `ignorer` : rendez-vous à ne pas compter (déplacement d'un rendez-vous existant).
create or replace function public.creneaux_libres(b uuid, s uuid, m uuid, d1 date, d2 date, ignorer uuid default null)
returns table (starts_at timestamptz, member_id uuid)
language sql stable security definer set search_path = '' as $$
  with biz as (select * from public.businesses where id = b),
  srv as (select * from public.services where id = s and business_id = b and active),
  mem as (
    -- Une prestation sans membre attitré est faite par toute l'équipe.
    select mb.id from public.members mb
    where mb.business_id = b and mb.active and mb.bookable and (m is null or mb.id = m)
      and (exists (select 1 from public.service_members sm where sm.member_id = mb.id and sm.service_id = s)
           or not exists (select 1 from public.service_members sm where sm.service_id = s))
  ),
  jours as (select g::date as d from generate_series(d1::timestamp, d2::timestamp, interval '1 day') g),
  plages as (
    select mem.id as mid, j.d, h.starts, h.ends
    from mem join public.member_hours h on h.member_id = mem.id
    join jours j on extract(dow from j.d) = h.weekday
  ),
  cands as (
    select p.mid,
           (t at time zone 'Europe/Paris') as st,
           ((t + make_interval(mins => srv.duration_min)) at time zone 'Europe/Paris') as en
    from plages p cross join srv,
    lateral generate_series(p.d + p.starts, p.d + p.ends - make_interval(mins => srv.duration_min), interval '15 minutes') as t
  )
  select c.st, c.mid
  from cands c cross join biz
  where c.st >= now() + make_interval(mins => biz.min_notice_minutes)
    and c.st < ((now() at time zone 'Europe/Paris')::date + biz.booking_days + 1)::timestamp at time zone 'Europe/Paris'
    and not exists (
      select 1 from public.appointments a
      where a.member_id = c.mid and a.status <> 'cancelled' and a.id is distinct from ignorer
        and a.during && tstzrange(c.st, c.en, '[)'))
    and not exists (
      select 1 from public.absences x
      where x.business_id = b and (x.member_id is null or x.member_id = c.mid)
        and tstzrange(x.starts_at, x.ends_at, '[)') && tstzrange(c.st, c.en, '[)'))
  order by 1, 2
$$;

-- Page publique : infos du salon, prestations, équipe, horaires (union des membres).
create or replace function public.salon_public(p_slug text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', b.id, 'slug', b.slug, 'name', b.name, 'trade', b.trade, 'address', b.address,
    'postal_code', b.postal_code, 'city', b.city, 'phone', b.phone, 'photos', to_jsonb(b.photos),
    'socials', b.socials, 'google_review_url', b.google_review_url,
    'booking_days', b.booking_days, 'cancel_notice_minutes', b.cancel_notice_minutes,
    'reservable', public.reservable(b.id),
    'services', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'title', s.title, 'duration_min', s.duration_min,
                     'price_cents', s.price_cents) order by s.position) from public.services s where s.business_id = b.id and s.active), '[]'),
    'members', coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'first_name', m.first_name, 'slug', m.slug,
                     'services', (select coalesce(jsonb_agg(s.id), '[]') from public.services s
                        where s.business_id = b.id and s.active
                          and (exists (select 1 from public.service_members sm where sm.service_id = s.id and sm.member_id = m.id)
                               or not exists (select 1 from public.service_members sm where sm.service_id = s.id))))
                     order by m.position) from public.members m where m.business_id = b.id and m.active and m.bookable), '[]'),
    'hours', coalesce((select jsonb_agg(distinct jsonb_build_object('weekday', h.weekday, 'starts', h.starts, 'ends', h.ends))
                     from public.member_hours h join public.members m on m.id = h.member_id
                     where m.business_id = b.id and m.active and m.bookable), '[]')
  )
  from public.businesses b
  where b.slug = lower(p_slug) and b.status in ('published', 'paused')
$$;

-- Créneaux pour la page publique (max 14 jours par appel).
create or replace function public.disponibilites(p_slug text, p_service uuid, p_member uuid, p_debut date, p_jours int default 7)
returns table (starts_at timestamptz, member_id uuid)
language plpgsql stable security definer set search_path = '' as $$
declare b uuid;
begin
  select id into b from public.businesses where slug = lower(p_slug);
  if b is null or not public.reservable(b) then return; end if;
  return query select * from public.creneaux_libres(b, p_service, p_member, p_debut, p_debut + least(greatest(p_jours, 1), 14) - 1);
end $$;

-- Numéro français ou international → +33612345678. Nul si invalide.
create or replace function public.normaliser_tel(t text) returns text
language sql immutable set search_path = '' as $$
  select case
    when d ~ '^0[1-9][0-9]{8}$' then '+33' || substr(d, 2)
    when d ~ '^33[1-9][0-9]{8}$' then '+' || d
    when d ~ '^00[1-9][0-9]{6,13}$' then '+' || substr(d, 3)
    when t ~ '^\s*\+' and d ~ '^[1-9][0-9]{6,14}$' then '+' || d
    else null end
  from (select regexp_replace(coalesce(t, ''), '[^0-9]', '', 'g') as d) x
$$;

-- Réservation par un client (sans compte). Renvoie le lien personnel de gestion.
create or replace function public.reserver(
  p_slug text, p_service uuid, p_member uuid, p_starts timestamptz,
  p_first_name text, p_last_name text, p_phone text, p_email text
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

  -- Garde-fous anti-robots : 3 rendez-vous à venir max par numéro, 40 réservations web par heure et par salon.
  if (select count(*) from public.appointments a join public.customers c on c.id = a.customer_id
      where a.business_id = biz.id and c.phone = tel and a.status = 'confirmed' and a.starts_at > now()) >= 3 then
    raise exception 'TOO_MANY_BOOKINGS';
  end if;
  if (select count(*) from public.appointments where business_id = biz.id and source = 'web'
      and created_at > now() - interval '1 hour') >= 40 then
    raise exception 'RATE_LIMITED';
  end if;

  -- Le créneau doit être libre ; « peu importe » = le membre le moins chargé ce jour-là.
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

  return jsonb_build_object('token', rdv.manage_token, 'starts_at', rdv.starts_at, 'ends_at', rdv.ends_at,
    'member', (select first_name from public.members where id = mid), 'service', srv.title);
end $$;

-- Rendez-vous vu par le client, depuis son lien personnel.
create or replace function public.rdv_client(p_token text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', a.id, 'status', a.status, 'starts_at', a.starts_at, 'ends_at', a.ends_at,
    'service_id', a.service_id, 'service', a.service_title, 'price_cents', a.price_cents,
    'duration_min', (extract(epoch from (a.ends_at - a.starts_at)) / 60)::int,
    'member_id', a.member_id, 'member', m.first_name,
    'customer', btrim(c.first_name || ' ' || c.last_name), 'email', c.email,
    'modifiable_jusqua', a.starts_at - make_interval(mins => b.cancel_notice_minutes),
    'modifiable', a.status = 'confirmed' and now() < a.starts_at - make_interval(mins => b.cancel_notice_minutes),
    'salon', jsonb_build_object('slug', b.slug, 'name', b.name, 'address', b.address, 'city', b.city, 'phone', b.phone,
       'trade', b.trade, 'google_review_url', b.google_review_url, 'socials', b.socials, 'booking_days', b.booking_days)
  )
  from public.appointments a
  join public.businesses b on b.id = a.business_id
  join public.members m on m.id = a.member_id
  join public.customers c on c.id = a.customer_id
  where a.manage_token = p_token and length(p_token) >= 32
$$;

create or replace function public.annuler_rdv_client(p_token text) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare a public.appointments; b public.businesses;
begin
  select * into a from public.appointments where manage_token = p_token and length(p_token) >= 32;
  if a.id is null then raise exception 'NOT_FOUND'; end if;
  if a.status <> 'confirmed' then raise exception 'NOT_CONFIRMED'; end if;
  select * into b from public.businesses where id = a.business_id;
  if now() >= a.starts_at - make_interval(mins => b.cancel_notice_minutes) then raise exception 'TOO_LATE'; end if;
  update public.appointments set status = 'cancelled', cancelled_at = now() where id = a.id;
  insert into public.audit_log (business_id, action, details) values (a.business_id, 'appointment.cancelled_by_customer', jsonb_build_object('id', a.id));
end $$;

create or replace function public.deplacer_rdv_client(p_token text, p_starts timestamptz, p_member uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare a public.appointments; b public.businesses; mid uuid; jour date := (p_starts at time zone 'Europe/Paris')::date;
begin
  select * into a from public.appointments where manage_token = p_token and length(p_token) >= 32;
  if a.id is null then raise exception 'NOT_FOUND'; end if;
  if a.status <> 'confirmed' then raise exception 'NOT_CONFIRMED'; end if;
  select * into b from public.businesses where id = a.business_id;
  if now() >= a.starts_at - make_interval(mins => b.cancel_notice_minutes) then raise exception 'TOO_LATE'; end if;
  if not public.reservable(b.id) then raise exception 'BOOKING_CLOSED'; end if;
  select c.member_id into mid
  from public.creneaux_libres(b.id, a.service_id, p_member, jour, jour, a.id) c
  where c.starts_at = p_starts
  order by (c.member_id = a.member_id) desc, random()
  limit 1;
  if mid is null then raise exception 'SLOT_TAKEN'; end if;
  begin
    update public.appointments
      set starts_at = p_starts, ends_at = p_starts + (a.ends_at - a.starts_at), member_id = mid
      where id = a.id;
  exception when exclusion_violation then raise exception 'SLOT_TAKEN';
  end;
  insert into public.audit_log (business_id, action, details) values (a.business_id, 'appointment.moved_by_customer', jsonb_build_object('id', a.id, 'from', a.starts_at, 'to', p_starts));
  return public.rdv_client(p_token);
end $$;

revoke all on function public.reservable(uuid), public.creneaux_libres(uuid, uuid, uuid, date, date, uuid) from public, anon, authenticated;
grant execute on function public.salon_public(text), public.disponibilites(text, uuid, uuid, date, int),
  public.reserver(text, uuid, uuid, timestamptz, text, text, text, text),
  public.rdv_client(text), public.annuler_rdv_client(text), public.deplacer_rdv_client(text, timestamptz, uuid)
  to anon, authenticated;

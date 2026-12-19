-- Phase 4 : espace du gérant et des barbiers.
-- Lectures simples via les droits (RLS) ; ici, seulement ce qui demande une règle métier :
-- rendez-vous saisis par l'équipe, horaires du salon et de chacun, équipe et invitations,
-- fichier clients, visites de la page.

-- Un client pris au téléphone n'a pas forcément donné son numéro.
alter table public.customers alter column phone drop not null;

-- Horaires « comme le salon » ou personnalisés.
alter table public.members add column if not exists custom_hours boolean not null default false;

-- Créneaux : l'équipe peut placer un client sans le délai minimum imposé aux clients en ligne.
drop function if exists public.creneaux_libres(uuid, uuid, uuid, date, date, uuid);
create or replace function public.creneaux_libres(b uuid, s uuid, m uuid, d1 date, d2 date,
  ignorer uuid default null, sans_delai boolean default false)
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
  where c.st >= now() + make_interval(mins => case when sans_delai then 0 else biz.min_notice_minutes end)
    and (sans_delai or c.st < ((now() at time zone 'Europe/Paris')::date + biz.booking_days + 1)::timestamp at time zone 'Europe/Paris')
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
revoke all on function public.creneaux_libres(uuid, uuid, uuid, date, date, uuid, boolean) from public, anon, authenticated;

-- Membre de l'utilisateur connecté dans ce salon (nul s'il n'en fait pas partie).
create or replace function public.mon_membre(b uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select id from public.members where business_id = b and user_id = auth.uid() and active
  order by (role = 'owner') desc limit 1
$$;

-- Créneaux libres vus par l'équipe (un barbier ne voit que les siens).
create or replace function public.creneaux_equipe(b uuid, p_service uuid, p_member uuid, p_debut date, p_jours int default 7)
returns table (starts_at timestamptz, member_id uuid)
language plpgsql stable security definer set search_path = '' as $$
declare
  m uuid := p_member;
begin
  if not public.is_member(b) then raise exception 'FORBIDDEN'; end if;
  if not public.is_owner(b) then m := public.mon_membre(b); end if;
  return query select * from public.creneaux_libres(b, p_service, m, p_debut,
    p_debut + least(greatest(coalesce(p_jours, 7), 1), 14) - 1, null, true);
end $$;

-- Rendez-vous ajouté par l'équipe (client au téléphone ou au comptoir).
create or replace function public.ajouter_rdv(
  b uuid, p_service uuid, p_member uuid, p_starts timestamptz,
  p_first_name text, p_last_name text, p_phone text, p_source text default 'phone'
) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  srv public.services;
  jour date := (p_starts at time zone 'Europe/Paris')::date;
  m uuid := p_member;
  mid uuid;
  tel text := nullif(btrim(coalesce(p_phone, '')), '');
  cid uuid;
  rdv public.appointments;
begin
  if not public.is_member(b) then raise exception 'FORBIDDEN'; end if;
  if not public.is_owner(b) then m := public.mon_membre(b); end if;
  select * into srv from public.services where id = p_service and business_id = b and active;
  if srv.id is null then raise exception 'UNKNOWN_SERVICE'; end if;
  if length(btrim(coalesce(p_first_name, ''))) not between 1 and 60 or length(btrim(coalesce(p_last_name, ''))) > 60 then
    raise exception 'INVALID_NAME';
  end if;
  if tel is not null then
    tel := public.normaliser_tel(tel);
    if tel is null then raise exception 'INVALID_PHONE'; end if;
  end if;

  select c.member_id into mid
  from public.creneaux_libres(b, srv.id, m, jour, jour, null, true) c
  where c.starts_at = p_starts
  order by (select count(*) from public.appointments a where a.member_id = c.member_id and a.status <> 'cancelled'
            and (a.starts_at at time zone 'Europe/Paris')::date = jour), random()
  limit 1;
  if mid is null then raise exception 'SLOT_TAKEN'; end if;

  if tel is not null then
    insert into public.customers (business_id, first_name, last_name, phone)
    values (b, btrim(p_first_name), btrim(coalesce(p_last_name, '')), tel)
    on conflict (business_id, phone) do update
      set last_name = case when excluded.last_name <> '' then excluded.last_name else public.customers.last_name end
    returning id into cid;
  else
    insert into public.customers (business_id, first_name, last_name)
    values (b, btrim(p_first_name), btrim(coalesce(p_last_name, '')))
    returning id into cid;
  end if;

  begin
    insert into public.appointments (business_id, member_id, service_id, customer_id, starts_at, ends_at,
                                     service_title, price_cents, source)
    values (b, mid, srv.id, cid, p_starts, p_starts + make_interval(mins => srv.duration_min),
            srv.title, srv.price_cents, case when p_source = 'counter' then 'counter' else 'phone' end)
    returning * into rdv;
  exception when exclusion_violation then
    raise exception 'SLOT_TAKEN';
  end;
  return jsonb_build_object('id', rdv.id, 'starts_at', rdv.starts_at, 'member_id', mid);
end $$;

-- Déplacer un rendez-vous depuis l'agenda (gérant : tout le salon ; barbier : les siens, entre eux seulement).
create or replace function public.deplacer_rdv(p_id uuid, p_starts timestamptz, p_member uuid) returns jsonb
language plpgsql volatile security definer set search_path = '' as $$
declare
  a public.appointments;
  m uuid := p_member;
  mid uuid;
  jour date := (p_starts at time zone 'Europe/Paris')::date;
begin
  select * into a from public.appointments where id = p_id;
  if a.id is null or not (public.is_owner(a.business_id) or public.is_me(a.member_id)) then raise exception 'NOT_FOUND'; end if;
  if a.status <> 'confirmed' then raise exception 'NOT_CONFIRMED'; end if;
  if a.service_id is null then raise exception 'UNKNOWN_SERVICE'; end if;
  if not public.is_owner(a.business_id) then m := a.member_id; end if;
  select c.member_id into mid
  from public.creneaux_libres(a.business_id, a.service_id, m, jour, jour, a.id, true) c
  where c.starts_at = p_starts
  order by (c.member_id = a.member_id) desc
  limit 1;
  if mid is null then raise exception 'SLOT_TAKEN'; end if;
  begin
    update public.appointments
       set starts_at = p_starts, ends_at = p_starts + (a.ends_at - a.starts_at), member_id = mid
     where id = a.id;
  exception when exclusion_violation then
    raise exception 'SLOT_TAKEN';
  end;
  return jsonb_build_object('id', a.id, 'starts_at', p_starts, 'member_id', mid, 'ancien', a.starts_at);
end $$;

-- Horaires du salon : enregistrés dans options.hours et recopiés chez chaque membre « comme le salon ».
-- Format : [{"weekday":2,"starts":"09:00","ends":"12:00"}, …]
create or replace function public.verifier_horaires(h jsonb) returns void
language plpgsql immutable set search_path = '' as $$
declare
  x jsonb;
begin
  if jsonb_typeof(h) <> 'array' or jsonb_array_length(h) > 42 then raise exception 'INVALID_HOURS'; end if;
  for x in select * from jsonb_array_elements(h) loop
    if (x->>'weekday')::int not between 0 and 6 or (x->>'ends')::time <= (x->>'starts')::time then
      raise exception 'INVALID_HOURS';
    end if;
  end loop;
end $$;

create or replace function public.horaires_salon(b uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select options->'hours' from public.businesses where id = b and options ? 'hours'),
    -- Salon créé avant cette version : horaires du premier membre qui prend des clients.
    (select coalesce(jsonb_agg(jsonb_build_object('weekday', h.weekday, 'starts', to_char(h.starts, 'HH24:MI'),
                                                  'ends', to_char(h.ends, 'HH24:MI')) order by h.weekday, h.starts), '[]'::jsonb)
       from public.member_hours h
      where h.member_id = (select id from public.members where business_id = b and active and bookable
                           order by position limit 1)),
    '[]'::jsonb)
$$;

create or replace function public.regler_horaires_salon(b uuid, h jsonb) returns void
language plpgsql volatile security definer set search_path = '' as $$
begin
  if not public.is_owner(b) then raise exception 'FORBIDDEN'; end if;
  perform public.verifier_horaires(h);
  update public.businesses set options = options || jsonb_build_object('hours', h) where id = b;
  delete from public.member_hours where member_id in
    (select id from public.members where business_id = b and not custom_hours);
  insert into public.member_hours (member_id, weekday, starts, ends)
  select mb.id, (x->>'weekday')::smallint, (x->>'starts')::time, (x->>'ends')::time
  from public.members mb cross join jsonb_array_elements(h) x
  where mb.business_id = b and not mb.custom_hours;
end $$;

-- Horaires d'un membre : null = revenir aux horaires du salon.
create or replace function public.regler_horaires_membre(p_member uuid, h jsonb) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  b uuid := public.member_business(p_member);
  src jsonb;
begin
  if b is null or not (public.is_owner(b) or public.is_me(p_member)) then raise exception 'FORBIDDEN'; end if;
  if h is null then src := public.horaires_salon(b); else perform public.verifier_horaires(h); src := h; end if;
  update public.members set custom_hours = (h is not null) where id = p_member;
  delete from public.member_hours where member_id = p_member;
  insert into public.member_hours (member_id, weekday, starts, ends)
  select p_member, (x->>'weekday')::smallint, (x->>'starts')::time, (x->>'ends')::time
  from jsonb_array_elements(src) x;
end $$;

-- Ajouter un barbier : horaires du salon, toutes les prestations.
create or replace function public.ajouter_membre(b uuid, p_first_name text, p_email text) returns uuid
language plpgsql volatile security definer set search_path = '' as $$
declare
  nom text := left(btrim(coalesce(p_first_name, '')), 60);
  mail text := nullif(lower(btrim(coalesce(p_email, ''))), '');
  s text;
  i int := 1;
  mid uuid;
begin
  if not public.is_owner(b) then raise exception 'FORBIDDEN'; end if;
  if length(nom) = 0 then raise exception 'INVALID_NAME'; end if;
  if mail is not null and mail !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'INVALID_EMAIL'; end if;
  if (select count(*) from public.members where business_id = b and active) >= 30 then raise exception 'TOO_MANY_MEMBERS'; end if;
  s := coalesce(nullif(left(public.slugifier(nom), 36), ''), 'membre');
  while exists (select 1 from public.members where business_id = b and slug = s) loop
    i := i + 1;
    s := left(public.slugifier(nom), 36) || '-' || i;
  end loop;
  insert into public.members (business_id, first_name, email, role, slug, position)
  values (b, nom, mail, 'staff', s,
          coalesce((select max(position) + 1 from public.members where business_id = b), 0))
  returning id into mid;
  insert into public.member_hours (member_id, weekday, starts, ends)
  select mid, (x->>'weekday')::smallint, (x->>'starts')::time, (x->>'ends')::time
  from jsonb_array_elements(public.horaires_salon(b)) x;
  insert into public.service_members (service_id, member_id)
  select sv.id, mid from public.services sv
  where sv.business_id = b and exists (select 1 from public.service_members sm where sm.service_id = sv.id);
  insert into public.audit_log (business_id, actor_id, action, details)
  values (b, auth.uid(), 'member.added', jsonb_build_object('member', mid));
  return mid;
end $$;

-- Retirer un barbier (gardé en base pour l'historique).
create or replace function public.retirer_membre(p_member uuid) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  mb public.members;
begin
  select * into mb from public.members where id = p_member;
  if mb.id is null or not public.is_owner(mb.business_id) then raise exception 'FORBIDDEN'; end if;
  if mb.role = 'owner' then raise exception 'LAST_OWNER'; end if;
  if exists (select 1 from public.appointments where member_id = p_member and status = 'confirmed' and starts_at > now()) then
    raise exception 'HAS_UPCOMING';
  end if;
  update public.members set active = false, user_id = null, invite_status = 'none' where id = p_member;
  delete from public.invitations where member_id = p_member and accepted_at is null;
  insert into public.audit_log (business_id, actor_id, action, details)
  values (mb.business_id, auth.uid(), 'member.removed', jsonb_build_object('member', p_member));
end $$;

-- Invitation : renvoie le jeton en clair (envoyé par e-mail), seule son empreinte est gardée.
create or replace function public.inviter_membre(p_member uuid, p_email text default null) returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  mb public.members;
  mail text;
  jeton text := encode(extensions.gen_random_bytes(24), 'hex');
begin
  select * into mb from public.members where id = p_member and active;
  if mb.id is null or not public.is_owner(mb.business_id) then raise exception 'FORBIDDEN'; end if;
  if mb.user_id is not null then raise exception 'ALREADY_JOINED'; end if;
  mail := coalesce(nullif(lower(btrim(coalesce(p_email, ''))), ''), mb.email);
  if mail is null or mail !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'INVALID_EMAIL'; end if;
  if (select count(*) from public.invitations i join public.members m on m.id = i.member_id
      where m.business_id = mb.business_id and i.created_at > now() - interval '1 day') >= 30 then
    raise exception 'RATE_LIMITED';
  end if;
  delete from public.invitations where member_id = p_member and accepted_at is null;
  insert into public.invitations (member_id, email, token_hash)
  values (p_member, mail, encode(extensions.digest(jeton, 'sha256'), 'hex'));
  update public.members set email = mail, invite_status = 'sent' where id = p_member;
  return jeton;
end $$;

-- Ce que voit la personne invitée avant de se connecter.
create or replace function public.invitation_info(p_token text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'salon', b.name, 'slug', b.slug, 'prenom', m.first_name, 'email', i.email,
    'gerant', (select first_name from public.members o where o.business_id = b.id and o.role = 'owner' and o.active
               order by o.position limit 1),
    'valide', i.accepted_at is null and i.expires_at > now() and m.active and m.user_id is null)
  from public.invitations i
  join public.members m on m.id = i.member_id
  join public.businesses b on b.id = m.business_id
  where i.token_hash = encode(extensions.digest(coalesce(p_token, ''), 'sha256'), 'hex') and length(p_token) >= 32
$$;

create or replace function public.accepter_invitation(p_token text) returns uuid
language plpgsql volatile security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  inv public.invitations;
  mb public.members;
begin
  if uid is null then raise exception 'NOT_AUTHENTICATED'; end if;
  select * into inv from public.invitations
  where token_hash = encode(extensions.digest(coalesce(p_token, ''), 'sha256'), 'hex') and length(p_token) >= 32;
  if inv.id is null then raise exception 'INVALID_INVITE'; end if;
  select * into mb from public.members where id = inv.member_id;
  if mb.user_id = uid then return mb.business_id; end if;
  if inv.accepted_at is not null or mb.user_id is not null or not mb.active then raise exception 'INVALID_INVITE'; end if;
  if inv.expires_at < now() then raise exception 'EXPIRED_INVITE'; end if;
  if exists (select 1 from public.members where business_id = mb.business_id and user_id = uid) then
    raise exception 'ALREADY_MEMBER';
  end if;
  update public.members set user_id = uid, invite_status = 'accepted' where id = mb.id;
  update public.invitations set accepted_at = now() where id = inv.id;
  insert into public.audit_log (business_id, actor_id, action, details)
  values (mb.business_id, uid, 'member.joined', jsonb_build_object('member', mb.id));
  return mb.business_id;
end $$;

-- Fichier clients du gérant : visites, absences, dernier et prochain passage.
create or replace function public.clients_salon(b uuid) returns table (
  id uuid, first_name text, last_name text, phone text, email text, note text,
  visites bigint, absences bigint, dernier timestamptz, prochain timestamptz, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_owner(b) then raise exception 'FORBIDDEN'; end if;
  return query
  select c.id, c.first_name, c.last_name, c.phone, c.email, c.note,
         count(*) filter (where a.status = 'done' or (a.status = 'confirmed' and a.ends_at < now())),
         count(*) filter (where a.status = 'no_show'),
         max(a.starts_at) filter (where a.status <> 'cancelled' and a.starts_at < now()),
         min(a.starts_at) filter (where a.status = 'confirmed' and a.starts_at >= now()),
         c.created_at
  from public.customers c
  left join public.appointments a on a.customer_id = c.id
  where c.business_id = b
  group by c.id
  order by max(a.starts_at) desc nulls last;
end $$;

-- Historique d'un client vu depuis une fiche rendez-vous.
create or replace function public.historique_client(p_customer uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'venues', count(*) filter (where a.status = 'done' or (a.status = 'confirmed' and a.ends_at < now())),
    'absences', count(*) filter (where a.status = 'no_show'))
  from public.customers c
  left join public.appointments a on a.customer_id = c.id
  where c.id = p_customer
    and (public.is_owner(c.business_id)
         or exists (select 1 from public.appointments x where x.customer_id = c.id and public.is_me(x.member_id)))
  group by c.id
$$;

-- Visites de la page publique (une ligne par jour et par lien).
create or replace function public.compter_vue(p_slug text, p_membre text default null) returns void
language plpgsql volatile security definer set search_path = '' as $$
declare
  b uuid;
  m uuid;
  d date := (now() at time zone 'Europe/Paris')::date;
begin
  select id into b from public.businesses where slug = lower(p_slug) and status in ('published', 'paused');
  if b is null then return; end if;
  if p_membre is not null then
    select id into m from public.members where business_id = b and slug = lower(p_membre) and active;
  end if;
  update public.page_views set views = views + 1
   where business_id = b and member_id is not distinct from m and day = d;
  if not found then
    insert into public.page_views (business_id, member_id, day, views) values (b, m, d, 1);
  end if;
end $$;

revoke all on function public.mon_membre(uuid), public.creneaux_equipe(uuid, uuid, uuid, date, int),
  public.ajouter_rdv(uuid, uuid, uuid, timestamptz, text, text, text, text),
  public.deplacer_rdv(uuid, timestamptz, uuid), public.verifier_horaires(jsonb), public.horaires_salon(uuid),
  public.regler_horaires_salon(uuid, jsonb), public.regler_horaires_membre(uuid, jsonb),
  public.ajouter_membre(uuid, text, text), public.retirer_membre(uuid), public.inviter_membre(uuid, text),
  public.invitation_info(text), public.accepter_invitation(text), public.clients_salon(uuid),
  public.historique_client(uuid), public.compter_vue(text, text) from public, anon;
grant execute on function public.mon_membre(uuid), public.creneaux_equipe(uuid, uuid, uuid, date, int),
  public.ajouter_rdv(uuid, uuid, uuid, timestamptz, text, text, text, text),
  public.deplacer_rdv(uuid, timestamptz, uuid), public.horaires_salon(uuid),
  public.regler_horaires_salon(uuid, jsonb), public.regler_horaires_membre(uuid, jsonb),
  public.ajouter_membre(uuid, text, text), public.retirer_membre(uuid), public.inviter_membre(uuid, text),
  public.accepter_invitation(text), public.clients_salon(uuid), public.historique_client(uuid) to authenticated;
grant execute on function public.invitation_info(text), public.compter_vue(text, text) to anon, authenticated;

-- Photos du salon : dossier <id du salon>/ dans le bucket public « photos », écrit par le gérant seulement.
do $$
begin
  if exists (select 1 from pg_namespace where nspname = 'storage') then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('photos', 'photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
    on conflict (id) do nothing;
    execute $p$
      create policy photos_owner_insert on storage.objects for insert to authenticated
      with check (bucket_id = 'photos' and public.is_owner(((storage.foldername(name))[1])::uuid))
    $p$;
    execute $p$
      create policy photos_owner_delete on storage.objects for delete to authenticated
      using (bucket_id = 'photos' and public.is_owner(((storage.foldername(name))[1])::uuid))
    $p$;
  end if;
end $$;

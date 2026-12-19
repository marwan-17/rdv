-- Phase 2 : inscription du gérant.
-- Le gérant connecté crée son salon en une seule fois (fonction serveur), puis le publie.
-- Les écritures passent par ces fonctions : le client ne peut ni se lier à un membre
-- ni se donner le rôle « owner » directement (voir guard_member_insert).

-- Adresse web lisible à partir d'un nom : « Maison Fade » → « maison-fade ».
create or replace function public.slugifier(t text) returns text
language sql immutable set search_path = '' as $$
  select trim(both '-' from regexp_replace(
    translate(replace(replace(lower(coalesce(t, '')), 'œ', 'oe'), 'æ', 'ae'),
      'àáâãäåçèéêëìíîïñòóôõöùúûüýÿ',
      'aaaaaaceeeeiiiinooooouuuuyy'),
    '[^a-z0-9]+', '-', 'g'))
$$;

-- Première adresse libre : maison-fade, maison-fade-lyon, maison-fade-2…
create or replace function public.slug_libre(nom text, ville text) returns text
language plpgsql stable security definer set search_path = '' as $$
declare
  base text := left(public.slugifier(nom), 50);
  essai text;
  n int := 2;
begin
  if length(base) < 3 then base := 'salon'; end if;
  base := trim(both '-' from base);
  essai := base;
  if not exists (select 1 from public.businesses where slug = essai) then return essai; end if;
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

-- Crée le salon complet du gérant connecté.
-- p = {
--   "trade": "barbier", "name": "…", "address": "…", "postal_code": "…", "city": "…", "phone": "…",
--   "google_place_id": "…" | null,
--   "hours": [{"weekday":2,"starts":"09:00","ends":"12:00"}, …],
--   "services": [{"title":"Coupe homme","duration_min":30,"price_cents":2000}, …],
--   "team": [{"first_name":"Karim","me":true}, {"first_name":"Yanis"}],
--   "alerts": {"email": true}
-- }
create or replace function public.creer_salon(p jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  mail text;
  b_id uuid;
  b_slug text;
  m jsonb;
  m_id uuid;
  m_slug text;
  owner_id uuid;
  ids uuid[] := '{}';
  s jsonb;
  s_id uuid;
  h jsonb;
  pos int := 0;
  nom text := btrim(coalesce(p->>'name', ''));
begin
  if uid is null then raise exception 'NOT_AUTHENTICATED'; end if;
  if exists (select 1 from public.members where user_id = uid and role = 'owner' and active) then
    raise exception 'ALREADY_OWNER';
  end if;
  if length(nom) not between 2 and 80 then raise exception 'INVALID_NAME'; end if;
  if jsonb_array_length(coalesce(p->'services', '[]')) = 0 then raise exception 'NO_SERVICE'; end if;
  if jsonb_array_length(coalesce(p->'hours', '[]')) = 0 then raise exception 'NO_HOURS'; end if;

  select email into mail from auth.users where id = uid;
  b_slug := public.slug_libre(nom, p->>'city');

  insert into public.businesses (slug, name, trade, address, postal_code, city, phone, email,
                                 google_place_id, options, created_by)
  values (b_slug, nom, coalesce(nullif(p->>'trade', ''), 'barbier'),
          btrim(coalesce(p->>'address', '')), btrim(coalesce(p->>'postal_code', '')),
          btrim(coalesce(p->>'city', '')), regexp_replace(coalesce(p->>'phone', ''), '[^0-9+]', '', 'g'),
          coalesce(mail, ''), nullif(p->>'google_place_id', ''),
          jsonb_build_object('alerts', coalesce(p->'alerts', '{"email":true}'::jsonb)), uid)
  returning id into b_id;

  -- Équipe : le gérant d'abord (même s'il ne coupe pas, il reste propriétaire).
  for m in select * from jsonb_array_elements(coalesce(p->'team', '[]'::jsonb)) loop
    if length(btrim(coalesce(m->>'first_name', ''))) = 0 then continue; end if;
    m_slug := left(public.slugifier(m->>'first_name'), 40);
    if m_slug = '' then m_slug := 'membre'; end if;
    if exists (select 1 from public.members where business_id = b_id and slug = m_slug) then
      m_slug := left(m_slug, 36) || '-' || (pos + 1);
    end if;
    insert into public.members (business_id, user_id, first_name, email, role, slug, invite_status, bookable, position)
    values (b_id,
            case when (m->>'me')::boolean is true and owner_id is null then uid end,
            left(btrim(m->>'first_name'), 60),
            case when (m->>'me')::boolean is true and owner_id is null then mail else nullif(btrim(coalesce(m->>'email', '')), '') end,
            case when (m->>'me')::boolean is true and owner_id is null then 'owner' else 'staff' end,
            m_slug,
            case when (m->>'me')::boolean is true and owner_id is null then 'accepted' else 'none' end,
            coalesce((m->>'bookable')::boolean, true),
            pos)
    returning id into m_id;
    if (m->>'me')::boolean is true and owner_id is null then owner_id := m_id; end if;
    ids := ids || m_id;
    pos := pos + 1;
  end loop;

  -- Pas de « moi » dans la liste : on crée quand même le gérant, sans agenda.
  if owner_id is null then
    insert into public.members (business_id, user_id, first_name, email, role, slug, invite_status, bookable, position)
    values (b_id, uid, coalesce(nullif(split_part(coalesce(mail, ''), '@', 1), ''), 'Gérant'), mail,
            'owner', 'gerant', 'accepted', false, pos)
    returning id into owner_id;
  end if;

  -- Horaires du salon recopiés pour chaque membre qui prend des clients.
  for h in select * from jsonb_array_elements(p->'hours') loop
    insert into public.member_hours (member_id, weekday, starts, ends)
    select mid, (h->>'weekday')::smallint, (h->>'starts')::time, (h->>'ends')::time
    from unnest(ids) as mid;
  end loop;

  pos := 0;
  for s in select * from jsonb_array_elements(p->'services') loop
    insert into public.services (business_id, title, duration_min, price_cents, position)
    values (b_id, left(btrim(s->>'title'), 80), (s->>'duration_min')::int,
            nullif(s->>'price_cents', '')::int, pos)
    returning id into s_id;
    insert into public.service_members (service_id, member_id) select s_id, mid from unnest(ids) as mid;
    pos := pos + 1;
  end loop;

  insert into public.billing (business_id) values (b_id) on conflict do nothing;
  insert into public.audit_log (business_id, actor_id, action, details)
  values (b_id, uid, 'business.created', jsonb_build_object('slug', b_slug));

  return jsonb_build_object('id', b_id, 'slug', b_slug);
end $$;

-- Publication : le salon devient visible par les clients.
-- (Phase abonnement : la publication exigera un abonnement actif.)
create or replace function public.publier_salon(b uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_owner(b) then raise exception 'FORBIDDEN'; end if;
  update public.businesses set status = 'published' where id = b;
  insert into public.audit_log (business_id, actor_id, action) values (b, auth.uid(), 'business.published');
end $$;

revoke all on function public.slug_libre(text, text), public.creer_salon(jsonb), public.publier_salon(uuid) from public, anon;
grant execute on function public.creer_salon(jsonb), public.publier_salon(uuid) to authenticated;

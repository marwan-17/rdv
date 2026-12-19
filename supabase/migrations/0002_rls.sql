-- =====================================================================
-- Droits d'accès (RLS)
--
--   owner  (gérant)  : tout son établissement
--   staff  (barbier) : ses rendez-vous, ses horaires, ses absences,
--                      les infos de l'établissement en lecture
--   admin  (marwan)  : lecture et modification de tout
--   anonyme          : rien en direct (fonctions publiques en phase 2)
--
-- Les fonctions d'aide sont security definer pour lire members sans
-- reboucler sur les règles de members elles-mêmes.
-- =====================================================================

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins a where a.user_id = (select auth.uid()));
$$;

-- Rôle de l'utilisateur connecté dans un établissement : 'owner', 'staff' ou null.
create or replace function public.business_role(b uuid) returns text
language sql stable security definer set search_path = '' as $$
  select case
    when bool_or(m.role = 'owner') then 'owner'
    when count(*) > 0 then 'staff'
  end
  from public.members m
  where m.business_id = b and m.user_id = (select auth.uid()) and m.active;
$$;

create or replace function public.is_owner(b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_admin() or coalesce(public.business_role(b) = 'owner', false);
$$;

create or replace function public.is_member(b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_admin() or public.business_role(b) is not null;
$$;

-- Le membre (id) correspond-il à l'utilisateur connecté ?
create or replace function public.is_me(mid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.members m
    where m.id = mid and m.user_id = (select auth.uid()) and m.active
  );
$$;

create or replace function public.member_business(mid uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select m.business_id from public.members m where m.id = mid;
$$;

revoke all on function public.is_admin(), public.business_role(uuid), public.is_owner(uuid),
  public.is_member(uuid), public.is_me(uuid), public.member_business(uuid) from public, anon;
grant execute on function public.is_admin(), public.business_role(uuid), public.is_owner(uuid),
  public.is_member(uuid), public.is_me(uuid), public.member_business(uuid) to authenticated;

-- Aucune table n'est accessible au rôle anonyme.
revoke all on all tables in schema public from anon;
alter default privileges in schema public revoke all on tables from anon;

alter table public.businesses enable row level security;
alter table public.members enable row level security;
alter table public.member_hours enable row level security;
alter table public.absences enable row level security;
alter table public.services enable row level security;
alter table public.service_members enable row level security;
alter table public.customers enable row level security;
alter table public.appointments enable row level security;
alter table public.invitations enable row level security;
alter table public.page_views enable row level security;
alter table public.billing enable row level security;
alter table public.admins enable row level security;
alter table public.audit_log enable row level security;

-- ---------- businesses ----------
create policy businesses_select on public.businesses for select to authenticated
  using (public.is_member(id));
create policy businesses_update on public.businesses for update to authenticated
  using (public.is_owner(id)) with check (public.is_owner(id));
-- Création : passe par la fonction create_business (inscription, phase 3).

-- ---------- members ----------
create policy members_select on public.members for select to authenticated
  using (public.is_member(business_id));
create policy members_insert on public.members for insert to authenticated
  with check (public.is_owner(business_id));
create policy members_update on public.members for update to authenticated
  using (public.is_owner(business_id)) with check (public.is_owner(business_id));
create policy members_delete on public.members for delete to authenticated
  using (public.is_owner(business_id) and role <> 'owner');

-- ---------- member_hours ----------
create policy member_hours_select on public.member_hours for select to authenticated
  using (public.is_member(public.member_business(member_id)));
create policy member_hours_write on public.member_hours for all to authenticated
  using (public.is_owner(public.member_business(member_id)) or public.is_me(member_id))
  with check (public.is_owner(public.member_business(member_id)) or public.is_me(member_id));

-- ---------- absences ----------
create policy absences_select on public.absences for select to authenticated
  using (public.is_member(business_id));
create policy absences_write on public.absences for all to authenticated
  using (public.is_owner(business_id) or (member_id is not null and public.is_me(member_id)))
  with check (public.is_owner(business_id) or (member_id is not null and public.is_me(member_id)));

-- ---------- services ----------
create policy services_select on public.services for select to authenticated
  using (public.is_member(business_id));
create policy services_write on public.services for all to authenticated
  using (public.is_owner(business_id)) with check (public.is_owner(business_id));

create policy service_members_select on public.service_members for select to authenticated
  using (public.is_member(public.member_business(member_id)));
create policy service_members_write on public.service_members for all to authenticated
  using (public.is_owner(public.member_business(member_id)))
  with check (
    public.is_owner(public.member_business(member_id))
    and exists (select 1 from public.services s
                where s.id = service_id and s.business_id = public.member_business(member_id))
  );

-- ---------- customers ----------
-- Le gérant voit tout le fichier ; un barbier voit seulement les clients de ses rendez-vous.
create policy customers_owner on public.customers for all to authenticated
  using (public.is_owner(business_id)) with check (public.is_owner(business_id));
create policy customers_staff_select on public.customers for select to authenticated
  using (exists (
    select 1 from public.appointments a
    where a.customer_id = customers.id and public.is_me(a.member_id)
  ));

-- ---------- appointments ----------
create policy appointments_owner on public.appointments for all to authenticated
  using (public.is_owner(business_id)) with check (public.is_owner(business_id));
create policy appointments_staff_select on public.appointments for select to authenticated
  using (public.is_me(member_id));
-- Le barbier peut marquer Venu / Absent / annulé sur ses propres rendez-vous.
create policy appointments_staff_update on public.appointments for update to authenticated
  using (public.is_me(member_id)) with check (public.is_me(member_id));

-- ---------- invitations ----------
create policy invitations_owner on public.invitations for all to authenticated
  using (public.is_owner(public.member_business(member_id)))
  with check (public.is_owner(public.member_business(member_id)));

-- ---------- page_views ----------
create policy page_views_select on public.page_views for select to authenticated
  using (public.is_owner(business_id) or (member_id is not null and public.is_me(member_id)));

-- ---------- billing (lecture gérant, écriture serveur uniquement) ----------
create policy billing_select on public.billing for select to authenticated
  using (public.is_owner(business_id));

-- ---------- admins ----------
create policy admins_select on public.admins for select to authenticated
  using (user_id = (select auth.uid()));

-- ---------- audit_log (lecture admin, écriture par les fonctions serveur) ----------
create policy audit_log_select on public.audit_log for select to authenticated
  using (public.is_admin());

-- Le barbier ne peut modifier que le statut et les notes de ses rendez-vous,
-- pas les changer de membre, de client ou d'horaire (le gérant le peut).
create or replace function public.guard_staff_appointment_update() returns trigger
language plpgsql set search_path = '' as $$
begin
  -- current_user = 'authenticated' : appel direct depuis l'appli (pas depuis une fonction serveur).
  if current_user = 'authenticated' and not public.is_owner(old.business_id) then
    if new.member_id is distinct from old.member_id
       or new.customer_id is distinct from old.customer_id
       or new.business_id is distinct from old.business_id
       or new.starts_at is distinct from old.starts_at
       or new.ends_at is distinct from old.ends_at
       or new.price_cents is distinct from old.price_cents then
      raise exception 'STAFF_CANNOT_CHANGE_APPOINTMENT';
    end if;
  end if;
  return new;
end $$;

create trigger appointments_guard_staff before update on public.appointments
for each row execute function public.guard_staff_appointment_update();

-- Membres : on ne change pas d'établissement, on garde toujours un owner, et le lien
-- vers un compte (user_id) ne se fait que par l'acceptation d'une invitation (fonction serveur).
create or replace function public.guard_member_update() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user = 'authenticated' and not public.is_admin()
     and new.user_id is distinct from old.user_id then
    raise exception 'MEMBER_USER_LINK_FORBIDDEN';
  end if;
  if new.business_id is distinct from old.business_id then
    raise exception 'MEMBER_BUSINESS_IMMUTABLE';
  end if;
  if old.role = 'owner' and new.role <> 'owner' and not exists (
    select 1 from public.members m
    where m.business_id = old.business_id and m.role = 'owner' and m.id <> old.id and m.active) then
    raise exception 'LAST_OWNER';
  end if;
  return new;
end $$;

create trigger members_guard before update on public.members
for each row execute function public.guard_member_update();

create or replace function public.guard_member_insert() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user = 'authenticated' and not public.is_admin() then
    if new.user_id is not null then
      raise exception 'MEMBER_USER_LINK_FORBIDDEN';
    end if;
    if new.role = 'owner' then
      raise exception 'OWNER_ONLY_AT_CREATION';
    end if;
  end if;
  return new;
end $$;

create trigger members_guard_insert before insert on public.members
for each row execute function public.guard_member_insert();

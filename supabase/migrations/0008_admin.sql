-- Phase 7 : tableau de bord admin et journal des modifications faites « à la place » d'un gérant.

-- Vue d'ensemble des salons (admin seulement).
create or replace function public.admin_salons() returns table (
  id uuid, slug text, name text, city text, trade text, status text, created_at timestamptz,
  gerant text, gerant_email text, membres int, rdv_30j int, rdv_a_venir int, clients int,
  abonnement text, plan text, etat text, past_due_since timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;
  return query
  select b.id, b.slug, b.name, b.city, b.trade, b.status, b.created_at,
    (select m.first_name from public.members m where m.business_id = b.id and m.role = 'owner' and m.active limit 1),
    (select m.email from public.members m where m.business_id = b.id and m.role = 'owner' and m.active limit 1),
    (select count(*)::int from public.members m where m.business_id = b.id and m.active),
    (select count(*)::int from public.appointments a where a.business_id = b.id and a.created_at > now() - interval '30 days'),
    (select count(*)::int from public.appointments a where a.business_id = b.id and a.status = 'confirmed' and a.starts_at > now()),
    (select count(*)::int from public.customers c where c.business_id = b.id),
    coalesce(bi.status, 'none'), bi.plan, public.etat_abonnement(b.id), bi.past_due_since
  from public.businesses b
  left join public.billing bi on bi.business_id = b.id
  order by b.created_at desc;
end $$;

-- Exonérer (ou non) un salon : pilotes, partenaires.
create or replace function public.admin_offrir(b uuid, offert boolean) returns void
language plpgsql volatile security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'FORBIDDEN'; end if;
  insert into public.billing (business_id, status) values (b, case when offert then 'offert' else 'none' end)
  on conflict (business_id) do update set status = case when offert then 'offert'
    when public.billing.stripe_subscription_id is not null then 'active' else 'none' end, updated_at = now();
  insert into public.audit_log (business_id, actor_id, action, details)
  values (b, auth.uid(), case when offert then 'admin.offert' else 'admin.offert_retire' end, '{}');
end $$;

-- Journal : toute modification faite par un admin dans un salon dont il n'est pas membre.
create or replace function public.journal_admin() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  ligne jsonb := to_jsonb(coalesce(new, old));
  b uuid := coalesce((ligne->>'business_id')::uuid,
                     case when tg_table_name = 'businesses' then (ligne->>'id')::uuid end,
                     public.member_business((ligne->>'member_id')::uuid));
begin
  if auth.uid() is not null and public.is_admin() and b is not null
     and not exists (select 1 from public.members m where m.business_id = b and m.user_id = auth.uid()) then
    insert into public.audit_log (business_id, actor_id, action, details)
    values (b, auth.uid(), 'admin.' || tg_table_name || '.' || lower(tg_op),
            jsonb_build_object('id', ligne->>'id', 'titre', coalesce(ligne->>'name', ligne->>'title', ligne->>'first_name', ligne->>'service_title', ligne->>'reason')));
  end if;
  return coalesce(new, old);
end $$;

do $$
declare t text;
begin
  foreach t in array array['businesses', 'members', 'member_hours', 'services', 'absences', 'appointments'] loop
    execute format('drop trigger if exists %I on public.%I', t || '_journal_admin', t);
    execute format('create trigger %I after insert or update or delete on public.%I for each row execute function public.journal_admin()', t || '_journal_admin', t);
  end loop;
end $$;

-- Modifications admin pas encore signalées au gérant.
alter table public.audit_log add column if not exists signale boolean not null default false;

revoke all on function public.admin_salons(), public.admin_offrir(uuid, boolean), public.journal_admin() from public, anon;
grant execute on function public.admin_salons(), public.admin_offrir(uuid, boolean) to authenticated;

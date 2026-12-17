-- Fichier clients : montant dépensé et barbier habituel (maquette v7, écran Clients sur ordinateur).
drop function if exists public.clients_salon(uuid);
create function public.clients_salon(b uuid) returns table (
  id uuid, first_name text, last_name text, phone text, email text, note text,
  visites bigint, absences bigint, dernier timestamptz, prochain timestamptz, created_at timestamptz,
  depense_cents bigint, barbier text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_owner(b) then raise exception 'FORBIDDEN'; end if;
  return query
  select c.id, c.first_name, c.last_name, c.phone, c.email, c.note,
         count(*) filter (where a.status = 'done' or (a.status = 'confirmed' and a.ends_at < now())),
         count(*) filter (where a.status = 'no_show'),
         max(a.starts_at) filter (where a.status <> 'cancelled' and a.starts_at < now()),
         min(a.starts_at) filter (where a.status = 'confirmed' and a.starts_at >= now()),
         c.created_at,
         coalesce(sum(a.price_cents) filter (where a.status = 'done' or (a.status = 'confirmed' and a.ends_at < now())), 0)::bigint,
         (select m.first_name from public.appointments x join public.members m on m.id = x.member_id
           where x.customer_id = c.id and x.status <> 'cancelled'
           group by m.first_name order by count(*) desc, max(x.starts_at) desc limit 1)
  from public.customers c
  left join public.appointments a on a.customer_id = c.id
  where c.business_id = b
  group by c.id
  order by max(a.starts_at) desc nulls last;
end $$;
revoke all on function public.clients_salon(uuid) from public, anon;
grant execute on function public.clients_salon(uuid) to authenticated;

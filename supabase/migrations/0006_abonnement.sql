-- Phase 5 : abonnement Stripe et règles d'impayé.
-- « offert » = salon exonéré par l'admin (pilotes, tests). « none » = jamais payé.
alter table public.billing drop constraint if exists billing_status_check;
alter table public.billing add constraint billing_status_check
  check (status in ('none','active','trialing','past_due','unpaid','canceled','incomplete','incomplete_expired','paused','offert'));

-- État vu par l'appli :
--  ok        : abonnement payé (ou offert)
--  relance   : paiement en échec depuis moins de 7 jours, tout marche encore
--  ferme     : réservation en ligne fermée (impayé de 7 à 30 jours, ou jamais payé)
--  hors_ligne: page retirée (impayé depuis plus de 30 jours, ou abonnement résilié)
create or replace function public.etat_abonnement(b uuid) returns text
language sql stable security definer set search_path = '' as $$
  select case
    when bi.status in ('active', 'trialing', 'offert') then 'ok'
    when bi.status in ('past_due', 'unpaid') and coalesce(bi.past_due_since, now()) > now() - interval '7 days' then 'relance'
    when bi.status in ('past_due', 'unpaid') and bi.past_due_since > now() - interval '30 days' then 'ferme'
    when bi.status in ('past_due', 'unpaid', 'canceled', 'incomplete_expired') then 'hors_ligne'
    else 'ferme'
  end
  from (select b as id) x
  left join public.billing bi on bi.business_id = x.id
$$;

create or replace function public.reservable(b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.businesses where id = b and status = 'published')
     and public.etat_abonnement(b) in ('ok', 'relance')
$$;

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
    and public.etat_abonnement(b.id) <> 'hors_ligne'
$$;

-- Nombre de membres qui comptent pour l'offre (ceux qui prennent des clients, au moins 1).
create or replace function public.nb_membres_factures(b uuid) returns int
language sql stable security definer set search_path = '' as $$
  select greatest(1, count(*)::int) from public.members where business_id = b and active and bookable
$$;

revoke all on function public.etat_abonnement(uuid), public.reservable(uuid), public.nb_membres_factures(uuid) from public, anon;
grant execute on function public.etat_abonnement(uuid), public.nb_membres_factures(uuid) to authenticated;
revoke all on function public.reservable(uuid) from authenticated;

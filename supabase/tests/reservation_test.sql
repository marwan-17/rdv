-- Tests de la réservation client (créneaux, réservation, lien personnel). Transaction annulée à la fin.
begin;

-- Salon de test isolé : ouvert tous les jours 9:00-12:00, un barbier, une coupe de 30 min, préavis 0.
insert into public.businesses (id, slug, name, status, min_notice_minutes, booking_days, cancel_notice_minutes) values
  ('50000000-0000-0000-0000-000000000001', 'test-resa', 'Test Résa', 'published', 0, 30, 120),
  ('50000000-0000-0000-0000-000000000002', 'test-brouillon', 'Brouillon', 'draft', 0, 30, 120);
insert into public.members (id, business_id, first_name, role, slug) values
  ('51000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000001', 'Karim', 'owner', 'karim'),
  ('51000000-0000-0000-0000-000000000002', '50000000-0000-0000-0000-000000000001', 'Yanis', 'staff', 'yanis');
insert into public.member_hours (member_id, weekday, starts, ends)
select m, d, '09:00', '12:00' from unnest(array['51000000-0000-0000-0000-000000000001','51000000-0000-0000-0000-000000000002']::uuid[]) m, generate_series(0, 6) d;
insert into public.billing (business_id, status) select id, 'offert' from public.businesses where slug in ('test-resa', 'test-brouillon', 'test-espace');
insert into public.services (id, business_id, title, duration_min, price_cents) values
  ('52000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000001', 'Coupe', 30, 2000);

create temp table jour_test on commit drop as select ((now() at time zone 'Europe/Paris')::date + 3) as jt;
grant select on jour_test to anon;

-- Clients déjà connus du salon (un RDV passé) : ils réservent sans code e-mail (0010).
insert into public.customers (id, business_id, first_name, phone) values
  ('53000000-0000-0000-0000-000000000001', '50000000-0000-0000-0000-000000000001', 'Camille', '+33612345678'),
  ('53000000-0000-0000-0000-000000000002', '50000000-0000-0000-0000-000000000001', 'Bob', '+33699999999'),
  ('53000000-0000-0000-0000-000000000003', '50000000-0000-0000-0000-000000000001', 'Zoé', '+33688888888');
insert into public.appointments (business_id, member_id, service_id, customer_id, starts_at, ends_at, service_title, status)
select '50000000-0000-0000-0000-000000000001', '51000000-0000-0000-0000-000000000001', '52000000-0000-0000-0000-000000000001', c,
  now() - interval '30 days' + (n * interval '1 hour'), now() - interval '30 days' + (n * interval '1 hour') + interval '30 minutes', 'Coupe', 'done'
from unnest(array['53000000-0000-0000-0000-000000000001','53000000-0000-0000-0000-000000000002','53000000-0000-0000-0000-000000000003']::uuid[]) with ordinality as x(c, n);

set local role anon;

do $$
declare d date := (select jt from jour_test); n int; t timestamptz := ((select jt from jour_test) + time '09:00') at time zone 'Europe/Paris';
begin
  -- Page publique
  assert (public.salon_public('test-resa')->>'name') = 'Test Résa';
  assert public.salon_public('test-brouillon') is null, 'brouillon visible';
  -- 9:00 → 11:30 par pas de 15 min = 11 créneaux par membre
  select count(*) into n from public.disponibilites('test-resa', '52000000-0000-0000-0000-000000000001', '51000000-0000-0000-0000-000000000001', d, 1);
  assert n = 11, n;
  select count(*) into n from public.disponibilites('test-resa', '52000000-0000-0000-0000-000000000001', null, d, 1);
  assert n = 22, n;
  -- Brouillon : aucun créneau
  select count(*) into n from public.disponibilites('test-brouillon', '52000000-0000-0000-0000-000000000001', null, d, 1);
  assert n = 0;
  assert public.normaliser_tel('06 12 34 56 78') = '+33612345678';
  assert public.normaliser_tel('+44 20 7946 0958') = '+442079460958';
  assert public.normaliser_tel('12') is null;
end $$;

-- Réserver 9:00 avec Karim
create temp table r1 on commit drop as
select public.reserver('test-resa', '52000000-0000-0000-0000-000000000001', '51000000-0000-0000-0000-000000000001',
  ((select jt from jour_test) + time '09:00') at time zone 'Europe/Paris', 'Camille', 'Durand', '06 12 34 56 78', 'camille@exemple.fr') as res;

do $$
declare d date := (select jt from jour_test); n int; t timestamptz := ((select jt from jour_test) + time '09:00') at time zone 'Europe/Paris';
begin
  assert (select res->>'member' from r1) = 'Karim';
  -- 9:00 Karim n'est plus libre, ni 8:45-9:15 qui chevauchent (9:00 et 9:15 restent pour Yanis)
  select count(*) into n from public.disponibilites('test-resa', '52000000-0000-0000-0000-000000000001', '51000000-0000-0000-0000-000000000001', d, 1);
  assert n = 9, n; -- 9:00 et 9:15 retirés (9:15 chevauche 9:00-9:30)
  -- Même créneau avec Karim : refusé
  begin
    perform public.reserver('test-resa', '52000000-0000-0000-0000-000000000001', '51000000-0000-0000-0000-000000000001', t, 'Bob', '', '0699999999', null);
    assert false, 'double réservation acceptée';
  exception when raise_exception then assert sqlerrm = 'SLOT_TAKEN', sqlerrm;
  end;
  -- « Peu importe » à 9:00 : Yanis
  assert (public.reserver('test-resa', '52000000-0000-0000-0000-000000000001', null, t, 'Bob', '', '0699999999', null)->>'member') = 'Yanis';
  -- Plus personne à 9:00
  begin
    perform public.reserver('test-resa', '52000000-0000-0000-0000-000000000001', null, t, 'Zoé', '', '0688888888', null);
    assert false, 'créneau plein accepté';
  exception when raise_exception then assert sqlerrm = 'SLOT_TAKEN', sqlerrm;
  end;
  -- Téléphone invalide
  begin
    perform public.reserver('test-resa', '52000000-0000-0000-0000-000000000001', null, t + interval '1 hour', 'Zoé', '', '12', null);
    assert false;
  exception when raise_exception then assert sqlerrm = 'INVALID_PHONE', sqlerrm;
  end;
  -- Heure hors créneaux (9:05)
  begin
    perform public.reserver('test-resa', '52000000-0000-0000-0000-000000000001', null, t + interval '5 minutes', 'Zoé', '', '0688888888', null);
    assert false;
  exception when raise_exception then assert sqlerrm = 'SLOT_TAKEN', sqlerrm;
  end;
  -- Limite : 3 rendez-vous à venir par numéro
  perform public.reserver('test-resa', '52000000-0000-0000-0000-000000000001', null, t + interval '1 hour', 'Camille', '', '0612345678', null);
  perform public.reserver('test-resa', '52000000-0000-0000-0000-000000000001', null, t + interval '2 hours', 'Camille', '', '0612345678', null);
  begin
    perform public.reserver('test-resa', '52000000-0000-0000-0000-000000000001', null, t + interval '30 minutes', 'Camille', '', '0612345678', null);
    assert false, '4e rendez-vous accepté';
  exception when raise_exception then assert sqlerrm = 'TOO_MANY_BOOKINGS', sqlerrm;
  end;
end $$;

-- Lien personnel : voir, déplacer, annuler
do $$
declare tok text := (select res->>'token' from r1); t timestamptz := ((select jt from jour_test) + time '11:00') at time zone 'Europe/Paris'; x jsonb;
begin
  x := public.rdv_client(tok);
  assert x->>'customer' = 'Camille Durand' and (x->>'modifiable')::boolean;
  assert public.rdv_client('mauvais') is null;
  x := public.deplacer_rdv_client(tok, t, null);
  assert (x->>'starts_at')::timestamptz = t, x->>'starts_at';
  -- Déplacer sur son propre horaire (chevauchement avec soi-même) : accepté
  x := public.deplacer_rdv_client(tok, t + interval '15 minutes', null);
  assert (x->>'starts_at')::timestamptz = t + interval '15 minutes';
  perform public.annuler_rdv_client(tok);
  assert public.rdv_client(tok)->>'status' = 'cancelled';
  begin
    perform public.annuler_rdv_client(tok);
    assert false;
  exception when raise_exception then assert sqlerrm = 'NOT_CONFIRMED', sqlerrm;
  end;
end $$;

-- Nouveau client : code e-mail obligatoire (0010)
reset role;
do $$
declare t timestamptz := ((select jt from jour_test) + time '10:00') at time zone 'Europe/Paris'; x jsonb;
begin
  x := public.reserver('test-resa', '52000000-0000-0000-0000-000000000001', null, t, 'Nina', '', '0677777777', null);
  assert x->>'erreur' = 'EMAIL_REQUIRED', x::text;
  x := public.reserver('test-resa', '52000000-0000-0000-0000-000000000001', null, t, 'Nina', '', '0677777777', 'nina@exemple.fr', '123456');
  assert x->>'erreur' = 'CODE_EXPIRED', x::text;
  assert public.preparer_code_resa('test-resa', '0612345678', null, '000000') = 'inutile';
  assert public.preparer_code_resa('test-resa', '0677777777', 'Nina@Exemple.fr', '424242') = 'envoyer';
  x := public.reserver('test-resa', '52000000-0000-0000-0000-000000000001', null, t, 'Nina', '', '0677777777', 'nina@exemple.fr', '111111');
  assert x->>'erreur' = 'CODE_INVALID', x::text;
  assert (select essais from public.codes_resa where email = 'nina@exemple.fr') = 1;
  x := public.reserver('test-resa', '52000000-0000-0000-0000-000000000001', null, t, 'Nina', '', '0677777777', 'nina@exemple.fr', '424242');
  assert x ? 'token', x::text;
  assert not exists (select 1 from public.codes_resa where email = 'nina@exemple.fr'), 'code non effacé';
end $$;
set local role anon;
do $$ begin
  begin perform public.preparer_code_resa('test-resa', '0600000000', 'a@b.fr', '1'); assert false, 'anon crée un code';
  exception when insufficient_privilege then null; end;
end $$;

-- Moins de 2 h avant : plus modifiable en ligne
reset role;
update public.businesses set cancel_notice_minutes = 4320 where id = '50000000-0000-0000-0000-000000000001';
set local role anon;
do $$ begin
  begin
    perform public.annuler_rdv_client((select a.manage_token from public.appointments a limit 0));
  exception when others then null;
  end;
end $$;
reset role;
do $$
declare tok text;
begin
  select manage_token into tok from public.appointments where business_id = '50000000-0000-0000-0000-000000000001' and status = 'confirmed' limit 1;
  begin
    perform public.annuler_rdv_client(tok);
    assert false, 'annulation tardive acceptée';
  exception when raise_exception then assert sqlerrm = 'TOO_LATE', sqlerrm;
  end;
end $$;

-- Le visiteur ne lit pas les tables et n'appelle pas la fonction interne.
set local role anon;
do $$ begin
  begin perform 1 from public.appointments limit 1; assert false, 'anon lit les RDV';
  exception when insufficient_privilege then null; end;
  begin perform public.creneaux_libres('50000000-0000-0000-0000-000000000001', '52000000-0000-0000-0000-000000000001', null, current_date, current_date); assert false;
  exception when insufficient_privilege then null; end;
end $$;

-- Impayés : relance (< 7 j) tout marche ; 7 à 30 j réservation fermée ; > 30 j page retirée.
reset role;
do $$
declare b uuid := '50000000-0000-0000-0000-000000000001';
begin
  update public.billing set status = 'past_due', past_due_since = now() - interval '2 days' where business_id = b;
  assert public.etat_abonnement(b) = 'relance' and public.reservable(b);
  update public.billing set past_due_since = now() - interval '10 days' where business_id = b;
  assert public.etat_abonnement(b) = 'ferme' and not public.reservable(b);
  assert public.salon_public('test-resa') is not null, 'page cachée trop tôt';
  update public.billing set past_due_since = now() - interval '31 days' where business_id = b;
  assert public.salon_public('test-resa') is null, 'page encore visible à J+31';
  update public.billing set status = 'active', past_due_since = null where business_id = b;
  assert public.reservable(b);
  delete from public.billing where business_id = b;
  assert public.etat_abonnement(b) = 'ferme' and not public.reservable(b), 'jamais payé = réservation fermée';
end $$;

select 'Tous les tests de réservation sont passés' as resultat;
rollback;

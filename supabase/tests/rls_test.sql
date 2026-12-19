-- =====================================================================
-- Tests des droits d'accès (RLS) et des règles de la base.
-- Tout se passe dans une transaction annulée à la fin : rien n'est gardé.
-- Lancer : psql … -v ON_ERROR_STOP=1 -f supabase/tests/rls_test.sql
-- Une erreur « assert » = un test qui échoue.
-- =====================================================================
begin;

-- ---------- Données de test (en tant que postgres) ----------
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'gerant-a@test.local'),
  ('00000000-0000-0000-0000-0000000000a2', 'barbier-a@test.local'),
  ('00000000-0000-0000-0000-0000000000b1', 'gerant-b@test.local'),
  ('00000000-0000-0000-0000-0000000000ad', 'admin@test.local'),
  ('00000000-0000-0000-0000-0000000000ff', 'inconnu@test.local');
insert into public.admins (user_id) values ('00000000-0000-0000-0000-0000000000ad');

insert into public.businesses (id, slug, name) values
  ('10000000-0000-0000-0000-00000000000a', 'test-salon-a', 'Salon A'),
  ('10000000-0000-0000-0000-00000000000b', 'test-salon-b', 'Salon B');
insert into public.members (id, business_id, user_id, first_name, role, slug) values
  ('20000000-0000-0000-0000-0000000000a1', '10000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000a1', 'Gérant A', 'owner', 'gerant'),
  ('20000000-0000-0000-0000-0000000000a2', '10000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-0000000000a2', 'Barbier A', 'staff', 'barbier'),
  ('20000000-0000-0000-0000-0000000000a3', '10000000-0000-0000-0000-00000000000a', null, 'Autre A', 'staff', 'autre'),
  ('20000000-0000-0000-0000-0000000000b1', '10000000-0000-0000-0000-00000000000b', '00000000-0000-0000-0000-0000000000b1', 'Gérant B', 'owner', 'gerant');
insert into public.customers (id, business_id, first_name, phone) values
  ('30000000-0000-0000-0000-0000000000a1', '10000000-0000-0000-0000-00000000000a', 'Client du barbier', '+33600000001'),
  ('30000000-0000-0000-0000-0000000000a2', '10000000-0000-0000-0000-00000000000a', 'Client d''un autre', '+33600000002'),
  ('30000000-0000-0000-0000-0000000000b1', '10000000-0000-0000-0000-00000000000b', 'Client B', '+33600000003');
insert into public.appointments (id, business_id, member_id, customer_id, starts_at, ends_at) values
  ('40000000-0000-0000-0000-0000000000a1', '10000000-0000-0000-0000-00000000000a', '20000000-0000-0000-0000-0000000000a2', '30000000-0000-0000-0000-0000000000a1', '2027-01-12 09:00+01', '2027-01-12 09:30+01'),
  ('40000000-0000-0000-0000-0000000000a2', '10000000-0000-0000-0000-00000000000a', '20000000-0000-0000-0000-0000000000a3', '30000000-0000-0000-0000-0000000000a2', '2027-01-12 09:00+01', '2027-01-12 09:30+01'),
  ('40000000-0000-0000-0000-0000000000b1', '10000000-0000-0000-0000-00000000000b', '20000000-0000-0000-0000-0000000000b1', '30000000-0000-0000-0000-0000000000b1', '2027-01-12 09:00+01', '2027-01-12 09:30+01');
insert into public.billing (business_id, status) values ('10000000-0000-0000-0000-00000000000a', 'active');

-- ---------- Règles de la base (sans RLS) ----------
-- Double réservation refusée pour un même membre.
do $$ begin
  begin
    insert into public.appointments (business_id, member_id, customer_id, starts_at, ends_at) values
      ('10000000-0000-0000-0000-00000000000a', '20000000-0000-0000-0000-0000000000a2', '30000000-0000-0000-0000-0000000000a2', '2027-01-12 09:15+01', '2027-01-12 09:45+01');
    assert false, 'double réservation acceptée';
  exception when exclusion_violation then null;
  end;
end $$;
-- Bout à bout accepté (09:30 commence quand l'autre finit).
insert into public.appointments (business_id, member_id, customer_id, starts_at, ends_at) values
  ('10000000-0000-0000-0000-00000000000a', '20000000-0000-0000-0000-0000000000a2', '30000000-0000-0000-0000-0000000000a2', '2027-01-12 09:30+01', '2027-01-12 10:00+01');
-- Un créneau annulé libère la place.
insert into public.appointments (business_id, member_id, customer_id, starts_at, ends_at, status) values
  ('10000000-0000-0000-0000-00000000000a', '20000000-0000-0000-0000-0000000000a2', '30000000-0000-0000-0000-0000000000a2', '2027-01-12 09:00+01', '2027-01-12 09:30+01', 'cancelled');
-- Client d'un autre établissement refusé.
do $$ begin
  begin
    insert into public.appointments (business_id, member_id, customer_id, starts_at, ends_at) values
      ('10000000-0000-0000-0000-00000000000a', '20000000-0000-0000-0000-0000000000a3', '30000000-0000-0000-0000-0000000000b1', '2027-01-13 09:00+01', '2027-01-13 09:30+01');
    assert false, 'client d''un autre salon accepté';
  exception when raise_exception then null;
  end;
end $$;

-- ---------- Anonyme : rien ----------
set local role anon;
do $$ begin
  begin
    perform 1 from public.businesses;
    assert false, 'anon lit businesses';
  exception when insufficient_privilege then null;
  end;
  begin
    perform 1 from public.customers;
    assert false, 'anon lit customers';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

-- ---------- Connecté sans établissement : rien ----------
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000ff';
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000ff","role":"authenticated"}';
do $$ begin
  assert (select count(*) from public.businesses) = 0, 'inconnu voit des établissements';
  assert (select count(*) from public.appointments) = 0, 'inconnu voit des rendez-vous';
  assert (select count(*) from public.customers) = 0, 'inconnu voit des clients';
  begin
    insert into public.members (business_id, first_name, slug) values ('10000000-0000-0000-0000-00000000000a', 'Intrus', 'intrus');
    assert false, 'inconnu ajoute un membre';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

-- ---------- Gérant A ----------
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a1';
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000a1","role":"authenticated"}';
do $$ begin
  assert (select count(*) from public.businesses) = 1, 'gérant A : 1 établissement';
  assert (select count(*) from public.members) = 3, 'gérant A : 3 membres';
  assert (select count(*) from public.customers) = 2, 'gérant A : 2 clients';
  assert (select count(*) from public.appointments where status <> 'cancelled') = 3, 'gérant A : 3 RDV actifs';
  assert (select count(*) from public.appointments where business_id = '10000000-0000-0000-0000-00000000000b') = 0, 'gérant A voit le salon B';
  assert (select count(*) from public.billing) = 1, 'gérant A voit son abonnement';
  -- Peut modifier son établissement, pas celui de B.
  update public.businesses set name = 'Salon A modifié' where id = '10000000-0000-0000-0000-00000000000a';
  assert found, 'gérant A ne peut pas modifier son salon';
  update public.businesses set name = 'Piraté' where id = '10000000-0000-0000-0000-00000000000b';
  assert not found, 'gérant A modifie le salon B';
  -- Ajoute un membre (sans compte lié).
  insert into public.members (business_id, first_name, slug) values ('10000000-0000-0000-0000-00000000000a', 'Nouveau', 'nouveau');
  -- Ne peut pas lier un compte lui-même.
  begin
    update public.members set user_id = '00000000-0000-0000-0000-0000000000ff' where slug = 'nouveau';
    assert false, 'gérant lie un compte sans invitation';
  exception when raise_exception then null;
  end;
  -- Ne peut pas écrire l'abonnement.
  update public.billing set status = 'active' where business_id = '10000000-0000-0000-0000-00000000000a';
  assert not found, 'gérant modifie son abonnement';
  -- Ne peut pas s'ajouter admin.
  begin
    insert into public.admins (user_id) values ('00000000-0000-0000-0000-0000000000a1');
    assert false, 'gérant devient admin';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

-- ---------- Barbier A (staff) ----------
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a2';
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000a2","role":"authenticated"}';
do $$ begin
  assert (select count(*) from public.businesses) = 1, 'barbier : voit son salon';
  assert (select count(*) from public.appointments where member_id <> '20000000-0000-0000-0000-0000000000a2') = 0, 'barbier voit les RDV des autres';
  assert (select count(*) from public.appointments) >= 1, 'barbier ne voit pas ses RDV';
  assert (select count(*) from public.customers where id = '30000000-0000-0000-0000-0000000000a1') = 1, 'barbier ne voit pas son client';
  assert (select count(*) from public.billing) = 0, 'barbier voit l''abonnement';
  -- Marque Venu sur son RDV : autorisé.
  update public.appointments set status = 'done' where id = '40000000-0000-0000-0000-0000000000a1';
  assert found, 'barbier ne peut pas marquer Venu';
  -- Déplacer son RDV : refusé.
  begin
    update public.appointments set starts_at = starts_at + interval '1 hour', ends_at = ends_at + interval '1 hour'
      where id = '40000000-0000-0000-0000-0000000000a1';
    assert false, 'barbier déplace un RDV';
  exception when raise_exception then null;
  end;
  -- Modifier le salon : sans effet.
  update public.businesses set name = 'Piraté' where id = '10000000-0000-0000-0000-00000000000a';
  assert not found, 'barbier modifie le salon';
  -- Ses horaires : oui ; ceux d'un autre : non.
  insert into public.member_hours (member_id, weekday, starts, ends) values ('20000000-0000-0000-0000-0000000000a2', 2, '09:00', '12:00');
  begin
    insert into public.member_hours (member_id, weekday, starts, ends) values ('20000000-0000-0000-0000-0000000000a3', 2, '09:00', '12:00');
    assert false, 'barbier modifie les horaires d''un autre';
  exception when insufficient_privilege then null;
  end;
  -- Son absence : oui ; fermeture du salon : non.
  insert into public.absences (business_id, member_id, starts_at, ends_at) values
    ('10000000-0000-0000-0000-00000000000a', '20000000-0000-0000-0000-0000000000a2', '2027-02-01 00:00+01', '2027-02-02 00:00+01');
  begin
    insert into public.absences (business_id, starts_at, ends_at) values
      ('10000000-0000-0000-0000-00000000000a', '2027-02-01 00:00+01', '2027-02-02 00:00+01');
    assert false, 'barbier ferme le salon';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

-- ---------- Admin ----------
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000ad';
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000ad","role":"authenticated"}';
do $$ begin
  assert (select count(*) from public.businesses where slug like 'test-salon-%') = 2, 'admin voit tous les salons';
  assert (select count(*) from public.customers where business_id in ('10000000-0000-0000-0000-00000000000a','10000000-0000-0000-0000-00000000000b')) = 3, 'admin voit tous les clients';
end $$;
reset role;

select 'Tous les tests RLS sont passés' as resultat;
rollback;

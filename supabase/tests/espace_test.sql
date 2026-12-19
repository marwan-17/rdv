-- Tests de l'espace gérant / barbier (phase 4). Transaction annulée à la fin.
begin;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000e1', 'karim@exemple.fr'),
  ('00000000-0000-0000-0000-0000000000e2', 'yanis@exemple.fr'),
  ('00000000-0000-0000-0000-0000000000e3', 'intrus@exemple.fr');
insert into public.businesses (id, slug, name, status, min_notice_minutes, booking_days) values
  ('60000000-0000-0000-0000-000000000001', 'test-espace', 'Test Espace', 'published', 600, 30);
insert into public.members (id, business_id, user_id, first_name, role, slug, email) values
  ('61000000-0000-0000-0000-000000000001', '60000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000e1', 'Karim', 'owner', 'karim', 'karim@exemple.fr'),
  ('61000000-0000-0000-0000-000000000002', '60000000-0000-0000-0000-000000000001', null, 'Yanis', 'staff', 'yanis', 'yanis@exemple.fr');
insert into public.member_hours (member_id, weekday, starts, ends)
select m, d, '09:00', '12:00' from unnest(array['61000000-0000-0000-0000-000000000001','61000000-0000-0000-0000-000000000002']::uuid[]) m, generate_series(0, 6) d;
insert into public.billing (business_id, status) select id, 'offert' from public.businesses where slug in ('test-resa', 'test-brouillon', 'test-espace');
insert into public.services (id, business_id, title, duration_min, price_cents) values
  ('62000000-0000-0000-0000-000000000001', '60000000-0000-0000-0000-000000000001', 'Coupe', 30, 2000);

create temp table jour_test on commit drop as select ((now() at time zone 'Europe/Paris')::date + 2) as jt;
create temp table jeton (t text) on commit drop;
grant select on jour_test to authenticated, anon;
grant all on jeton to authenticated, anon;

-- Le gérant
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000e1';

do $$
declare
  d date := (select jt from jour_test);
  t timestamptz := ((select jt from jour_test) + time '09:00') at time zone 'Europe/Paris';
  r jsonb; n int; mid uuid;
begin
  -- Créneaux équipe : 11 par membre, sans le préavis client
  select count(*) into n from public.creneaux_equipe('60000000-0000-0000-0000-000000000001', '62000000-0000-0000-0000-000000000001', null, d, 1);
  assert n = 22, n;
  -- RDV par téléphone sans numéro, avec Yanis
  r := public.ajouter_rdv('60000000-0000-0000-0000-000000000001', '62000000-0000-0000-0000-000000000001',
        '61000000-0000-0000-0000-000000000002', t, 'Sofiane', '', null, 'phone');
  assert (r->>'member_id')::uuid = '61000000-0000-0000-0000-000000000002';
  assert (select source from public.appointments where id = (r->>'id')::uuid) = 'phone';
  begin
    perform public.ajouter_rdv('60000000-0000-0000-0000-000000000001', '62000000-0000-0000-0000-000000000001',
        '61000000-0000-0000-0000-000000000002', t, 'Autre', '', '0611111111', 'phone');
    assert false, 'chevauchement accepté';
  exception when raise_exception then assert sqlerrm = 'SLOT_TAKEN', sqlerrm;
  end;
  -- Déplacer à 10:00
  r := public.deplacer_rdv((r->>'id')::uuid, t + interval '1 hour', null);
  assert (r->>'starts_at')::timestamptz = t + interval '1 hour';
  -- Horaires du salon : mardi seulement 10-18 ; Yanis suit, pas Karim s'il a ses horaires
  perform public.regler_horaires_membre('61000000-0000-0000-0000-000000000001', '[{"weekday":1,"starts":"08:00","ends":"10:00"}]');
  perform public.regler_horaires_salon('60000000-0000-0000-0000-000000000001', '[{"weekday":2,"starts":"10:00","ends":"18:00"}]');
  assert (select count(*) from public.member_hours where member_id = '61000000-0000-0000-0000-000000000002') = 1;
  assert (select starts from public.member_hours where member_id = '61000000-0000-0000-0000-000000000001') = '08:00';
  perform public.regler_horaires_membre('61000000-0000-0000-0000-000000000001', null);
  assert (select starts from public.member_hours where member_id = '61000000-0000-0000-0000-000000000001') = '10:00';
  begin
    perform public.regler_horaires_salon('60000000-0000-0000-0000-000000000001', '[{"weekday":2,"starts":"18:00","ends":"10:00"}]');
    assert false;
  exception when raise_exception then assert sqlerrm = 'INVALID_HOURS';
  end;
  -- Ajouter un barbier : slug unique, horaires du salon
  mid := public.ajouter_membre('60000000-0000-0000-0000-000000000001', 'Yanis', 'yanis2@exemple.fr');
  assert (select slug from public.members where id = mid) = 'yanis-2';
  assert (select count(*) from public.member_hours where member_id = mid) = 1;
  perform public.retirer_membre(mid);
  assert not (select active from public.members where id = mid);
  begin
    perform public.retirer_membre('61000000-0000-0000-0000-000000000001');
    assert false;
  exception when raise_exception then assert sqlerrm = 'LAST_OWNER';
  end;
  -- Fichier clients
  assert (select count(*) from public.clients_salon('60000000-0000-0000-0000-000000000001')) = 1;
  -- Invitation de Yanis
  insert into jeton select public.inviter_membre('61000000-0000-0000-0000-000000000002');
  assert (select invite_status from public.members where id = '61000000-0000-0000-0000-000000000002') = 'sent';
end $$;

-- Lien d'invitation vu sans connexion
reset role;
set local role anon;
do $$
begin
  assert (public.invitation_info((select jeton.t from jeton))->>'valide')::boolean;
  assert public.invitation_info('x') is null;
end $$;

-- Un intrus ne peut rien faire chez Karim
reset role;
set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000e3';
do $$
begin
  begin
    perform public.ajouter_membre('60000000-0000-0000-0000-000000000001', 'Pirate', null);
    assert false;
  exception when raise_exception then assert sqlerrm = 'FORBIDDEN';
  end;
  begin
    perform * from public.clients_salon('60000000-0000-0000-0000-000000000001');
    assert false;
  exception when raise_exception then assert sqlerrm = 'FORBIDDEN';
  end;
  begin
    perform public.creneaux_equipe('60000000-0000-0000-0000-000000000001', '62000000-0000-0000-0000-000000000001', null, current_date, 1);
    assert false;
  exception when raise_exception then assert sqlerrm = 'FORBIDDEN';
  end;
end $$;

-- Yanis accepte l'invitation
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000e2';
do $$
declare
  d date := (select jt from jour_test);
  t timestamptz := ((select jt from jour_test) + time '11:00') at time zone 'Europe/Paris';
  r jsonb; n int;
begin
  assert public.accepter_invitation((select jeton.t from jeton)) = '60000000-0000-0000-0000-000000000001';
  assert public.is_member('60000000-0000-0000-0000-000000000001');
  assert not public.is_owner('60000000-0000-0000-0000-000000000001');
  -- Il ne voit que ses créneaux, même en demandant ceux de Karim
  select count(*) into n from public.creneaux_equipe('60000000-0000-0000-0000-000000000001', '62000000-0000-0000-0000-000000000001',
    '61000000-0000-0000-0000-000000000001', d, 1);
  select count(*) into n from public.creneaux_equipe('60000000-0000-0000-0000-000000000001', '62000000-0000-0000-0000-000000000001',
    '61000000-0000-0000-0000-000000000001', d, 7) where member_id <> '61000000-0000-0000-0000-000000000002';
  assert n = 0, n;
  -- Il ajoute un RDV : forcément avec lui
  r := public.ajouter_rdv('60000000-0000-0000-0000-000000000001', '62000000-0000-0000-0000-000000000001',
        '61000000-0000-0000-0000-000000000001', ((select jt + ((9 - extract(dow from jt)::int) % 7) from jour_test) + time '11:00') at time zone 'Europe/Paris',
        'Lucas', 'Martin', '06 12 34 56 78', 'counter');
  assert (r->>'member_id')::uuid = '61000000-0000-0000-0000-000000000002';
  -- Il marque Venu
  update public.appointments set status = 'done' where id = (r->>'id')::uuid;
  assert (select status from public.appointments where id = (r->>'id')::uuid) = 'done';
  -- Pas de fichier clients ni de réglages pour lui
  begin
    perform * from public.clients_salon('60000000-0000-0000-0000-000000000001');
    assert false;
  exception when raise_exception then assert sqlerrm = 'FORBIDDEN';
  end;
  begin
    perform public.regler_horaires_salon('60000000-0000-0000-0000-000000000001', '[]');
    assert false;
  exception when raise_exception then assert sqlerrm = 'FORBIDDEN';
  end;
  -- Ses propres horaires : oui
  perform public.regler_horaires_membre('61000000-0000-0000-0000-000000000002', '[{"weekday":3,"starts":"12:00","ends":"20:00"}]');
  -- Le jeton ne sert qu'une fois
  set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000e3';
  begin
    perform public.accepter_invitation((select jeton.t from jeton));
    assert false;
  exception when raise_exception then assert sqlerrm = 'INVALID_INVITE';
  end;
end $$;

-- Visites de la page
reset role;
set local role anon;
select public.compter_vue('test-espace');
select public.compter_vue('test-espace');
select public.compter_vue('test-espace', 'yanis');
reset role;
do $$
begin
  assert (select views from public.page_views where business_id = '60000000-0000-0000-0000-000000000001' and member_id is null) = 2;
  assert (select views from public.page_views where business_id = '60000000-0000-0000-0000-000000000001' and member_id is not null) = 1;
end $$;

select 'Tous les tests de l''espace sont passés' as resultat;
rollback;

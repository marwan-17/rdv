-- Tests de l'inscription du gérant (creer_salon, publier_salon). Transaction annulée à la fin.
begin;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000c1', 'karim@test.local'),
  ('00000000-0000-0000-0000-0000000000c2', 'autre@test.local');

-- Adresse web
do $$ begin
  assert public.slugifier('Maison Fade') = 'maison-fade';
  assert public.slugifier('  L''Atelier — Ébène & Cœur ') = 'l-atelier-ebene-coeur', public.slugifier('  L''Atelier — Ébène & Cœur ');
end $$;

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1';
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}';

create temp table r on commit drop as
select public.creer_salon('{
  "trade":"barbier","name":"Maison Fade","address":"8 rue Mercière","postal_code":"69002","city":"Lyon","phone":"04 78 12 34 56",
  "hours":[{"weekday":2,"starts":"09:00","ends":"12:00"},{"weekday":2,"starts":"14:00","ends":"19:00"},{"weekday":6,"starts":"09:00","ends":"18:00"}],
  "services":[{"title":"Coupe homme","duration_min":30,"price_cents":2000},{"title":"Barbe","duration_min":20,"price_cents":null}],
  "team":[{"first_name":"Karim","me":true},{"first_name":"Yanis"}],
  "alerts":{"email":true}
}'::jsonb) as res;

do $$
declare b uuid := (select (res->>'id')::uuid from r);
begin
  -- Le seed contient déjà « maison-fade » : l'adresse prend la ville.
  assert (select res->>'slug' from r) = 'maison-fade-lyon', (select res->>'slug' from r);
  assert (select status from public.businesses where id = b) = 'draft';
  assert (select phone from public.businesses where id = b) = '0478123456';
  assert (select count(*) from public.members where business_id = b) = 2;
  assert (select role from public.members where business_id = b and user_id = auth.uid()) = 'owner';
  assert (select count(*) from public.member_hours mh join public.members m on m.id = mh.member_id where m.business_id = b) = 6;
  assert (select count(*) from public.services where business_id = b) = 2;
  assert (select count(*) from public.service_members sm join public.services s on s.id = sm.service_id where s.business_id = b) = 4;
  -- Le gérant voit son salon (RLS)
  assert (select count(*) from public.businesses where id = b) = 1;
end $$;

-- Un deuxième salon pour le même gérant est refusé.
do $$ begin
  begin
    perform public.creer_salon('{"name":"Encore","hours":[{"weekday":1,"starts":"09:00","ends":"10:00"}],"services":[{"title":"X","duration_min":30}],"team":[{"first_name":"K","me":true}]}');
    assert false, 'second salon accepté';
  exception when raise_exception then assert sqlerrm = 'ALREADY_OWNER', sqlerrm;
  end;
end $$;

-- Un autre utilisateur ne peut pas publier le salon de Karim.
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c2';
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000c2","role":"authenticated"}';
do $$ begin
  begin
    perform public.publier_salon((select (res->>'id')::uuid from r));
    assert false, 'publication par un inconnu acceptée';
  exception when raise_exception then assert sqlerrm = 'FORBIDDEN', sqlerrm;
  end;
end $$;

-- Karim publie.
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000c1';
set local request.jwt.claims = '{"sub":"00000000-0000-0000-0000-0000000000c1","role":"authenticated"}';
select public.publier_salon((select (res->>'id')::uuid from r));
do $$ begin
  assert (select status from public.businesses where id = (select (res->>'id')::uuid from r)) = 'published';
end $$;

-- Sans connexion : refusé.
reset role;
set local role anon;
do $$ begin
  begin
    perform public.creer_salon('{}');
    assert false, 'anon accepté';
  exception when insufficient_privilege then null;
  end;
end $$;

select 'Tous les tests d''inscription sont passés' as resultat;
rollback;

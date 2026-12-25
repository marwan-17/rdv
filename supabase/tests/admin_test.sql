-- Tests admin : accès réservé, journal des modifications « à la place » du gérant.
begin;
insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000a9', 'admin@exemple.fr'), ('00000000-0000-0000-0000-0000000000a8', 'gerant@exemple.fr');
insert into public.admins (user_id) values ('00000000-0000-0000-0000-0000000000a9');
insert into public.businesses (id, slug, name, status) values ('70000000-0000-0000-0000-000000000001', 'test-admin', 'Test Admin', 'published');
insert into public.members (business_id, user_id, first_name, role, slug) values ('70000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-0000000000a8', 'Gérant', 'owner', 'gerant');

set local role authenticated;
set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a8';
do $$ begin
  begin perform * from public.admin_salons(); assert false, 'gérant voit admin_salons';
  exception when raise_exception then assert sqlerrm = 'FORBIDDEN'; end;
  -- Le gérant modifie son salon : pas de journal admin
  update public.businesses set name = 'Test Admin 2' where id = '70000000-0000-0000-0000-000000000001';
end $$;

set local request.jwt.claim.sub = '00000000-0000-0000-0000-0000000000a9';
do $$ begin
  assert (select count(*) from public.admin_salons() where slug = 'test-admin') = 1;
  update public.businesses set name = 'Modifié par admin' where id = '70000000-0000-0000-0000-000000000001';
  insert into public.services (business_id, title, duration_min) values ('70000000-0000-0000-0000-000000000001', 'Coupe', 30);
  assert (select count(*) from public.audit_log where business_id = '70000000-0000-0000-0000-000000000001' and action like 'admin.%') = 2;
  perform public.admin_offrir('70000000-0000-0000-0000-000000000001', true);
  assert public.etat_abonnement('70000000-0000-0000-0000-000000000001') = 'ok';
end $$;

select 'Tous les tests admin sont passés' as resultat;
rollback;

-- =====================================================================
-- Données de test de la PRÉPRODUCTION uniquement.
-- 2 salons, 6 membres, 200 clients, 500 rendez-vous
-- (60 jours passés, 30 à venir, à partir du jour où le script tourne).
-- Relançable : supprime d'abord les deux salons de test.
-- =====================================================================
do $$
declare
  salon record;
  b uuid;
  m uuid;
  mids uuid[];
  sids uuid[];
  cids uuid[];
  prenoms text[] := array['Lucas','Hugo','Nathan','Adam','Mohamed','Louis','Gabriel','Arthur','Rayan','Jules','Léo','Enzo','Ilyes','Noah','Sami','Bilal','Maxime','Thomas','Antoine','Yassine','Mehdi','Paul','Kylian','Ethan','Nolan','Amine','Romain','Julien','Kevin','Samuel'];
  noms text[] := array['Martin','Bernard','Dubois','Moreau','Laurent','Garcia','Benali','Roux','Fournier','Girard','Bonnet','Mercier','Haddad','Lambert','Faure','Rousseau','Blanc','Guerin','Muller','Henry','Chevalier','Mansouri','Perrin','Morel','Fontaine','Gauthier','Robin','Masson','Nicolas','Brun'];
  prestations text[] := array['Coupe homme','Coupe et barbe','Barbe','Dégradé','Coupe enfant'];
  durees int[] := array[30,45,20,30,20];
  prix int[] := array[2000,3000,1500,2200,1500];
  tel int := 0;
  i int;
  faits int;
  essais int;
  off int;
  jour date;
  wd int;
  p int;
  debut int;
  fin int;
  r float;
  st text;
begin
  perform setseed(0.2027);
  delete from public.businesses where slug in ('maison-fade', 'barbier-du-port');

  for salon in
    select * from (values
      ('maison-fade', 'Maison Fade', 'Lyon', '69002', '12 rue Mercière', '+33478000001', array['Karim','Yanis','Sofiane','Inès'], 130, 330),
      ('barbier-du-port', 'Le Barbier du Port', 'Marseille', '13002', '4 quai du Port', '+33491000002', array['Malik','Théo'], 70, 170)
    ) as t(slug, nom, ville, cp, adresse, telephone, equipe, nb_clients, nb_rdv)
  loop
    insert into public.businesses (slug, name, trade, address, postal_code, city, phone, status, socials)
    values (salon.slug, salon.nom, 'barbier', salon.adresse, salon.cp, salon.ville, salon.telephone, 'published',
            jsonb_build_object('instagram', replace(salon.slug, '-', '')))
    returning id into b;

    mids := '{}';
    for i in 1 .. array_length(salon.equipe, 1) loop
      insert into public.members (business_id, first_name, role, slug, position)
      values (b, salon.equipe[i], case when i = 1 then 'owner' else 'staff' end,
              lower(translate(salon.equipe[i], 'éèÉÈ', 'eeee')), i - 1)
      returning id into m;
      mids := mids || m;
      -- Mardi à vendredi : 9h-12h et 14h-19h ; samedi : 9h-18h.
      insert into public.member_hours (member_id, weekday, starts, ends)
      select m, d, h.a::time, h.b::time
      from generate_series(2, 5) d, (values ('09:00', '12:00'), ('14:00', '19:00')) h(a, b)
      union all select m, 6, '09:00', '18:00';
    end loop;

    sids := '{}';
    for i in 1 .. 5 loop
      insert into public.services (business_id, title, duration_min, price_cents, position)
      values (b, prestations[i], durees[i], prix[i], i - 1)
      returning id into m;
      sids := sids || m;
    end loop;

    -- Fermeture du salon dans 10 jours, absence du dernier membre dans 5 jours l'après-midi.
    insert into public.absences (business_id, starts_at, ends_at, reason) values
      (b, (current_date + 10)::timestamp at time zone 'Europe/Paris', (current_date + 11)::timestamp at time zone 'Europe/Paris', 'Fermeture exceptionnelle');
    insert into public.absences (business_id, member_id, starts_at, ends_at, reason) values
      (b, mids[array_length(mids, 1)], ((current_date + 5) + time '14:00') at time zone 'Europe/Paris',
       ((current_date + 5) + time '19:00') at time zone 'Europe/Paris', 'Rendez-vous médical');

    cids := '{}';
    for i in 1 .. salon.nb_clients loop
      tel := tel + 1;
      p := 1 + floor(random() * 30)::int;
      insert into public.customers (business_id, first_name, last_name, phone, email)
      values (b, prenoms[p], noms[1 + floor(random() * 30)::int], '+3360000' || lpad(tel::text, 4, '0'),
              case when random() < 0.6 then lower(translate(prenoms[p], 'éèï', 'eei')) || '.' || tel || '@exemple.fr' end)
      returning id into m;
      cids := cids || m;
    end loop;

    faits := 0;
    essais := 0;
    while faits < salon.nb_rdv and essais < 50000 loop
      essais := essais + 1;
      off := floor(random() * 91)::int - 60;
      jour := current_date + off;
      wd := extract(dow from jour)::int;
      continue when wd not between 2 and 6 or off = 10;
      m := mids[1 + floor(random() * array_length(mids, 1))::int];
      p := 1 + floor(random() * 5)::int;
      if wd = 6 then
        debut := 540 + 15 * floor(random() * ((1080 - 540 - durees[p]) / 15 + 1))::int;
      elsif random() < 0.5 then
        debut := 540 + 15 * floor(random() * ((720 - 540 - durees[p]) / 15 + 1))::int;
      else
        debut := 840 + 15 * floor(random() * ((1140 - 840 - durees[p]) / 15 + 1))::int;
      end if;
      fin := debut + durees[p];
      continue when off = 5 and m = mids[array_length(mids, 1)] and debut >= 840;
      r := random();
      st := case
        when off < 0 then case when r < 0.85 then 'done' when r < 0.92 then 'no_show' else 'cancelled' end
        else case when r < 0.93 then 'confirmed' else 'cancelled' end
      end;
      begin
        insert into public.appointments (business_id, member_id, service_id, customer_id, starts_at, ends_at,
                                         service_title, price_cents, status, source)
        values (b, m, sids[p], cids[1 + floor(random() * array_length(cids, 1))::int],
                (jour + make_interval(mins => debut)) at time zone 'Europe/Paris',
                (jour + make_interval(mins => fin)) at time zone 'Europe/Paris',
                prestations[p], prix[p], st,
                case when random() < 0.7 then 'web' when random() < 0.66 then 'phone' else 'counter' end);
        faits := faits + 1;
      exception when exclusion_violation then
        null; -- créneau déjà pris pour ce membre : on tire un autre
      end;
    end loop;
  end loop;
end $$;

-- Salons de démonstration : abonnement offert (sinon la réservation serait fermée).
insert into public.billing (business_id, status)
select id, 'offert' from public.businesses where slug in ('maison-fade', 'barbier-du-port')
on conflict (business_id) do update set status = 'offert';

select b.slug,
       (select count(*) from public.members where business_id = b.id) as membres,
       (select count(*) from public.customers where business_id = b.id) as clients,
       (select count(*) from public.appointments where business_id = b.id) as rendez_vous
from public.businesses b where b.slug in ('maison-fade', 'barbier-du-port');

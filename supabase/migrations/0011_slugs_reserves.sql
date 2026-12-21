-- Adresses réservées : pages de l'appli + pages du site vitrine (landing, SEO).
-- Un salon ne peut pas prendre ces slugs à la création (slug_libre).
create or replace function public.slug_reserve(s text) returns boolean
language sql immutable set search_path = '' as $$
  select s = any (array[
    -- appli
    'admin','api','auth','connexion','design','espace','mise-en-place','rdv','rejoindre','inscription',
    'aide','tarifs','confidentialite','mentions-legales','cgu','cgv','contact','blog','robots','sitemap','salon','salons',
    'manifest','icon','apple-icon','favicon','logo','icone','demo','llms',
    -- site vitrine et SEO
    'comparer','comparatif','alternative','alternative-planity','alternative-booksy','alternative-treatwell','alternative-fresha',
    'migrer-depuis-kiute-wavy','barbier','coiffeur','institut-de-beaute','sante-bien-etre','coach-sportif',
    'onglerie','estheticienne','garage','controle-technique','metiers','villes','ville','guides','guide',
    'a-propos','plan-du-site','logiciel-rendez-vous'
  ])
$$;

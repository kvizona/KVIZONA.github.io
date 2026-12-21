-- KVIZONA · SQL 71: pravopisni ispravak u Znanosti (21. 12. 2026.)
-- „koji jedinci” → „koje jedinke” u pitanju o prirodnoj selekciji.
-- Smije se pokrenuti i više puta. Zalijepi cijeli sadržaj u Supabase → SQL Editor → New query → Run.

update public.questions
set data = jsonb_set(data, '{question}', to_jsonb('Prema teoriji prirodne selekcije, koje jedinke ostavljaju najviše potomaka?'::text))
where id = 'dade5efd-2646-4cc3-8a77-3592348e5889'
  and data->>'question' = 'Prema teoriji prirodne selekcije, koji jedinci ostavljaju najviše potomaka?';

-- Provjera: treba pisati 8387 | 1 | 0
select (select count(*) from public.questions) as ukupno,
       (select count(*) from public.questions where id = 'dade5efd-2646-4cc3-8a77-3592348e5889' and data->>'question' = 'Prema teoriji prirodne selekcije, koje jedinke ostavljaju najviše potomaka?') as ispravljeno,
       (select count(*) from public.questions where data::text like '%koji jedinci%') as staro_ostalo;

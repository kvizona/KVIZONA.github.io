-- KVIZONA · SQL 51: ispravci geografije, serija 1 (14. 12. 2026.)
-- Treba samo ako je SQL 50 već pokrenut prije ovih ispravaka. Smije se pokrenuti i više puta.
-- Zalijepi cijeli sadržaj u Supabase → SQL Editor → New query → Run.
begin;

-- Dodoma: točnija godina u objašnjenju
update public.questions set data = jsonb_set(data, '{explanation}', to_jsonb($t$Dodoma je odlukom iz 1973. postala glavni grad, a parlament se u nju preselio 1996. Dar es Salaam ostao je najveći grad i gospodarsko središte.$t$::text)), updated_at = now()
where category = 'geografija' and data->>'question' = $t$Koji je službeni glavni grad Tanzanije?$t$ and data->>'type' = 'upis';

-- Zair: „Kongo” je i druga država (Republika Kongo), pa se više ne prihvaća
update public.questions set data = jsonb_set(data, '{answers}', (data->'answers') - 'Kongo'), updated_at = now()
where category = 'geografija' and data->>'question' = $t$Koja se afrička država od 1971. do 1997. zvala Zair?$t$ and data->'answers' ? 'Kongo';

-- Sjeverni polarni krug: samo „Polarni krug” vrijedi i za južni
update public.questions set data = jsonb_set(data, '{answers}', (data->'answers') - 'Polarni krug'), updated_at = now()
where category = 'geografija' and data->>'question' = $t$Kako se zove usporednica na oko 66,5° sjeverne širine?$t$ and data->'answers' ? 'Polarni krug';

commit;

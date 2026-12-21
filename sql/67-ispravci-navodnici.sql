-- KVIZONA · SQL 67: ispravci iz automatske provjere baze i ujednačeni navodnici (21. 12. 2026.)
-- 1) 4 duplikata se brišu, a 11 pitanja dobiva ispravljen sadržaj (pitanje ili trag otkrivao je odgovor).
-- 2) Navodnici: zatvarajući “ iza otvarajućeg „ postaje ”, pa je svugdje „…”. Tako i pitanje Mature o hrvatskim navodnicima.
--    Zatvarajući “ bez otvarajućeg „ ispred sebe ostaju kakvi jesu (32 engleske rečenice u Osnovnoj školi, oblik “…”).
-- Smije se pokrenuti i više puta. Zalijepi cijeli sadržaj u Supabase → SQL Editor → New query → Run.

create temp table if not exists kv67_prije as select count(*) as n from public.questions;

do $$
declare n int := (select count(*) from public.questions where id in ('19df18e3-d095-4e7d-aa54-26122f7e54d7','5efd51be-245b-4c8a-af0d-299a178698df','6fbe272b-7023-4936-ba6b-0d95ec88aa80','a797ef10-ec7d-417e-9ca4-054b84c4c296','70d6b656-ec3b-46c5-a28c-889a5abd56a7','ef8afaef-2dfe-43bb-a60f-74e731bf379c','d6523e7e-95cf-4043-a196-8103f278f704','ea07a91a-b14e-4fd2-9073-88aae5bd6358','b66809f0-32a0-459a-bc07-aee9d4dffa1a','45e6d27f-16f8-4ab9-a812-4562d1c82ef5','a6eb6749-2ca0-433b-a580-7cae07c81751'));
begin
  if n = 0 then
    raise notice 'Nijedno od 11 pitanja nije pronađeno (prazna testna baza?).';
  elsif n <> 11 then
    raise exception 'Nema svih 11 pitanja za izmjenu (pronađeno %) – ništa nije promijenjeno.', n;
  end if;
end $$;

-- 1) Duplikati
delete from public.questions where id in ('c01f930c-0082-41fa-aba3-8159fa14f8d5','fe9367be-b98c-4307-bb2e-a910316156dd','a7492bc6-12ab-43a4-994b-ac928b80e3c5','7a452034-9095-466a-8839-4a0ae99571f0');

-- 2) Ispravljena pitanja
update public.questions q set data = x.d
from (values
  ('19df18e3-d095-4e7d-aa54-26122f7e54d7'::uuid, $j${"type": "upis", "answers": ["bacanje kugle", "kugla"], "question": "U kojoj atletskoj disciplini rekvizit nije dopušteno baciti zamahom ruke, nego ga treba gurnuti od ramena?", "explanation": "Muška kugla teška je 7,26 kg."}$j$::jsonb),
  ('5efd51be-245b-4c8a-af0d-299a178698df'::uuid, $j${"subj": "bio", "type": "upis", "label": "🎓 Matura", "answers": ["zasebnom carstvu gljiva", "gljive", "carstvo gljiva", "gljivama"], "question": "Kojem carstvu živih bića pripadaju kvasci i plijesni?", "explanation": "Gljive su zasebno carstvo jer nemaju klorofil kao biljke, ali ni ne jedu kao životinje: hranu upijaju razgrađujući organsku tvar. Stanična stijenka im je od hitina."}$j$::jsonb),
  ('6fbe272b-7023-4936-ba6b-0d95ec88aa80'::uuid, $j${"type": "upis", "answers": ["Ana Pavlova", "Ani Pavlovoj", "balerina Ana Pavlova", "po balerini", "balerini"], "question": "Po kome je dobila ime torta Pavlova?", "explanation": "Torta od pečenog bjelanjka, šlaga i voća nastala je u čast balerine nakon njezinih turneja 1920-ih, a i danas se Australija i Novi Zeland spore tko ju je izmislio."}$j$::jsonb),
  ('a797ef10-ec7d-417e-9ca4-054b84c4c296'::uuid, $j${"type": "upis", "label": "🧠 Teže pitanje", "answers": ["Pelješki kanal", "Pelješki"], "question": "Kako se zove morski prolaz između Orebića i Korčule?", "explanation": "Kanalom plove trajekti između Orebića i Korčule."}$j$::jsonb),
  ('70d6b656-ec3b-46c5-a28c-889a5abd56a7'::uuid, $j${"type": "tragovi", "clues": ["Najduža sam planina u Hrvatskoj.", "Dijelovi su mi Paklenica i Zavižan.", "Gledam na otok Pag.", "Najviši vrh mi je Vaganski vrh.", "Protežem se od Senja do Zrmanje."], "answers": ["Velebit"], "question": "Što sam ja? (planina)", "explanation": "Velebit je park prirode i UNESCO-ov rezervat biosfere."}$j$::jsonb),
  ('ef8afaef-2dfe-43bb-a60f-74e731bf379c'::uuid, $j${"type": "tragovi", "clues": ["Rođen sam 1942. u Louisvilleu.", "Osvojio sam olimpijsko zlato 1960.", "Govorio sam da lebdim kao leptir i bockam kao pčela.", "Odbio sam ići u Vijetnamski rat.", "Tri sam puta bio svjetski prvak u teškoj kategoriji."], "answers": ["Muhammad Ali", "Ali", "Cassius Clay", "Muhamed Ali"], "question": "Tko sam ja?", "explanation": "Zovu ga „Najvećim“."}$j$::jsonb),
  ('d6523e7e-95cf-4043-a196-8103f278f704'::uuid, $j${"type": "tragovi", "clues": ["Imam dozvolu za ubijanje.", "Radim za britansku tajnu službu.", "Volim martini, protresen, a ne promiješan.", "Glumili su me Connery, Moore i Craig.", "Predstavljam se prezimenom pa imenom."], "answers": ["James Bond", "Bond", "007"], "question": "Tko sam ja?", "explanation": "Lik je stvorio pisac Ian Fleming."}$j$::jsonb),
  ('ea07a91a-b14e-4fd2-9073-88aae5bd6358'::uuid, $j${"type": "tragovi", "clues": ["Počeo sam pjevati kao dijete, s braćom u obiteljskoj grupi.", "Proslavio sam plesni pokret „moonwalk“.", "Moj je album „Thriller“ najprodavaniji svih vremena.", "Zovu me Kraljem popa."], "answers": ["Michael Jackson", "Jackson", "Majkl Džekson"], "question": "Tko sam ja?", "explanation": "Thriller je izašao 1982."}$j$::jsonb),
  ('b66809f0-32a0-459a-bc07-aee9d4dffa1a'::uuid, $j${"type": "tragovi", "clues": ["Odrastao sam u Rivendellu pod imenom Estel.", "Potomak sam Isildura.", "S hobitima sam se upoznao u svratištu u Breeju.", "Moj mač iskovan je iz krhotina Narsila.", "Na kraju postajem kralj Gondora."], "answers": ["Aragorn", "Elessar", "Strider"], "question": "Tko sam ja?", "explanation": "Aragorn je Isildurov nasljednik. Kao Strider vodio je hobite, a na kraju je okrunjen za kralja Gondora."}$j$::jsonb),
  ('45e6d27f-16f8-4ab9-a812-4562d1c82ef5'::uuid, $j${"type": "tragovi", "clues": ["Moj otac Howard osnovao je tvrtku.", "Bio sam zarobljen u špilji u Afganistanu.", "Moj umjetni pomoćnik zove se J.A.R.V.I.S.", "Na kraju prvog filma javno priznam tko je ispod oklopa.", "Žrtvovao sam se pucnjem prstiju u Završnici."], "answers": ["Tony Stark", "Iron Man", "Stark"], "question": "Tko sam ja?", "explanation": "Tony Stark je Iron Man. U filmu „Osvetnici: Završnica“ žrtvovao se da pobijedi Thanosa."}$j$::jsonb),
  ('a6eb6749-2ca0-433b-a580-7cae07c81751'::uuid, $j${"type": "tragovi", "clues": ["Ponekad me zovu električni centar kuće.", "U meni je po jedan prekidač za svaki strujni krug.", "U meni je i FID sklopka.", "Obično sam blizu ulaznih vrata.", "Kad nestane struje, prvo pogledaš u mene."], "answers": ["razvodni ormar", "razvodna ploča", "ormar s osiguračima", "razvodni ormarić"], "question": "Što sam ja?", "explanation": "U razvodnom ormaru su osigurači i FID sklopka koja isključuje struju kad negdje curi. Kad nestane struje, prvo provjeri njih."}$j$::jsonb)
) as x(id, d)
where q.id = x.id and q.data is distinct from x.d;

-- 3) Navodnici „…“ → „…”
create or replace function pg_temp.kv_navodnici(s text) returns text
language plpgsql immutable
as $f$
declare o text := ''; c text; otvoren boolean := false; i int;
begin
  for i in 1..coalesce(length(s), 0) loop
    c := substr(s, i, 1);
    if c = '„' then otvoren := true;
    elsif c = '”' then otvoren := false;
    elsif c = '“' and otvoren then c := '”'; otvoren := false;
    end if;
    o := o || c;
  end loop;
  return o;
end $f$;

create or replace function pg_temp.kv_navodnici_j(j jsonb) returns jsonb
language sql immutable
as $f$
  select case jsonb_typeof(j)
    when 'string' then to_jsonb(pg_temp.kv_navodnici(j #>> '{}'))
    when 'array'  then (select coalesce(jsonb_agg(pg_temp.kv_navodnici_j(e) order by n), '[]'::jsonb) from jsonb_array_elements(j) with ordinality x(e, n))
    when 'object' then (select coalesce(jsonb_object_agg(k, pg_temp.kv_navodnici_j(v)), '{}'::jsonb) from jsonb_each(j) x(k, v))
    else j end
$f$;

update public.questions set data = pg_temp.kv_navodnici_j(data)
where data::text like '%“%' and data is distinct from pg_temp.kv_navodnici_j(data);

-- Provjera: treba pisati 8411 | 8407 | 11 | 0 | 0 | 32 | „ ” (pri ponovnom pokretanju prije = poslije = 8407).
select (select n from kv67_prije) as prije,
       (select count(*) from public.questions) as poslije,
       (select count(*) from public.questions where id in ('19df18e3-d095-4e7d-aa54-26122f7e54d7','5efd51be-245b-4c8a-af0d-299a178698df','6fbe272b-7023-4936-ba6b-0d95ec88aa80','a797ef10-ec7d-417e-9ca4-054b84c4c296','70d6b656-ec3b-46c5-a28c-889a5abd56a7','ef8afaef-2dfe-43bb-a60f-74e731bf379c','d6523e7e-95cf-4043-a196-8103f278f704','ea07a91a-b14e-4fd2-9073-88aae5bd6358','b66809f0-32a0-459a-bc07-aee9d4dffa1a','45e6d27f-16f8-4ab9-a812-4562d1c82ef5','a6eb6749-2ca0-433b-a580-7cae07c81751')) as izmijenjenih,
       (select count(*) from public.questions where id in ('c01f930c-0082-41fa-aba3-8159fa14f8d5','fe9367be-b98c-4307-bb2e-a910316156dd','a7492bc6-12ab-43a4-994b-ac928b80e3c5','7a452034-9095-466a-8839-4a0ae99571f0')) as duplikata_ostalo,
       (select count(*) from public.questions where data::text like '%“%' and data is distinct from pg_temp.kv_navodnici_j(data)) as navodnika_za_ispravak,
       (select count(*) from public.questions where data::text like '%“%') as engleskih_ostalo,
       (select data->'answers'->>0 from public.questions where data->>'question' = 'Kako izgledaju hrvatski navodnici?') as hrvatski_navodnici;

-- KVIZONA · SQL 52: „Koje je najdublje jezero u Europi?” s upisa na ponuđene odgovore (14. 12. 2026.)
-- Ime Hornindalsvatnet teško je napisati, pa se bira između tri jezera. Smije se pokrenuti i više puta.
-- Zalijepi cijeli sadržaj u Supabase → SQL Editor → New query → Run.
update public.questions
set data = $k${"question": "Koje je najdublje jezero u Europi?", "answers": ["Ladoško jezero", "Hornindalsvatnet", "Ženevsko jezero"], "correct": 1, "explanation": "Hornindalsvatnet u Norveškoj dubok je 514 m."}$k$::jsonb,
    updated_at = now()
where category = 'geografija' and data->>'question' = $t$Koje je najdublje jezero u Europi?$t$ and data->>'type' = 'upis';

-- Provjera: treba pisati 1 i prazno polje type.
select count(*) as broj, max(data->>'type') as type from public.questions
where category = 'geografija' and data->>'question' = $t$Koje je najdublje jezero u Europi?$t$;

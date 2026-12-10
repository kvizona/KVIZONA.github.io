-- Spoji parove: nijedan par nije u istom retku (zaštićena igra na serveru).
create or replace function public.sq_spoji(d jsonb, seed text) returns jsonb
language plpgsql immutable set search_path = public
as $$
declare n int := jsonb_array_length(d->'pairs'); l int[]; r int[]; i int; j int; x int;
begin
  select array_agg(k order by md5(seed || 'L|' || k)) into l from generate_series(0, n - 1) k;
  select array_agg(k order by md5(seed || 'R|' || k)) into r from generate_series(0, n - 1) k;
  if n > 1 then
    for i in 1..n loop
      if r[i] = l[i] then j := i % n + 1; x := r[i]; r[i] := r[j]; r[j] := x; end if;
    end loop;
  end if;
  return jsonb_build_object(
    'left',  (select jsonb_agg(d->'pairs'->l[k]->0 order by k) from generate_subscripts(l, 1) k),
    'right', (select jsonb_agg(d->'pairs'->r[k]->1 order by k) from generate_subscripts(r, 1) k));
end $$;

do $$
declare src text;
begin
  select pg_get_functiondef('public.sq_public(jsonb, text, jsonb)'::regprocedure) into src;
  if position('sq_spoji' in src) = 0 then
    src := regexp_replace(src,
      $r$elsif t = 'spoji' then o := o \|\| jsonb_build_object\('left'.*?seed \|\| 'R'\)\);$r$,
      $r$elsif t = 'spoji' then o := o || public.sq_spoji(d, seed);$r$);
    if position('sq_spoji' in src) = 0 then raise exception 'zakrpa sq_public nije uspjela'; end if;
    execute src;
  end if;
end $$;

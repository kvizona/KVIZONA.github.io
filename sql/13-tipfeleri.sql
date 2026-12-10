-- Pitanja na upisivanje: dva tipfelera kod dugih odgovora (10 i više znakova), jedan kod kraćih.
-- Zamjena dvaju susjednih slova („Zagerb”) računa se kao jedan tipfeler, kao u aplikaciji.
create or replace function public.sq_dist(a text, b text) returns int
language plpgsql immutable set search_path = public
as $$
declare la int := length(a); lb int := length(b); d int[]; i int; j int; c int; w int := lb + 1;
begin
  if abs(la - lb) > 2 then return 3; end if;
  d := array_fill(0, array[(la + 1) * w]);
  for i in 0..la loop d[i * w + 1] := i; end loop;
  for j in 0..lb loop d[j + 1] := j; end loop;
  for i in 1..la loop
    for j in 1..lb loop
      c := case when substr(a, i, 1) = substr(b, j, 1) then 0 else 1 end;
      d[i * w + j + 1] := least(d[(i - 1) * w + j + 1] + 1, d[i * w + j] + 1, d[(i - 1) * w + j] + c);
      if i > 1 and j > 1 and substr(a, i, 1) = substr(b, j - 1, 1) and substr(a, i - 1, 1) = substr(b, j, 1) then
        d[i * w + j + 1] := least(d[i * w + j + 1], d[(i - 2) * w + j - 1] + 1);
      end if;
    end loop;
  end loop;
  return d[la * w + lb + 1];
end $$;

create or replace function public.sq_match(inp text, accepted jsonb) returns boolean
language plpgsql immutable set search_path = public
as $$
declare x text := public.sq_norm(inp); y text;
begin
  if x = '' then return false; end if;
  for y in select public.sq_norm(v) from jsonb_array_elements_text(accepted) v loop
    if x = y then return true; end if;
    if length(y) >= 5 and y !~ '^\d+$' and public.sq_dist(x, y) <= (case when length(y) >= 10 then 2 else 1 end) then return true; end if;
  end loop;
  return false;
end $$;

revoke all on function public.sq_dist(text, text) from public, anon, authenticated;

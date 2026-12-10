-- Odgovori s brojevima (matematika, godine, mjere): bez tolerancije tipfelera, ali jednako vrijede
-- x² = x^2 = x2, π = pi, 0,5 = 0.5, −8 = -8, a jedinice °, €, % i razmaci se zanemaruju. Isto kao u aplikaciji.
create or replace function public.sq_normm(s text) returns text
language sql immutable set search_path = public
as $$
  select regexp_replace(regexp_replace(regexp_replace(regexp_replace(
    replace(translate(lower(coalesce(s, '')),
      'čćšžđáàâäãåéèêëíìîïóòôöõúùûüýñç₀₁₂₃₄₅₆₇₈₉⁰¹²³⁴⁵⁶⁷⁸⁹−–,',
      'ccszdaaaaaaeeeeiiiiooooouuuuync01234567890123456789--.'), 'π', 'pi'),
    '[\s^°€%*·×]', '', 'g'),
    '(^|[^0-9])\.+', '\1', 'g'),
    '\.+([^0-9]|$)', '\1', 'g'),
    '[^a-z0-9+/().:=<>-]', '', 'g')
$$;

create or replace function public.sq_match(inp text, accepted jsonb) returns boolean
language plpgsql immutable set search_path = public
as $$
declare x text := public.sq_norm(inp); y text; raw text;
begin
  if x = '' then return false; end if;
  for raw in select v from jsonb_array_elements_text(accepted) v loop
    if raw ~ '[0-9]' then
      if public.sq_normm(inp) = public.sq_normm(raw) then return true; end if;   -- broj u odgovoru: točno podudaranje
      continue;
    end if;
    y := public.sq_norm(raw);
    if x = y then return true; end if;
    if length(y) >= 5 and public.sq_dist(x, y) <= (case when length(y) >= 10 then 2 else 1 end) then return true; end if;
  end loop;
  return false;
end $$;

revoke all on function public.sq_normm(text) from public, anon, authenticated;

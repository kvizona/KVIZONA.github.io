-- KVIZONA · tjedna ljestvica dnevnog izazova (samo nadimak i zbroj bodova)
create or replace function public.weekly_daily_board()
returns table (nickname text, points bigint, played bigint)
language sql stable security definer set search_path = public
as $$
  select p.nickname, sum(r.score)::bigint, count(*)::bigint
  from public.results r
  join public.profiles p on p.user_id = r.user_id
  where r.mode = 'dnevni'
    and r.day between date_trunc('week', current_date)::date and current_date
    and r.created_at >= date_trunc('week', current_date)
  group by p.nickname
  order by 2 desc, 3 asc, 1
  limit 20
$$;
revoke all on function public.weekly_daily_board() from public;
grant execute on function public.weekly_daily_board() to anon, authenticated;

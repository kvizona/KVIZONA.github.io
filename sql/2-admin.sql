-- KVIZONA · postavi sebe za administratora
-- Pokreni TEK nakon što si u Authentication → Users → Add user napravio svoj korisnički račun.
-- Zamijeni TVOJ@EMAIL.COM e-adresom tog računa (ostavi navodnike).
insert into public.admins (user_id)
select id from auth.users where email = 'TVOJ@EMAIL.COM'
on conflict do nothing;

-- Provjera: mora ispisati tvoju e-adresu.
select u.email from public.admins a join auth.users u on u.id = a.user_id;

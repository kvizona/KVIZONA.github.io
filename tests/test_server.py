"""KVIZONA · testovi zaštićene igre na serveru (Postgres).

Testovi sastave praznu bazu od svih datoteka iz mape sql/ (redom), napune je pitanjima iz pitanja.json
i provjere da se igra ne može prevariti. Pokreću se kad je postavljena varijabla KV_PG=1
(na GitHubu automatski, uz bazu Postgres), a inače se preskaču.
"""
import json, os, re, subprocess, time, uuid
from pathlib import Path
import pytest

ROOT = Path(__file__).resolve().parent.parent
pytestmark = pytest.mark.skipif(os.environ.get("KV_PG") != "1", reason="nema testne baze (KV_PG=1)")
DB = "kvci"
USER = "55555555-5555-5555-5555-555555555555"
ADMIN = "66666666-6666-6666-6666-666666666666"


def psql(sql, db=DB, uid=None, role=None, check=False):
    pre = ""
    if role:
        pre = (f"set request.uid='{uid}';" if uid else "") + f"set role {role};"
    r = subprocess.run(["psql", "-d", db, "-tAq", "-v", "ON_ERROR_STOP=1", "-c", pre + sql], capture_output=True, text=True)
    if r.returncode:
        if check:
            raise AssertionError(r.stderr)
        return "ERR:" + r.stderr.strip()
    return r.stdout.strip()


def psql_file(path, db=DB):
    r = subprocess.run(["psql", "-d", db, "-q", "-v", "ON_ERROR_STOP=1", "-f", str(path)], capture_output=True, text=True)
    assert r.returncode == 0, f"{path}: {r.stderr}"


def navodnici(t):
    # Kao SQL 67: zatvarajući “ iza otvarajućeg „ postaje ” (po retku).
    out = []
    for red in t.split("\n"):
        o, otv = [], False
        for c in red:
            if c == "„": otv = True
            elif c == "”": otv = False
            elif c == "“" and otv: c, otv = "”", False
            o.append(c)
        out.append("".join(o))
    return "\n".join(out)


def stari_sql(ime, tmp_path):
    # Stara skripta s ujednačenim navodnicima, jer je pitanja.json već u stanju nakon SQL-a 67.
    f = tmp_path / ime
    f.write_text(navodnici((ROOT / "sql" / ime).read_text(encoding="utf-8")), encoding="utf-8")
    return f


def anon(sql):
    return psql(sql, role="anon")


def user(sql, uid=USER):
    return psql(sql, uid=uid, role="authenticated")


def su(sql):
    return psql(sql, check=True)


@pytest.fixture(scope="session", autouse=True)
def baza(tmp_path_factory):
    psql(f"drop database if exists {DB}", db="postgres")
    psql(f"create database {DB} encoding 'UTF8' template template0", db="postgres", check=True)
    psql("do $$ begin create role anon nologin; exception when duplicate_object then null; end $$;"
         "do $$ begin create role authenticated nologin; exception when duplicate_object then null; end $$;", db="postgres", check=True)
    su("create schema auth; create table auth.users (id uuid primary key, email text);"
       "create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.uid', true), '')::uuid $$;"
       "grant usage on schema auth to anon, authenticated; grant execute on function auth.uid() to anon, authenticated;"
       "grant usage on schema public to anon, authenticated;")
    files = sorted((ROOT / "sql").glob("*.sql"), key=lambda p: int(p.name.split("-")[0]))
    for f in files:
        if f.name != "2-admin.sql":          # 2-admin traži pravu e-adresu
            psql_file(f)
    # pitanja iz pitanja.json
    qs = json.loads((ROOT / "pitanja.json").read_text(encoding="utf-8"))
    tmp = tmp_path_factory.mktemp("sql") / "pitanja.sql"
    with open(tmp, "w", encoding="utf-8") as out:
        out.write("delete from public.questions;\n")
        for q in qs:
            body = json.dumps({k: v for k, v in q.items() if k != "category"}, ensure_ascii=False)
            assert "$k$" not in body
            out.write(f"insert into public.questions (category, data) values ('{q['category']}', $k${body}$k$);\n")
    psql_file(tmp)
    su(f"insert into auth.users values ('{USER}', 'igrac@test.hr'), ('{ADMIN}', 'admin@test.hr');"
       f"insert into public.profiles (user_id, nickname, adult) values ('{USER}', 'Testni', true), ('{ADMIN}', 'Admin', true);"
       f"insert into public.admins (user_id) values ('{ADMIN}');")
    # kviz za događaj s po jednim pitanjem svake vrste
    seen, ev = set(), []
    for q in qs:
        t = q.get("type", "abc")
        if t not in seen and t not in ("karta",):
            seen.add(t); ev.append({k: v for k, v in q.items() if k != "category"})
    tmp2 = tmp.parent / "event.sql"
    tmp2.write_text(f"insert into public.events (code, owner_id, title, questions, max_players) values "
                    f"('TESTAB', '{ADMIN}', 'Testni kviz', $k${json.dumps(ev, ensure_ascii=False)}$k$::jsonb, 50);", encoding="utf-8")
    psql_file(tmp2)
    yield


def j(s):
    assert not s.startswith("ERR"), s
    return json.loads(s)


def correct_move(play):
    """Potez s točnim odgovorom za trenutačno pitanje (čita se iz baze kao administrator baze)."""
    pl = j(su(f"select row_to_json(p) from public.sq_plays p where id = '{play}'"))
    d = pl["qs"][pl["idx"]]; t = d.get("type", "abc"); seed = f"{play}{pl['idx']}"
    if t in ("abc", "uljez", "slike", "sat", "prebroji", "zastava", "karta", "vise"):
        r = j(su(f"select public.sq_reveal($k${json.dumps(d)}$k$::jsonb, '{seed}')"))
        return [{"k": "pick", "i": int(r["right"])}]
    if t == "istina":
        return [{"k": "tf", "v": d["correct"]}]
    if t in ("upis", "veza", "tragovi"):
        return [{"k": "text", "v": d["answers"][0]}]
    if t == "redom":
        return [{"k": "tile", "t": x} for x in d["items"]]
    if t == "spoji":
        return [{"k": "pair", "a": a, "b": b} for a, b in d["pairs"]]
    return [{"k": "timeout"}]


def play_all(start, who=user, perfect=True):
    r = j(start)
    play = r["play"]
    for _ in range(r["n"]):
        time.sleep(0.35)                      # brže od 0,3 s server ne priznaje
        moves = correct_move(play) if perfect else [{"k": "timeout"}]
        for m in moves:
            res = j(who(f"select public.sq_act('{play}', $k${json.dumps(m)}$k$::jsonb)"))
        if not res.get("done"):
            j(who(f"select public.sq_next('{play}')"))
    return play, res


# ---------- igra radi ----------
def test_turnir_savrsena_igra():
    play, res = play_all("" + user("select public.tournament_start()"))
    pl = j(su(f"select row_to_json(p) from public.sq_plays p where id = '{play}'"))
    assert pl["finished"] and res["done"]
    assert pl["correct"] >= pl["n"] - 2, f"točnih {pl['correct']} od {pl['n']}"
    assert "igra_vec_odigrana" in user("select public.tournament_start()") or "turnir_vec_odigran" in user("select public.tournament_start()")


def test_dnevni_upisuje_rezultat_jednom():
    play_all(user("select public.daily_start()"))
    assert su(f"select count(*) from public.results where user_id = '{USER}' and mode = 'dnevni'") == "1"
    assert "ERR" in user("select public.daily_start()")
    # ručni upis dnevnog rezultata nije dopušten
    assert "ERR" in user(f"insert into public.results (user_id, day, mode, category, score, max, correct, total) values ('{USER}', current_date + 1, 'dnevni', 'mix', 100, 100, 10, 10)")


def test_dogadjaj_sve_vrste_pitanja():
    play, res = play_all(anon("select public.event_start('TESTAB', 'Ana Test')"), who=anon)
    assert res["done"]
    assert su("select count(*) from public.event_results where name = 'Ana Test'") == "1"
    assert "IME_ZAUZETO" in anon("select public.event_start('TESTAB', 'ana test')")


# ---------- zaštita od varanja ----------
def test_pitanje_bez_rjesenja():
    r = j(anon("select public.event_start('TESTAB', 'Ivo Test')"))
    q = json.dumps(r["q"])
    for key in ('"correct"', '"answers"', '"pairs"', '"items"', '"answer"', '"explanation"'):
        assert key not in q, f"igrač vidi {key}"


def test_gost_ne_vidi_sluzbena_pitanja():
    g = j(anon("select public.tournament_start()"))
    key = lambda x: json.dumps({k: v for k, v in x.items() if k != "_c"}, sort_keys=True, ensure_ascii=False)
    pg = {key(x) for x in j(su(f"select qs from public.sq_plays where id = '{g['play']}'"))}
    week = su("select qids from public.tournament_week_row()")
    official = {key(x) for x in j(su(f"select public.sq_load('{week}'::text[])"))}
    assert pg and not (pg & official), "gost je dobio službena pitanja turnira"


def test_stoperica_se_ne_resetira():
    uid = str(uuid.uuid4())
    su(f"insert into auth.users values ('{uid}', 'x@test.hr'); insert into public.profiles values ('{uid}', 'Stoperica', true)")
    r = j(user("select public.daily_start()", uid))
    time.sleep(2)
    user(f"select public.sq_next('{r['play']}')", uid)
    user("select public.daily_start()", uid)
    el = float(su(f"select extract(epoch from now() - q_sent) from public.sq_plays where id = '{r['play']}'"))
    assert el >= 1.8, f"štoperica je resetirana ({el:.1f} s)"


def test_prebrzi_odgovor_ne_vrijedi():
    r = j(anon("select public.event_start('TESTAB', 'Brzi Bot')"))
    m = correct_move(r["play"])[0]
    res = j(anon(f"select public.sq_act('{r['play']}', $k${json.dumps(m)}$k$::jsonb)"))
    assert res.get("final") and not res.get("ok"), "odgovor brži od 0,3 s je priznat"


def test_tudji_pokusaj():
    r = j(user("select public.tournament_start()", ADMIN))
    assert "igra_tudji_pokusaj" in user(f"select public.sq_act('{r['play']}', '{{\"k\":\"timeout\"}}')")
    assert "ERR" in anon(f"select public.sq_act('{r['play']}', '{{\"k\":\"timeout\"}}')")


def test_ogranicenje_gostiju():
    su("insert into public.sq_plays (mode, ref, qs, n) select 'turnir', 'x', '[]', 1 from generate_series(1, 300)")
    try:
        assert "igra_previse" in anon("select public.tournament_start()")
        assert not anon("select public.event_start('TESTAB', 'Gost Ok')").startswith("ERR")
    finally:
        su("delete from public.sq_plays where ref = 'x'")


def test_dogadjaj_lazna_imena_ne_blokiraju():
    su("update public.events set max_players = 3 where code = 'TESTAB'; delete from public.event_results; delete from public.sq_plays where mode = 'event'")
    try:
        for i in range(3):
            anon(f"select public.event_start('TESTAB', 'Lazni {i}')")
        assert "POPUNJENO" in anon("select public.event_start('TESTAB', 'Pravi Igrac')")
        su("update public.sq_plays set started_at = now() - interval '31 minutes' where mode = 'event'")
        assert not anon("select public.event_start('TESTAB', 'Pravi Igrac')").startswith("ERR")
    finally:
        su("update public.events set max_players = 50 where code = 'TESTAB'")


def test_tablice_zakljucane():
    assert "ERR" in anon("select * from public.sq_plays limit 1") or anon("select count(*) from public.sq_plays") == "0"
    assert "ERR" in anon("select public.sq_reveal('{}'::jsonb, 'x')")
    assert user("select count(*) from public.suspicious_plays()") == "0"           # igrač ne vidi ništa
    assert int(user("select count(*) from public.suspicious_plays()", ADMIN)) >= 1  # admin vidi savršenu brzu igru iz prvog testa
    assert "ERR" in anon("select public.submit_event_result('TESTAB', 'X', 100, 10, 10)")


def test_spoji_bez_parova_u_istom_retku():
    d = {"type": "spoji", "question": "x", "pairs": [[f"L{i}", f"R{i}"] for i in range(4)]}
    for s in range(300):
        o = j(su(f"select public.sq_public($k${json.dumps(d)}$k$::jsonb, 'seed{s}', '{{}}')"))
        assert all(l[1:] != r[1:] for l, r in zip(o["left"], o["right"])), o


def test_tipfeleri():
    m = lambda a, b: su(f"select public.sq_match($k${a}$k$, $k${json.dumps(b)}$k$::jsonb)") == "t"
    assert m("Zagerb", ["Zagreb"]) and m("Lizabon", ["Lisabon"])
    assert m("hrvatsko ugraska nagodba", ["Hrvatsko-ugarska nagodba"])
    assert not m("Zgr", ["Zagreb"]) and not m("1990", ["1991"]) and not m("Pariz", ["Rim"])


def test_blazi_upis_isto_kao_aplikacija():
    # isti primjeri kao node tests/provjera-upisa.js (js/kv-osnova.js): server i aplikacija moraju odlučiti isto
    P = json.loads((ROOT / "tests" / "upis-primjeri.json").read_text(encoding="utf-8"))
    def m(fn, v, acc, cat):
        c = "null" if cat is None else f"'{cat}'"
        return su(f"select public.{fn}({c}, $k${v}$k$, $k${json.dumps(acc, ensure_ascii=False)}$k$::jsonb)") == "t"
    for v, acc, cat in P["prolazi"]:
        assert m("sq_match_k", v, acc, cat), (v, acc, cat)
    for v, acc, cat in P["pada"]:
        assert not m("sq_match_k", v, acc, cat), (v, acc, cat)
    for v, acc, cat in P["skoro"]:
        assert m("sq_near", v, acc, cat), (v, acc, cat)
    for v, acc, cat in P["nije_skoro"]:
        assert not m("sq_near", v, acc, cat), (v, acc, cat)
    # zaštićena igra koristi provjeru s kategorijom pitanja
    assert "sq_match_k(d->>'_c'," in su("select pg_get_functiondef('public.sq_act(uuid, jsonb)'::regprocedure)")


def test_near_misses():
    su("delete from public.near_misses")
    q = su("select data->>'question' from public.questions where data->>'type' = 'upis' and category <> 'engleski' "
           "and data->>'answers' !~ '[0-9]' and length(data->'answers'->>0) between 6 and 12 and data->>'answers' !~ ' ' "
           "and (select count(*) from public.questions q2 where q2.data->>'question' = questions.data->>'question') = 1 limit 1")
    ans = su(f"select data->'answers'->>0 from public.questions where data->>'question' = $k${q}$k$")
    skoro = ans[:-3] + "qqq"                          # tri greške: odbijeno, ali fali samo jedna do priznavanja
    assert anon(f"select public.near_miss_log($k${q}$k$, $k${skoro}$k$)") == ""
    assert anon(f"select public.near_miss_log($k${q}$k$, $k${skoro}$k$)") == ""      # isti upis samo jednom
    assert anon(f"select public.near_miss_log($k${q}$k$, $k${ans}$k$)") == ""        # točan odgovor se ne bilježi
    assert anon(f"select public.near_miss_log($k${q}$k$, 'potpuno krivo nesto')") == ""
    assert su("select count(*) from public.near_misses") == "1"
    assert su("select upis from public.near_misses") == skoro
    # tablicu čita i briše samo admin
    assert "ERR" in anon("select count(*) from public.near_misses")
    assert user("select count(*) from public.near_misses") == "0"
    assert user("select count(*) from public.near_misses", uid=ADMIN) == "1"
    su("insert into public.near_misses (at, upis) values (now() - interval '61 days', 'staro')")
    anon(f"select public.near_miss_log($k${q}$k$, 'jos nesto krivo')")
    assert su("select count(*) from public.near_misses where upis = 'staro'") == "0"


def test_brojevi_tocno():
    m = lambda a, b: su(f"select public.sq_match($k${a}$k$, $k${json.dumps(b)}$k$::jsonb)") == "t"
    assert not m("8", ["−8"]) and not m("23", ["2 i 3"]) and not m("19", ["18"])
    assert m("-8", ["−8"]) and m("2.5", ["2,5"]) and m("3x^2", ["3x²"]) and m("1914", ["1914."])
    assert m("12 pi", ["12π"]) and m("90", ["90 €"]) and m("(2,-3)", ["(2, −3)"])
    assert int(su("select count(*) from public.questions where category = 'matura' and data->>'type' = 'upis'")) >= 500


def _tocan_potez(play):
    d = j(su(f"select qs->idx from public.sq_plays where id = '{play}'"))
    t = d.get("type", "abc")
    if t == "istina":
        return {"k": "tf", "v": d["correct"]}
    if t == "upis":
        return {"k": "text", "v": d["answers"][0]}
    right = su(f"select public.sq_reveal(qs->idx, id::text || idx)->>'right' from public.sq_plays where id = '{play}'")
    return {"k": "pick", "i": int(right)}


def test_dvoboj_uzivo():
    a = j(anon("select public.duel_create('Ana')"))
    p1, code = a["play"], a["code"]
    assert a["n"] == 10 and len(code) == 6
    assert j(anon(f"select public.duel_next('{p1}')"))["wait"]                     # nema protivnika
    b = j(user(f"select public.duel_enter('{code.lower()}', 'Ivo')"))
    p2 = b["play"]                                                                # prijavljeni igrač igra pod nadimkom
    assert "dvoboj_pun" in anon(f"select public.duel_enter('{code}', 'Treći')")
    assert j(anon(f"select public.duel_next('{p1}')"))["wait"]                     # odbrojavanje
    su(f"update public.duel_rooms set start_at = now() where code = '{code}'")
    q1 = j(anon(f"select public.duel_next('{p1}')")); q2 = j(user(f"select public.duel_next('{p2}')"))
    assert q1["i"] == 0 and q2["i"] == 0 and q1["question"] == q2["question"]
    assert not {"right", "answers", "correct", "accept"} & set(q1)               # bez rješenja (ključevi, ne tekst ponuđenih odgovora)
    j(anon(f"select public.sq_act('{p1}', '{{\"k\":\"timeout\"}}')"))
    assert j(anon(f"select public.duel_next('{p1}')"))["wait"]                     # čeka protivnika
    assert j(user(f"select public.duel_state('{p2}')"))["op_answered"]
    time.sleep(0.4)
    r = j(user(f"select public.sq_act('{p2}', $k${json.dumps(_tocan_potez(p2))}$k$)"))
    assert r["ok"] and r["pts"] > 10                                              # točno + bonus za brzinu
    assert j(anon(f"select public.duel_next('{p1}')"))["i"] == 1
    s = j(anon(f"select public.duel_state('{p1}')"))
    assert s["op_name"] == "Testni" and s["op_score"] == r["pts"] and s["my_score"] == 0 and s["op_last"]["ok"]
    # tuđi pokušaj i tablica soba nisu dostupni
    assert "ERR" in user(f"select public.sq_act('{p1}', '{{\"k\":\"timeout\"}}')")
    assert "ERR" in anon("select * from public.duel_rooms")
    # protivnik nestane: dvoboj se ne zaglavi
    su(f"update public.duel_rooms set seen2 = now() - interval '1 minute' where code = '{code}'")
    assert j(anon(f"select public.duel_state('{p1}')"))["left"] == "on"
    rv = j(anon(f"select public.duel_rematch('{p1}')"))
    assert j(user(f"select public.duel_state('{p2}')"))["rematch"] == rv["code"]
    assert "dvoboj_nema" in anon("select public.duel_enter('ZZZZ', 'X')")


def test_nastavnik_zadaca():
    assert "ERR" in anon("select public.teacher_create('Zadaća', 'osnovna', 'ni', '8', 10, 7, 30)")          # samo prijavljeni
    z = j(user("select public.teacher_create('8.b · nacionalni ispit', 'osnovna', 'ni', '8', 10, 7, 30)", uid=ADMIN))
    assert z["n"] == 10 and len(z["code"]) == 6
    assert "nastavnik_premalo" in user("select public.teacher_create('Prazno', 'osnovna', 'mat', '3', 10, 7, 30)", uid=ADMIN)
    s = j(anon(f"select public.event_start('{z['code']}', 'Ana K.')"))
    p = s["play"]
    time.sleep(0.4)
    j(anon(f"select public.sq_act('{p}', $k${json.dumps(_tocan_potez(p))}$k$)"))          # 1. pitanje točno
    j(anon(f"select public.sq_next('{p}')")); j(anon(f"select public.sq_act('{p}', '{{\"k\":\"timeout\"}}')"))   # 2. propušteno
    r = j(user(f"select public.teacher_report('{z['code'].lower()}')", uid=ADMIN))
    assert r["n"] == 10 and len(r["questions"]) == 10 and all(q["a"] for q in r["questions"])
    st = r["students"][0]
    assert st["name"] == "Ana K." and st["ok"] == [True, False] and st["correct"] == 1 and not st["done"]
    assert "nastavnik_nije_tvoje" in user(f"select public.teacher_report('{z['code']}')")          # drugi korisnik
    assert "ERR" in anon(f"select public.teacher_report('{z['code']}')")


# ---------------- Blef ----------------
def blef_state(me):
    return j(anon(f"select public.blef_state('{me}')"))


def test_blef_cijela_igra():
    a = j(anon("select public.blef_create('Ana')"))
    code, A = a["code"], a["me"]
    B = j(anon(f"select public.blef_enter('{code}', 'Ana')"))["me"]          # isto ime dobiva broj
    assert "ERR" in anon(f"select public.blef_start('{A}')"), "igra s 2 igrača ne smije početi"
    C = j(anon(f"select public.blef_enter('{code}', 'Cvita')"))["me"]
    assert "blef_nisi_domacin" in anon(f"select public.blef_start('{B}')")
    names = sorted(p["name"] for p in blef_state(A)["players"])
    assert names == ["Ana", "Ana 2", "Cvita"], names
    for p in (A, B, C): blef_state(p)
    anon(f"select public.blef_start('{A}')")
    s = blef_state(A)
    assert s["phase"] == "write" and s["round"] == 1 and "truth" not in s and "options" not in s
    assert "blef_nema" in anon(f"select public.blef_enter('{code}', 'Kasni')") or "blef_pocelo" in anon(f"select public.blef_enter('{code}', 'Kasni')")
    # pravi odgovor kao laž se odbija, a poveznica i ružne riječi također
    truth = su(f"select p.odgovor from public.blef_rooms r join public.blef_pitanja p on p.id = r.qids[1] where r.code = '{code}'")
    assert "blef_istina" in anon(f"select public.blef_lie('{A}', $${truth}$$)")
    assert "blef_poveznica" in anon(f"select public.blef_lie('{A}', 'www.nesto.hr')")
    for p, t in ((A, "Laž od Ane"), (B, "Laž od Ane 2"), (C, "Cvitina laž")):
        assert not anon(f"select public.blef_lie('{p}', '{t}')").startswith("ERR")
    s = blef_state(A)
    assert s["phase"] == "vote", s["phase"]
    opts = s["options"]
    assert len(opts) == 4 and all("truth" not in o for o in opts), "istina se ne smije vidjeti prije otkrivanja"
    mine = [o for o in opts if o["mine"]][0]
    assert "blef_svoja" in anon(f"select public.blef_vote('{A}', '{mine['id']}')")
    tid = [o["id"] for o in opts if o["t"] == truth][0]
    cit = [o["id"] for o in opts if o["t"] == "Cvitina laž"][0]
    anon(f"select public.blef_vote('{A}', '{tid}')"); anon(f"select public.blef_vote('{B}', '{cit}')"); anon(f"select public.blef_vote('{C}', '{tid}')")
    s = blef_state(C)
    assert s["phase"] == "reveal" and s["truth"] == truth
    sc = {p["name"]: p["score"] for p in s["players"]}
    assert sc == {"Ana": 100, "Ana 2": 0, "Cvita": 150}, sc
    # nakon otkrivanja slijedi 2. runda
    su(f"update public.blef_rooms set phase_end = now() - interval '1 second' where code = '{code}'")
    s = blef_state(A)
    assert s["phase"] == "write" and s["round"] == 2


# ---------------- SQL 48: sigurnost soba, sigurnosni zapisi, ovlasti ----------------
ABC = set("ABCDEFGHJKLMNPQRSTUVWXYZ23456789")


def test_kodovi_soba_i_ogranicenje_ulaza():
    su("delete from public.security_events")
    d = j(anon("select public.duel_create('Ana')"))
    assert len(d["code"]) == 6 and set(d["code"]) <= ABC
    b = j(anon("select public.blef_create('Ana')"))
    assert len(b["code"]) == 6 and set(b["code"]) <= ABC
    # stare funkcije ulaska više se ne mogu pozvati izravno, samo preko duel_enter / blef_enter
    assert "ERR" in anon(f"select public.duel_join('{d['code']}', 'X')")
    assert "ERR" in anon(f"select public.blef_join('{b['code']}', 'X')")
    # 10 pogrešnih kodova od istog igrača, zatim je ulaz privremeno blokiran (i s točnim kodom)
    for i in range(10):
        assert j(user(f"select public.duel_enter('KRIV{i:02d}', 'Ivo')"))["err"] == "dvoboj_nema"
    assert j(user(f"select public.duel_enter('{d['code']}', 'Ivo')"))["err"] == "ulaz_previse"
    assert j(user(f"select public.blef_enter('{b['code']}', 'Ivo')"))["err"] == "ulaz_previse"
    # drugi igrač nije blokiran
    assert j(user(f"select public.duel_enter('{d['code']}', 'Mia')", uid=ADMIN))["me"] == 2
    # zapise vidi samo admin
    assert int(user("select count(*) from public.security_events", uid=ADMIN)) >= 11
    assert user("select count(*) from public.security_events") == "0"
    assert "ERR" in anon("select count(*) from public.security_events")
    # ukupno ograničenje: 300 neuspjelih pokušaja u 10 minuta blokira sve
    su("insert into public.security_events (kind) select 'ulaz_neuspjeh' from generate_series(1, 300)")
    assert j(anon(f"select public.blef_enter('{b['code']}', 'Gost')"))["err"] == "ulaz_previse"
    su("delete from public.security_events")
    assert j(anon(f"select public.blef_enter('{b['code']}', 'Gost')"))["code"] == b["code"]


def test_blef_zakljucavanje_i_izbacivanje():
    a = j(anon("select public.blef_create('Domaćin')")); code, A = a["code"], a["me"]
    B = j(anon(f"select public.blef_enter('{code}', 'Gost')"))["me"]
    C = j(anon(f"select public.blef_enter('{code}', 'Treći')"))["me"]
    assert "blef_nisi_domacin" in anon(f"select public.blef_lock('{B}', true)")
    assert "blef_nisi_domacin" in anon(f"select public.blef_kick('{B}', 'Treći')")
    anon(f"select public.blef_lock('{A}', true)")
    assert blef_state(A)["locked"] is True
    assert j(anon(f"select public.blef_enter('{code}', 'Četvrti')"))["err"] == "blef_zakljucano"
    anon(f"select public.blef_kick('{A}', 'Gost')")
    assert "blef_izbacen" in anon(f"select public.blef_state('{B}')")
    assert sorted(p["name"] for p in blef_state(A)["players"]) == ["Domaćin", "Treći"]
    anon(f"select public.blef_kick('{A}', 'Domaćin')")                         # domaćin ne može izbaciti sebe
    assert len(blef_state(C)["players"]) == 2
    anon(f"select public.blef_lock('{A}', false)")
    assert j(anon(f"select public.blef_enter('{code}', 'Četvrti')"))["code"] == code
    assert su("select count(*) from public.security_events where kind = 'blef_izbacen'") == "1"


def test_ovlasti_igraca():
    # svaki igrač vidi samo svoje podatke
    user("insert into public.results (day, mode, category, score, max, correct, total, answers) "
         "values (current_date, 'kategorija', 'povijest', 10, 100, 1, 10, '[]')", uid=ADMIN)
    assert user(f"select count(*) from public.results where user_id = '{ADMIN}'") == "0"
    assert user("select count(*) from public.profiles") == "1"
    assert user(f"select count(*) from public.events where owner_id = '{ADMIN}'") == "0"
    # igrač ne može ono što smije samo admin
    assert "ERR" in user("insert into public.questions (category, data) values ('povijest', '{\"question\":\"x\"}')")
    assert user("update public.questions set status = 'rejected' where true returning 1") in ("", "0")
    assert "ERR" in user(f"insert into public.admins (user_id) values ('{USER}')")
    assert user("select count(*) from public.reports") == "0"
    assert user("select count(*) from public.client_errors") == "0"
    assert "ERR" in user("insert into public.tournament_override (week, category) values (date_trunc('week', current_date)::date, 'povijest')")
    # rezultat dnevnog izazova upisuje samo server
    assert "ERR" in user("insert into public.results (day, mode, category, score, max, correct, total, answers) "
                         "values (current_date, 'dnevni', 'mix', 100, 100, 10, 10, '[]')")
    # pomoćne funkcije nisu dostupne izvana
    for fn in ("public.sec_log('x', 'y', 'z')", "public.room_code()", "public.room_join_blocked()", "public.sq_spoji('{}'::jsonb, 'x')"):
        assert "ERR" in anon(f"select {fn}"), fn
        assert "ERR" in user(f"select {fn}"), fn
    # tuđi izvještaj nastavnika: odbijen i zabilježen
    su("delete from public.security_events")
    assert j(user("select public.teacher_report('TESTAB')"))["err"] == "nastavnik_nije_tvoje"
    assert su("select count(*) from public.security_events where kind = 'tudi_izvjestaj'") == "1"


def test_sql54_predmet_i_tezina_skole(tmp_path):
    # SQL 54 dodaje subj i tez školskim pitanjima; pokretanje dvaput ne mijenja ništa više.
    # Pitanja dodana ili ispravljena poslije SQL-a 54 on ne dira, pa se na kraju vraća spremljeno stanje.
    skola = "('s12','s34','s56','s78','ss12','ss34')"
    sql54 = stari_sql("54-skola-predmet-tezina.sql", tmp_path)
    su("drop table if exists public.t54; create table public.t54 as select id, data from public.questions where category in " + skola)
    su(f"update public.questions set data = data - 'subj' - 'tez' where category in {skola}")
    assert su(f"select count(*) from public.questions where category in {skola} and data ? 'tez'") == "0"
    psql_file(sql54)
    prije = su(f"select max(updated_at) from public.questions where category in {skola}")
    psql_file(sql54)
    assert su(f"select max(updated_at) from public.questions where category in {skola}") == prije
    vraceno = int(su(f"select count(*) from public.questions where category in {skola} and data ? 'tez'"))
    assert vraceno >= 870, vraceno                       # 903 pitanja iz SQL-a 54, osim kasnije ispravljenih, premještenih (SQL 56) i obrisanih
    assert su("select count(*) from public.questions q join public.t54 t using (id) where q.data ? 'tez' and q.data <> t.data") == "0"
    su("update public.questions q set data = t.data from public.t54 t where q.id = t.id; drop table public.t54;")


def test_sql56_premjestanje_skolskih_pitanja(tmp_path):
    # SQL 56 briše 5 školskih pitanja i premješta 18 (u zabavne kategorije ili drugi razred).
    # Baza iz pitanja.json već je u stanju nakon SQL-a 56: vrati se staro stanje, pokrene SQL 56 dvaput i usporedi.
    sql56 = stari_sql("56-skola-premjestanje.sql", tmp_path)
    sql = sql56.read_text(encoding="utf-8")
    dele = sql.split("delete from public.questions q")[1].split(") as v(c, d)")[0].split("(values")[1]
    mv = sql.split("update public.questions q")[1].split(") as v(c, d, nc, nd)")[0].split("(values")[1]
    su("drop table if exists public.t56; create table public.t56 as select category, data from public.questions")
    su(f"update public.questions q set category = v.c, data = v.d from (values {mv}) as v(c, d, nc, nd) where q.category = v.nc and q.data = v.nd")
    su(f"insert into public.questions (category, data) select c, d from (values {dele}) as v(c, d)")
    assert su("select count(*) from public.questions") == str(int(su("select count(*) from public.t56")) + 5)
    psql_file(sql56)
    psql_file(sql56)
    r = subprocess.run(["psql", "-d", DB, "-tAq", "-f", str(sql56)], capture_output=True, text=True)
    # 16, ne 18: od premještenih pitanja SQL 67 obrisao je ono o gitari (glazba), a SQL 78 izmijenio je ono o Twitteru (tech).
    assert r.stdout.strip().splitlines()[-1] == "16|0|0", r.stdout
    razlika = ("select count(*) from ((select category, data from public.questions except all select category, data from public.t56)"
               " union all (select category, data from public.t56 except all select category, data from public.questions)) x")
    assert su(razlika) == "0"
    su("drop table public.t56")

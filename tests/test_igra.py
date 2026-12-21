"""KVIZONA · automatski testovi igre u pravom pregledniku (Playwright).

Pokretanje:  pip install pytest playwright && python -m playwright install chromium
             pytest tests -q

Testovi pokreću stranicu na lokalnom poslužitelju i ne diraju Supabase:
svi zahtjevi prema Supabaseu se blokiraju, pa igra koristi pitanja iz pitanja.json.
"""
import functools
import http.server
import pathlib
import socketserver
import threading

import pytest
from playwright.sync_api import sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent


# ---------------- lokalni poslužitelj i preglednik ----------------
@pytest.fixture(scope="session")
def site():
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(ROOT))
    handler.log_message = lambda *a, **k: None
    srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), handler)
    srv.daemon_threads = True
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    yield f"http://127.0.0.1:{srv.server_address[1]}/"
    srv.shutdown()


@pytest.fixture(scope="session")
def browser():
    with sync_playwright() as p:
        b = p.chromium.launch()
        yield b
        b.close()


@pytest.fixture
def page(browser, site):
    ctx = browser.new_context(viewport={"width": 400, "height": 860}, service_workers="block")
    ctx.add_init_script("try{ localStorage.setItem('kvizona_uvod', '1'); }catch(e){}")   # uvod za nove igrače ima svoj test
    pg = ctx.new_page()
    pg.errors = []
    pg.on("pageerror", lambda e: pg.errors.append(str(e)))
    pg.route("**/*.supabase.co/**", lambda route, req: route.abort())   # bez interneta prema bazi
    pg.goto(site)
    pg.wait_for_selector("#menu:not(.hidden)", timeout=15000)
    yield pg
    assert not pg.errors, "Greške u JavaScriptu: " + " | ".join(pg.errors)
    ctx.close()


# ---------------- pomoćno: odigraj pitanje bilo koje vrste ----------------
def play_question(pg):
    """Odgovara (najčešće krivo) dok se ne pojavi gumb Dalje. Radi za sve vrste pitanja."""
    for step in range(40):
        if pg.is_visible("#next"):
            return
        box = pg.locator("#options")
        cls = box.get_attribute("class") or ""
        if pg.locator("#upisInput").count() and pg.locator("#upisInput").is_enabled():
            pg.fill("#upisInput", "krivo" + str(step))
            pg.press("#upisInput", "Enter")
        elif "asoc" in cls:
            pg.get_by_text("Odustajem").click()
        elif "procjena" in cls:
            pg.locator("#options button.primary").click()
        elif "spoji" in cls:
            left = pg.locator("#options .col").nth(0).locator("button:not([disabled])")
            right = pg.locator("#options .col").nth(1).locator("button:not([disabled])")
            if left.count() and right.count():
                left.first.click()
                right.last.click()
        else:
            free = pg.locator("#options button:not([disabled])")
            if free.count():
                free.last.click()
        pg.wait_for_timeout(250)
    raise AssertionError("Pitanje se nije završilo: " + pg.inner_text("#question"))


def play_round(pg, max_q=20):
    seen = set()
    for _ in range(max_q):
        if not pg.is_visible("#game"):
            break
        # pitanje na upisivanje prepoznaje se po polju za upis (nema posebnu klasu)
        seen.add("upis" if pg.locator("#upisInput").count() else (pg.locator("#options").get_attribute("class") or "abc"))
        play_question(pg)
        assert pg.inner_text("#verdict").strip(), "Nakon odgovora nema poruke točno/netočno"
        pg.click("#next")
        pg.wait_for_timeout(250)
    assert pg.is_visible("#end"), "Krug nije završio ekranom s rezultatom"
    return seen


def start_category(pg, key):
    pg.evaluate("k => document.querySelector('[data-key=\"' + k + '\"]').click()", key)
    pg.wait_for_selector("#game:not(.hidden)", timeout=5000)


# ---------------- testovi ----------------
def test_pocetna(page):
    assert page.locator("[data-key]").count() > 40, "Na početnoj nedostaju kategorije"
    for sel in ["#dailyBtn", "#mixBtn", "#blitzBtn", "#wordBtn", "#kartePick", "#lanacBtn", "#kalBtn", "#vodBtn"]:
        assert page.is_visible(sel), sel + " nije vidljiv"
    # početna po cjelinama: nema više numeriranih velikih stavki, karte se biraju na jednoj pločici
    assert page.locator("#menu .hero:not(.hidden)").count() == 0
    assert not page.is_visible("#kartaBtn")
    page.click("#kartePick")
    assert page.is_visible("#kartaBtn") and page.is_visible("#hrkBtn")
    # skupine kategorija: Hrvatska i moj kraj zajedno, Matura i nacionalni ispiti kao skupina
    assert page.locator('[data-id="kraj"]').count() == 0
    assert page.locator('[data-id="hr"] [data-key="zagreb"]').count() == 1
    assert page.locator('[data-id="ispiti"] [data-key="matura"]').count() == 1


def test_tri_ulaza_na_pocetnoj(page):
    # tri ulaza vode do svojih cjelina; svi dosadašnji gumbi ostaju
    assert page.locator("nav.entries .entry").count() == 3
    for sec, btn in [("secSam", "#mixBtn"), ("secOrg", "#vodBtn")]:
        assert page.locator("#" + sec + " " + btn).count() == 1
    page.click('.entry[data-go="secOrg"]')
    page.wait_for_timeout(700)
    assert page.evaluate("() => Math.abs(document.getElementById('secOrg').getBoundingClientRect().top) < 40")
    page.click('#secSam [data-go="catHead"]')
    page.wait_for_timeout(700)
    assert page.evaluate("() => Math.abs(document.getElementById('catHead').getBoundingClientRect().top) < 40")
    # bez Dvoboja, Blefa i Turnira (npr. bez interneta) cjelina ostaje zbog Kvizaških večeri; bez ijednog gumba se skriva
    page.evaluate("() => ['dvuBtn','blefBtn','turBtn'].forEach(id => document.getElementById(id).classList.add('hidden'))")
    page.wait_for_timeout(100)
    assert page.is_visible("#secDruzi") and page.is_visible("#vecBtn")
    page.evaluate("() => document.getElementById('vecBtn').classList.add('hidden')")
    page.wait_for_timeout(100)
    assert not page.is_visible("#secDruzi") and not page.is_visible('.entry[data-go="secDruzi"]')


def test_matura_iz_skupine_kategorija(page):
    page.evaluate("document.querySelector('[data-id=\"ispiti\"]').open = true")
    page.click('[data-id="ispiti"] [data-key="matura"]')
    page.wait_for_selector("#matura:not(.hidden)")


@pytest.mark.parametrize("key", ["povijest", "geografija", "s12", "s56", "znanost", "nogomet"])
def test_krug_kategorije(page, key):
    start_category(page, key)
    play_round(page)
    assert "/" in page.inner_text("#final")


def test_nastavi_gdje_si_stao(page):
    # krug riješen do kraja: kategorija nestaje s kartice
    start_category(page, "povijest")
    play_round(page)
    page.click("#homeBtn")
    assert page.locator('#recent [data-k="povijest"]').count() == 0
    assert not page.is_visible("#recent")
    # dva započeta kruga, izlaz bez završetka: obje kategorije na kartici
    for key in ["geografija", "znanost"]:
        start_category(page, key)
        page.click("#backBtn")
        page.wait_for_selector("#menu:not(.hidden)")
    assert page.is_visible('#recent .rbtn[data-k="geografija"]') and page.is_visible('#recent .rbtn[data-k="znanost"]')
    # ✕ briše samo tu jednu kategoriju, i nakon osvježavanja
    page.click('#recent .rx[data-k="geografija"]')
    assert page.locator('#recent [data-k="geografija"]').count() == 0
    assert page.is_visible('#recent .rbtn[data-k="znanost"]')
    page.reload()
    page.wait_for_selector("#menu:not(.hidden)")
    assert page.locator('#recent [data-k="geografija"]').count() == 0
    assert page.is_visible('#recent .rbtn[data-k="znanost"]')
    page.click('#recent .rx[data-k="znanost"]')
    page.reload()
    page.wait_for_selector("#menu:not(.hidden)")
    assert not page.is_visible("#recent")


def test_teska_pitanja(page):
    # Teško: tragovi, asocijacije, spajanje, poredaj, procjena…
    page.click("#levelBox button[data-l='hard']")
    seen = set()
    for key in ["povijest", "mitologija", "film", "znanost", "geografija", "glazba"]:
        if len(seen) >= 3:
            break                                      # pitanja su slučajna: igra dok ne vidi barem tri vrste
        page.goto(page.url)
        page.wait_for_selector("#menu:not(.hidden)")
        start_category(page, key)
        seen |= play_round(page)
    assert len(seen) >= 3, "Premalo različitih vrsta pitanja: " + str(seen)


def test_miks(page):
    page.click("#mixBtn")
    page.wait_for_selector("#game:not(.hidden)")
    play_round(page)


def test_matura(page):
    page.click("#maturaBtn")
    page.wait_for_selector("#matura:not(.hidden)")
    page.locator("#matObv button").first.click()
    page.wait_for_timeout(300)
    if page.is_visible("#matLvl"):
        page.locator("#matLvlBox button").first.click()
    page.wait_for_selector("#game:not(.hidden)")
    play_round(page)


def test_fizika_tolerancija_i_cetiri_odgovora(page):
    # pitanja s 4 ponuđena odgovora i oznakom „napredno” prolaze provjeru i ulaze u Maturu
    n4, nap = page.evaluate("() => { const f = (window.KV.app.POOL.matura || []).filter(q => q.subj === 'fiz');"
                            " return [f.filter(q => !q.type && q.answers.length === 4).length, f.filter(q => q.nap).length]; }")
    assert n4 >= 43 and nap >= 37
    # računski odgovor na upis: ±2 % oko zadanog broja, a oblik "~broj" sam ne vrijedi kao odgovor
    ok = page.evaluate("""() => { const m = window.KV.matches, a = ["2,49 eV", "2,49", "~2.486"];
      return [m("2,5 eV", a), m("2.44", a), m("2,3", a), m("2486", a), m("11 460", ["11 460 godina", "~11460"]),
              m("pet", ["5 cm", "5", "~5"]), m("143", ["143"]), m("142", ["143"])]; }""")
    assert ok == [True, True, False, False, True, False, True, False]
    page.click("#maturaBtn")
    page.wait_for_selector("#matura:not(.hidden)")
    page.locator("#matIzb button", has_text="Fizika").click()
    page.wait_for_selector("#game:not(.hidden)")
    play_round(page)


def test_osnovna_skola(page):
    page.click("#osnovnaBtn")
    page.wait_for_selector("#osnovna:not(.hidden)")
    n4 = page.evaluate("() => (window.KV.app.POOL.osnovna || []).filter(q => q.raz === '4').length")
    assert page.locator("#osRaz button").count() == (5 if n4 else 4)        # 4. razred tek kad ima pitanja
    page.locator("#osRaz button", has_text="5.").click()
    assert not page.is_visible("#osNi")                                      # nacionalni ispit samo uz 4. i 8. razred
    page.locator("#osPred button").first.click()
    page.wait_for_selector("#game:not(.hidden)")
    play_round(page)
    page.goto(page.url); page.wait_for_selector("#menu:not(.hidden)")
    page.click("#osnovnaBtn"); page.locator("#osRaz button").last.click()
    assert page.is_visible("#osNi")
    page.click("#osNi"); page.wait_for_selector("#game:not(.hidden)")
    play_round(page)


def test_skola_krug_po_tezini(page):
    # svaki krug Škole po razredima: 4 laka, 4 srednja i 2 teška pitanja, iz više predmeta
    for key in ["s34", "s78", "ss34"]:
        page.evaluate("k => window.KV.app.start(k)", key)
        page.wait_for_selector("#game:not(.hidden)")
        tez, subj = page.evaluate("() => [window.KV.app.run.map(c => c.src.tez).sort().join(''), new Set(window.KV.app.run.map(c => c.src.subj)).size]")
        assert tez == "1111222233", key + ": " + tez
        assert subj >= 3, key
        page.click("#backBtn")
        page.wait_for_selector("#menu:not(.hidden)")


def test_prvi_drugi_razred(page):
    # 1.–2. razred: najviše 3 ponuđena odgovora, veća slova i bez štoperice
    for _ in range(3):
        page.evaluate("() => window.KV.app.start('s12')")
        page.wait_for_selector("#game:not(.hidden)")
        assert page.evaluate("() => window.KV.app.run.every(c => !c.opts || c.type === 'vise' || c.opts.length <= 3)")
        page.click("#backBtn")
        page.wait_for_selector("#menu:not(.hidden)")
    start_category(page, "s12")
    assert "kid" in page.get_attribute("#game", "class")
    assert "off" in page.get_attribute("#tbar", "class")
    # gumb za čitanje vidi se samo ako preglednik ima hrvatski glas
    has_hr = page.evaluate("() => 'speechSynthesis' in window && speechSynthesis.getVoices().some(v => /^hr/i.test(v.lang))")
    assert page.is_visible("#readBtn") == has_hr
    play_round(page)
    start_category(page, "s34")
    assert "kid" not in (page.get_attribute("#game", "class") or "")


def test_osnovna_cetvrti_razred(page):
    # pitanje s raz "4" otvara 4. razred s Prirodom i društvom i pripremom za nacionalni ispit
    page.evaluate("""() => { const p = window.KV.app.POOL; p.osnovna = (p.osnovna || []).concat([
      {category: 'osnovna', question: 'Koliko je 7 · 8?', answers: ['56', '54', '64'], correct: 0, subj: 'mat', raz: '4'},
      {category: 'osnovna', question: 'Koji je najviši vrh Hrvatske?', answers: ['Dinara', 'Učka', 'Sljeme'], correct: 0, subj: 'pid', raz: '4'}]); }""")
    page.click("#osnovnaBtn")
    page.wait_for_selector("#osnovna:not(.hidden)")
    assert page.locator("#osRaz button").first.inner_text().startswith("4.")
    page.locator("#osRaz button").first.click()
    assert page.locator("#osPred button", has_text="Priroda i društvo").count() == 1
    assert page.is_visible("#osNi") and "4. razred" in page.inner_text("#osNi")
    page.click("#osNi")
    page.wait_for_selector("#game:not(.hidden)")
    assert all(c == "4" for c in page.evaluate("() => window.KV.app.run.map(c => c.src.raz)"))
    play_round(page)


def test_rijec_dana(page):
    page.click("#wordBtn")
    page.wait_for_selector("#word:not(.hidden)")
    if page.is_visible("#wHelpClose"):
        page.click("#wHelpClose")
    page.keyboard.type("abcde")
    page.keyboard.press("Enter")
    assert "popisu" in page.inner_text("#wMsg"), "Izmišljena riječ je prihvaćena"
    for _ in range(5):
        page.keyboard.press("Backspace")
    page.keyboard.type("kamen")
    page.keyboard.press("Enter")
    page.wait_for_timeout(200)
    assert page.locator("#wBoard .wrow").first.locator(".g, .y, .n").count() == 5, "Prava riječ nije prihvaćena"


def test_brzalica(page):
    page.click("#blitzBtn")
    page.click("#blStart")
    for _ in range(5):
        page.click("#blT")
        page.wait_for_timeout(150)
    assert page.inner_text("#blScore").strip()


def test_brzalica_pregled_odgovora(page):
    page.click("#blitzBtn")
    page.click("#blStart")
    for i in range(7):
        page.click("#blT" if i % 2 else "#blF")
        page.wait_for_timeout(120)
    ok, bad = [int(x) for x in __import__("re").findall(r"\d+", page.inner_text("#blScore"))]
    assert ok + bad == 7
    page.evaluate("() => { const n = Date.now; Date.now = () => n() + 61000; }")   # vrijeme istječe
    page.wait_for_selector("#blEnd:not(.hidden)", timeout=3000)
    assert page.is_visible("#blRevBox") and page.is_visible("#blShare") and page.is_visible("#blAgain")
    items = page.locator("#blRev li")
    assert items.count() == 7
    assert page.locator("#blRev li.ok").count() == ok and page.locator("#blRev li.bad").count() == bad
    for k in range(7):
        li = items.nth(k)
        good = "ok" in li.get_attribute("class")
        assert li.locator(".bi .ic-checkc" if good else ".bi .ic-x").count() == 1   # ✅ / ❌ (aplikacija emoji crta kao ikone)
        assert li.locator(".bi").get_attribute("aria-label") == ("Točno odgovoreno" if good else "Netočno odgovoreno")
        assert ("Tvoj odgovor:" in li.inner_text()) != good
        # odgovori su bili redom Netočno, Točno, Netočno…: kod netočnih se vidi igračev odgovor
        if not good:
            assert ("Tvoj odgovor: " + ("Točno" if k % 2 else "Netočno")) in li.inner_text()
    # gumbi ostaju iznad popisa, a popis se lista unutar ekrana
    assert page.evaluate("() => document.getElementById('blAgain').getBoundingClientRect().bottom <= document.getElementById('blRev').getBoundingClientRect().top")
    assert page.evaluate("() => getComputedStyle(document.getElementById('blRev')).overflowY") == "auto"
    page.check("#blOnlyBad")
    assert sum(items.nth(k).is_visible() for k in range(7)) == bad
    page.uncheck("#blOnlyBad")
    assert sum(items.nth(k).is_visible() for k in range(7)) == 7
    # pogrešne tvrdnje su u „Ponovi i zapamti”
    assert page.evaluate("() => Object.keys(JSON.parse(localStorage.getItem('kvizona_review') || '{}')).length") >= (1 if bad else 0)


def test_upis_blazi_i_engleski(page):
    r = page.evaluate("""() => [KV.matches('jelacica', ['Trg bana Jelačića'], 'povijest'),
                                KV.matches('koreja', ['Južna Koreja'], 'geografija'),
                                KV.matches('zeusa', ['Zeus'], 'mitologija'),
                                KV.matches('blue whale', ['The blue whale'], 'zivotinje'),
                                KV.matches('blue whale', ['The blue whale'], 'engleski'),
                                KV.matches('Austrija', ['Australija'], 'geografija'),
                                KV.matches('Iran', ['Irak'], 'geografija')]""")
    assert r == [True, False, True, True, False, False, False]   # engleski ostaje na staroj, strožoj provjeri


def test_karta(page):
    page.click("#kartePick"); page.click("#kartaBtn")
    page.wait_for_selector("#kMenu button", timeout=10000)
    page.locator("#kMenu button").first.click()
    page.wait_for_timeout(500)
    assert page.inner_text("#kTarget").strip(), "Karta nije zadala državu"
    assert page.inner_text("#kProg").startswith("1/")


def test_napredak_i_znacke(page):
    page.click("#progBtn")
    page.wait_for_selector("#napredak:not(.hidden)")
    page.locator("#napredak [data-home]").first.click()
    page.click("#badgeBtn")
    page.wait_for_selector("#badges:not(.hidden)")
    assert page.locator("#badgeList .badge").count() >= 10


# ---------------- preuzimanje samo promjena (lažni Supabase) ----------------
def test_preuzimanje_samo_promjena(browser, site):
    import json
    import urllib.parse
    qs = json.loads((ROOT / "pitanja.json").read_text(encoding="utf-8"))
    db = [{"id": i + 1, "category": q["category"], "data": {k: v for k, v in q.items() if k != "category"},
           "updated_at": "2026-12-01T10:00:00+00:00", "status": "approved"} for i, q in enumerate(qs)]
    log = []
    cors = {"Content-Type": "application/json", "Access-Control-Expose-Headers": "Content-Range", "Access-Control-Allow-Origin": "*"}

    def handle(route, req):
        p = urllib.parse.parse_qs(urllib.parse.urlparse(req.url).query)
        rows = [r for r in db if r["status"] == "approved"]
        total = len(rows)
        if "updated_at" in p and p["updated_at"][0].startswith("gt."):
            rows = [r for r in rows if r["updated_at"] > p["updated_at"][0][3:]]
        if p.get("select", [""])[0] == "updated_at":
            log.append("meta")
            top = max(rows, key=lambda r: r["updated_at"]) if rows else None
            return route.fulfill(status=200, headers=dict(cors, **{"Content-Range": f"0-0/{total}"}),
                                 body=json.dumps([{"updated_at": top["updated_at"]}] if top else []))
        off, lim = int(p.get("offset", ["0"])[0]), int(p.get("limit", ["1000"])[0])
        page = rows[off:off + lim]
        log.append(("promjene" if "updated_at" in p else "sve") + ":" + str(len(page)))
        body = [{k: r[k] for k in ("id", "category", "data", "updated_at")} for r in page]
        route.fulfill(status=200, headers=dict(cors, **{"Content-Range": f"{off}-{off + len(page) - 1}/{len(rows)}"}),
                      body=json.dumps(body, ensure_ascii=False))

    ctx = browser.new_context(service_workers="block")
    ctx.route("**/rest/v1/questions*", handle)
    ctx.route("**/rest/v1/rpc/*", lambda route, req: route.abort())
    pg = ctx.new_page()
    cached = lambda text: pg.evaluate("t => caches.open('kvizona-data').then(c => c.match('pitanja-db.json')).then(r => r.json())"
                                      ".then(a => a.filter(q => q.question === t).length)", text)
    pg.goto(site); pg.wait_for_timeout(4000)
    assert any(x.startswith("sve") for x in log), "Prvi posjet nije preuzeo pitanja"
    log.clear()
    db[0]["data"] = dict(db[0]["data"], question="IZMIJENJENO A"); db[0]["updated_at"] = "2026-12-09T10:00:00+00:00"
    db.append({"id": 999999, "category": "povijest", "data": {"question": "NOVO B", "answers": ["a1", "b2", "c3"], "correct": 0},
               "updated_at": "2026-12-09T10:00:01+00:00", "status": "approved"})
    pg.reload(); pg.wait_for_timeout(4000)
    assert log == ["meta", "promjene:2"], "Trebalo je preuzeti samo 2 promjene, a bilo je: " + str(log)
    assert cached("IZMIJENJENO A") == 1 and cached("NOVO B") == 1
    log.clear()
    db[10]["status"] = "draft"   # pitanje maknuto: kopija se mora preuzeti ispočetka
    pg.reload(); pg.wait_for_timeout(4000)
    assert any(x.startswith("sve") for x in log), "Nakon brisanja pitanja kopija nije osvježena"
    ctx.close()


def test_tjedna_ljestvica_i_blagdani(page):
    page.click("#weekBtn")
    page.wait_for_selector("#week:not(.hidden)")
    page.wait_for_timeout(500)
    assert page.locator("#weekList li").count() >= 1   # bez baze: poruka da se ne može učitati
    import datetime
    d = datetime.date.today()
    if d.month == 12 and d.day <= 26:
        assert page.locator("body.xmas .snow").count() == 1, "Nema blagdanskog snijega"


def test_uvod_za_nove_igrace(browser, site):
    ctx = browser.new_context(viewport={"width": 400, "height": 860}, service_workers="block")
    ctx.route("**/*.supabase.co/**", lambda route, req: route.abort())
    pg = ctx.new_page()
    pg.goto(site)
    pg.wait_for_selector("#uvod:not(.hidden)", timeout=10000)
    for _ in range(2):
        pg.click("#uNext")
    assert pg.inner_text("#uNext") == "Kreni igrati!"
    pg.click("#uNext")
    assert pg.is_hidden("#uvod")
    pg.reload()
    pg.wait_for_selector("#menu:not(.hidden)")
    assert pg.is_hidden("#uvod"), "Uvod se prikazao i drugi put"
    ctx.close()


def test_prikaz_i_uvjeti(page, site):
    page.click("#prikazBtn")
    page.wait_for_selector("#prikaz:not(.hidden)")
    page.click("#pFont button[data-f='xl']")
    page.check("#pContrast")
    page.check("#pStill")
    cls = page.evaluate("document.documentElement.className")
    assert "fs-xl" in cls and "hc" in cls and "still" in cls
    page.reload()
    page.wait_for_selector("#menu:not(.hidden)")
    assert "fs-xl" in page.evaluate("document.documentElement.className"), "Postavka prikaza se nije zapamtila"
    page.click("#prikazBtn"); page.click("#pReset")
    assert "fs-xl" not in page.evaluate("document.documentElement.className")
    page.goto(site + "uvjeti.html")
    assert "Uvjeti korištenja" in page.inner_text("h1")


def test_nacin_voditelja(page):
    """Način voditelja: ekipe, otkrivanje rješenja, bodovi i konačni rezultat."""
    page.click("#vodBtn")
    page.select_option("#vNum", "10")
    page.click("#vStart")
    for i in range(10):
        assert page.is_visible("#vReveal"), "nema gumba za otkrivanje rješenja"
        page.click("#vReveal")
        page.locator("#vWhoBtns button").nth(i % 3).click()
        page.click("#vNext")
    assert page.is_visible("#vEnd"), "nema konačnog rezultata"
    total = sum(int(t.split()[0]) for t in page.locator("#vRank b").all_inner_texts())
    assert total == 100, "zbroj bodova ekipa trebao bi biti 100"


def test_kvizaska_vecer(page):
    """Kratka Obiteljska večer: ekran runde, pitanja, bodovi (finale 20), pobjednik."""
    page.click("#vecBtn")
    page.wait_for_selector("#vVecer:not(.hidden)")
    assert page.locator("#vvList .vvcard").count() == 3
    page.locator("#vvList .vvcard", has_text="Obiteljska").click()
    page.click('#vvVer button[data-v="kratka"]')
    page.click('#vvBoz button[data-b="0"]')                      # obična verzija (u prosincu je zadana božićna)
    assert page.locator("#vvRunde li").count() == 5
    page.click("#vvGo")
    seen = []
    for _ in range(40):
        if page.is_visible("#vEnd"):
            break
        if page.is_visible("#vRound"):
            seen.append(page.inner_text("#vrTitle"))
            assert page.is_visible("#vrScores") != seen[-1].startswith("Finale")   # poredak prije runde, prije finala ne
            page.keyboard.press("Enter")                       # Enter pokreće rundu
            page.wait_for_selector("#vPlay:not(.hidden)")
            continue
        assert not page.is_visible("#vScores")                     # bodovi su skriveni tijekom pitanja
        page.click("#vReveal")
        fin = "Finale" in page.inner_text("#vInfo")
        assert ("+20" if fin else "+10") in page.inner_text("#vWhoTxt")
        page.locator("#vWhoBtns button").first.click()            # prva ekipa uvijek točno
        page.click("#vNext")
    assert page.is_visible("#vEnd"), "nema konačnog rezultata"
    assert len(seen) == 5 and seen[-1].startswith("Finale")
    # poredak se otkriva od zadnjeg mjesta: najprije je vidljiva samo zadnja ekipa
    assert page.locator("#vRank li:visible").count() == 1 and page.inner_text("#vWin") == ""
    assert not page.is_visible("#vSame")
    while page.is_visible("#vRankNext"):
        page.click("#vRankNext")
    assert page.locator("#vRank li:visible").count() == 3
    pts = [int(t.split()[0]) for t in page.locator("#vRank b").all_inner_texts()]
    assert max(pts) == 12 * 10 + 2 * 20, pts                        # kratka: 3+4+2+3 pitanja po 10 b i 2 u finalu po 20 b
    assert "Pobjednik" in page.inner_text("#vWin")
    assert page.is_visible("#vSame") and page.is_visible("#vOther") and not page.is_visible("#vAgain")
    page.click("#vSame")
    page.wait_for_selector("#vRound:not(.hidden)")


def test_vecer_bozicna_i_skolska(page):
    """Božićna verzija Obiteljske večeri bira božićna pitanja; Školska večer bira pitanja uzrasta i predmeta."""
    page.click("#vecBtn")
    page.wait_for_selector("#vVecer:not(.hidden)")
    page.locator("#vvList .vvcard", has_text="Obiteljska").click()
    assert page.is_visible("#vvBoz") and not page.is_visible("#vvUz")
    page.click('#vvVer button[data-v="kratka"]')
    page.click('#vvBoz button[data-b="1"]')
    assert "Blagdanski običaji" in page.inner_text("#vvRunde")
    page.click("#vvGo")
    page.wait_for_selector("#vRound:not(.hidden)")
    assert "bz" in page.get_attribute("#vRound", "class")             # božićni izgled (❄ se prikazuje kao ikona)
    page.keyboard.press("Enter")
    page.wait_for_selector("#vPlay:not(.hidden)")
    q = page.inner_text("#vQ")
    cat = page.evaluate("""q => { const P = window.KV.app.POOL; for(const c in P) for(const x of P[c]) if(x.question === q) return c; return ""; }""", q)
    assert cat == "bozic", (q, cat)
    page.click("#vStop")
    while page.is_visible("#vRankNext"):
        page.click("#vRankNext")
    page.click("#vOther")
    page.locator("#vvList .vvcard", has_text="Školska").click()
    assert page.is_visible("#vvUz") and page.locator("#vvUz button").count() == 4
    page.click('#vvBoz button[data-b="0"]')
    page.click('#vvUz button[data-u="s34"]')
    assert "Matematika" in page.inner_text("#vvRunde")
    page.click("#vvGo")
    page.wait_for_selector("#vRound:not(.hidden)")
    assert "Hrvatski jezik" in page.inner_text("#vrTitle")
    page.keyboard.press("Enter")
    page.wait_for_selector("#vPlay:not(.hidden)")
    q = page.inner_text("#vQ")
    got = page.evaluate("""q => { const P = window.KV.app.POOL; for(const x of (P.s34 || [])) if(x.question === q) return x.subj; return ""; }""", q)
    assert got == "hrv", (q, got)


def test_kaladont(page):
    """Kaladont: lanac od 5 pitanja, svaki odgovor počinje sa zadnja dva slova prethodnog; na kraju značka."""
    page.click("#kalBtn")
    page.click("#kl5")
    prev = None
    for i in range(5):
        q = page.inner_text("#klQ")
        ans = page.evaluate("""q => { const P = window.KV.app.POOL;
            for(const c in P) for(const x of P[c]) if(x.question === q && x.type === "upis") return x.answers[0]; return ""; }""", q)
        assert ans, "pitanje nije iz baze pitanja na upisivanje"
        if prev:
            assert ans.lower()[:2] == prev.lower()[-2:], f"{prev} → {ans} ne poštuje kaladont"
            assert prev[-2:].upper() in page.inner_text("#klHint").upper()
        page.fill("#klIn", ans)
        page.click("#klOk")
        page.click("#klNext")
        prev = ans
    assert "5 od 5" in page.inner_text("#klSum")
    page.click("#kaladont [data-home]")
    page.click("#badgeBtn")
    assert "Kaladontaš" in page.inner_text("#badgeList")
    stats = page.evaluate("JSON.parse(localStorage.getItem('kvizona_stats'))")
    assert stats["kal"] == 1 and stats["got"].get("kal1")


def test_kaladont_preskakanje(page):
    """Kaladont: preskočeno pitanje vraća se odmah nakon sljedećeg, s početkom i krajem odgovora."""
    page.click("#kalBtn"); page.click("#kl5")
    find = """q => { const P = window.KV.app.POOL;
        for(const c in P) for(const x of P[c]) if(x.question === q && x.type === "upis") return x.answers[0]; return ""; }"""
    a1 = page.evaluate(find, page.inner_text("#klQ"))
    page.fill("#klIn", a1); page.click("#klOk"); page.click("#klNext")
    q2 = page.inner_text("#klQ"); page.click("#klLater")
    assert page.inner_text("#klQ") != q2 and not page.is_visible("#klLater")
    a3 = page.evaluate(find, page.inner_text("#klQ"))
    page.fill("#klIn", a3); page.click("#klOk"); page.click("#klNext")
    assert page.inner_text("#klQ") == q2
    hint = page.inner_text("#klHint").upper()
    assert a1[-2:].upper() in hint and a3[:2].upper() in hint and "ZAVRŠAVA" in hint


def test_karta_hrvatske(page):
    """Karta Hrvatske: klik na točno mjesto daje 10 bodova, klik daleko 0; na kraju značka."""
    import math
    lon0, lat1, c = 13.30, 46.62, math.cos(math.radians(44.4)); k = 1000 / ((19.55 - 13.30) * c)
    page.click("#kartePick"); page.click("#hrkBtn"); page.locator(".hklevel").nth(1).click()
    for i in range(10):
        name = page.inner_text("#hkTarget")
        la, lo = page.evaluate("n => window.KVIZONA_HR_MJESTA.find(m => m[0] === n)[3][0]", name)
        if i % 2: la += -0.5 if la > 44.5 else 0.5   # oko 55 km dalje: promašaj (uvijek unutar karte)
        box = page.locator("#hkImg").bounding_box()
        page.mouse.click(box["x"] + (lo - lon0) * c * k / 1000 * box["width"], box["y"] + (lat1 - la) * k / 967 * box["height"])
        fb = page.inner_text("#hkFb")
        assert ("+10 b" in fb) if i % 2 == 0 else ("+0 b" in fb), (name, fb)
        page.click("#hkNext")
    assert page.inner_text("#hkScore").startswith("50")
    stats = page.evaluate("JSON.parse(localStorage.getItem('kvizona_stats'))")
    assert stats["hrk"] == 1 and stats["got"].get("hrk")


def test_gumb_za_temu(page):
    """Gumb sunce/mjesec na početnoj prebacuje temu i pamti izbor."""
    first = page.get_attribute("#themeBtn", "aria-label")
    page.click("#themeBtn")
    cls = page.evaluate("document.documentElement.className")
    assert ("t-light" in cls) or ("t-dark" in cls)
    assert page.get_attribute("#themeBtn", "aria-label") != first
    page.reload(); page.wait_for_selector("#menu:not(.hidden)")
    assert page.evaluate("document.documentElement.className") == cls


def test_dvoboj_uzivo_ekran(page):
    page.click("#dvuBtn")
    assert page.is_visible("#duIntro")
    page.click("#duCreate")                                   # bez imena
    assert "ime" in page.inner_text("#duMsg")
    page.fill("#duName", "Ana"); page.click("#duCreate")      # bez veze sa serverom: jasna poruka, bez rušenja
    page.wait_for_selector("#duMsg:has-text('veze')")
    page.fill("#duCode", "AB"); page.click("#duJoin")
    assert "6 znakova" in page.inner_text("#duMsg")
    page.click("#dvu [data-home]")
    assert page.is_visible("#menu")


def test_nastavnik_zadaca_ekran(page, site):
    # bez prijave: stranica traži prijavu; s prijavom (lažna sesija) otvara se obrazac zadaće s popisom gradiva
    page.goto(site + "dogadjaj.html#zadaca")
    page.wait_for_selector("#vLogin:not(.hidden)")
    page.evaluate("localStorage.setItem('kvizona_sesija', JSON.stringify({access:'x',refresh:'y',exp:Math.floor(Date.now()/1000)+3600,id:'33333333-3333-3333-3333-333333333333',email:'n@t.hr'}))")
    page.reload()
    page.wait_for_selector("#vTask:not(.hidden)")
    values = page.eval_on_selector_all("#tSrc option", "os => os.map(o => o.value)")
    assert "osnovna|8|ni" in values and "matura||mat" in values and any(v.startswith("kat|") for v in values)
    page.click("#tGo")                                         # bez veze sa serverom: poruka, bez rušenja
    page.wait_for_selector("#tMsg.err")


def test_adventski_kalendar(browser, site):
    ctx = browser.new_context(viewport={"width": 400, "height": 860}, service_workers="block")
    ctx.add_init_script("try{ localStorage.setItem('kvizona_uvod', '1'); }catch(e){}")
    pg = ctx.new_page(); errs = []
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.clock.install(time="2026-12-10T10:00:00")                 # 10. prosinca: otvoreno je prvih 10 prozorčića
    pg.route("**/*.supabase.co/**", lambda route, req: route.abort())
    pg.goto(site); pg.wait_for_selector("#menu:not(.hidden)", timeout=15000)
    pg.click("#advBtn"); pg.wait_for_selector("#advent:not(.hidden)")
    assert pg.locator(".advwin.ready").count() == 10 and pg.locator(".advwin.shut").count() == 14
    pg.locator(".advwin").nth(5).click()                          # 6. prosinca: sveti Nikola
    pg.fill("#advInput", "sv nikola"); pg.press("#advInput", "Enter")
    assert "Točno" in pg.inner_text("#advRes") and pg.locator(".advwin.ok").count() == 1
    pg.locator(".advwin").nth(0).click(); pg.fill("#advInput", "krivo"); pg.click("#advGo")
    assert "advent" in pg.inner_text("#advRes") and pg.locator(".advwin.miss").count() == 1
    pg.reload(); pg.wait_for_selector("#menu:not(.hidden)")
    assert "otvoreno 2/24" in pg.inner_text("#advSub")
    assert not errs, errs
    ctx.close()


def test_osnovna_cetvrti_razred_iz_baze(page):
    # pitanja za 4. razred iz SQL-a 58 (bez umetanja): gumb 4. razreda s Hrvatskim, Matematikom i Prirodom i društvom
    page.click("#osnovnaBtn")
    page.wait_for_selector("#osnovna:not(.hidden)")
    assert page.locator("#osRaz button").first.inner_text().startswith("4.")
    page.locator("#osRaz button").first.click()
    for p in ("Hrvatski jezik", "Matematika", "Priroda i društvo"):
        assert page.locator("#osPred button", has_text=p).count() == 1, p
    assert page.is_visible("#osNi")

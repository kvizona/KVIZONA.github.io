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
        seen.add(pg.locator("#options").get_attribute("class") or "abc")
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
    for sel in ["#dailyBtn", "#mixBtn", "#blitzBtn", "#wordBtn", "#kartaBtn"]:
        assert page.is_visible(sel), sel + " nije vidljiv"


@pytest.mark.parametrize("key", ["povijest", "geografija", "s12", "s56", "znanost", "nogomet"])
def test_krug_kategorije(page, key):
    start_category(page, key)
    play_round(page)
    assert "/" in page.inner_text("#final")


def test_teska_pitanja(page):
    # Teško: tragovi, asocijacije, spajanje, poredaj, procjena…
    page.click("#levelBox button[data-l='hard']")
    seen = set()
    for key in ["povijest", "mitologija", "film"]:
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


def test_karta(page):
    page.click("#kartaBtn")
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

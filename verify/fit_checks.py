import functools
import http.server
import pathlib
import re
import socketserver
import threading

from playwright.sync_api import sync_playwright

ROOT = "/workspace/work/thefirstacademy-site"
PORT = 8832
OUT = "/workspace/verify-shots/fit"


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


httpd = socketserver.TCPServer(("127.0.0.1", PORT), functools.partial(Q, directory=ROOT))
threading.Thread(target=httpd.serve_forever, daemon=True).start()
BASE = f"http://127.0.0.1:{PORT}"

fa = pathlib.Path(ROOT, "fit/index.html").read_text(encoding="utf-8")
css = pathlib.Path(ROOT, "assets/fit-20261213.css").read_text(encoding="utf-8")

print("=== 금지어 검사 (fit/) ===")
for word in ["무료", "초1", "gradient", "linear-gradient", "border-left"]:
    hits = fa.count(word) + css.count(word)
    print(f"  {word}: {hits}")
print("  TOMA 등장 문맥:", len(re.findall(r"TOMA", fa)), "회")

print("=== 필수 요소 ===")
for needle in ["032-710-0870", "booking.naver.com/booking/13/bizes/1482868",
               "정원 6명", "GW-6", "1:1 약점 관리", "차주연", "박이슬", "정대원", "곽미화", "고디",
               "60점 미만", "닥터플러스몰", "주말반", "thefirstacademy.kr/fit"]:
    print(f"  {needle}: {fa.count(needle)}")


def run_flow(page, grade, subject, pattern, strength_idx=0):
    page.goto(f"{BASE}/fit/", wait_until="domcontentloaded")
    page.wait_for_timeout(350)
    page.locator(f'.mchip[data-field="grade"][data-value="{grade}"]').click()
    page.locator(f'.mchip[data-field="subject"][data-value="{subject}"]').click()
    page.click("#startBtn")
    page.wait_for_timeout(200)
    for p in pattern:
        if p in ("A", "B"):
            page.locator("#qOpts .mopt").nth(0 if p == "A" else 1).click()
            page.wait_for_timeout(70)
            page.locator("#strengthOpts .mopt").nth(strength_idx).click()
            page.wait_for_timeout(70)
        else:
            page.locator("#qOpts .mopt").nth(int(p)).click()
            page.wait_for_timeout(70)
        page.click("#nextBtn")
        page.wait_for_timeout(120)
    page.wait_for_timeout(600)


errs = []
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 1280, "height": 900})
    pg = ctx.new_page()
    pg.on("pageerror", lambda e: errs.append("PAGEERROR: " + str(e)))
    pg.on("console", lambda m: errs.append("CONSOLE-ERR: " + m.text) if m.type == "error" else None)

    cases = [
        ("all A 강", "g2", "eng", ["A"] * 11 + [0], 0),
        ("all B 강", "g4", "math", ["B"] * 11 + [1], 0),
        ("반반 조금", "g1", "both", ["A", "B", "A", "B", "A", "B", "A", "B", "A", "B", "A", 2], 1),
        ("S높M낮", "g3", "eng", ["A", "B", "A", "B", "B", "A", "A", "B", "A", "B", "A", 1], 0),
        ("S낮M높", "g4", "eng", ["B", "A", "B", "A", "A", "B", "B", "A", "B", "A", "B", 0], 0),
    ]
    for name, g, s, pat, k in cases:
        run_flow(pg, g, s, pat, k)
        print(f"{name}: {pg.inner_text('#typeName')} | {pg.inner_text('#fitNum')} | {pg.inner_text('#fitLabel')}")
        print("   tracks:", pg.locator(".ftrack__name").all_inner_texts())

    # 문항 화면 캡처 (긴 보기 확인)
    pg.goto(f"{BASE}/fit/", wait_until="domcontentloaded")
    pg.wait_for_timeout(300)
    pg.locator('.mchip[data-field="grade"][data-value="g3"]').click()
    pg.locator('.mchip[data-field="subject"][data-value="eng"]').click()
    pg.click("#startBtn")
    for i in range(8):
        pg.locator("#qOpts .mopt").nth(0).click()
        pg.wait_for_timeout(60)
        pg.locator("#strengthOpts .mopt").nth(0).click()
        pg.wait_for_timeout(60)
        pg.click("#nextBtn")
        pg.wait_for_timeout(90)
    pg.wait_for_timeout(300)
    pg.screenshot(path=f"{OUT}/fit-question-long.png")
    for i in range(3):
        pg.locator("#qOpts .mopt").nth(0).click()
        pg.wait_for_timeout(60)
        pg.locator("#strengthOpts .mopt").nth(0).click()
        pg.wait_for_timeout(60)
        pg.click("#nextBtn")
        pg.wait_for_timeout(120)
    pg.wait_for_timeout(300)
    pg.screenshot(path=f"{OUT}/fit-last-question.png")
    pg.locator("#qOpts .mopt").nth(2).click()
    pg.wait_for_timeout(150)
    pg.click("#nextBtn")
    pg.wait_for_timeout(900)
    print("after last question:", pg.inner_text("#typeName"), "|", pg.inner_text("#fitNum"))

    # nav 높이/줄바꿈 (fit, matching, home) 1120 경계 포함
    for label, u in [("fit", f"{BASE}/fit/"), ("matching", f"{BASE}/matching/"), ("home", f"{BASE}/")]:
        for w in (1440, 1280, 1200, 1121, 1100, 900):
            pg.set_viewport_size({"width": w, "height": 900})
            pg.goto(u, wait_until="domcontentloaded")
            pg.wait_for_timeout(250)
            info = pg.evaluate("""() => {
                const nav = document.querySelector('.nav');
                const burger = document.querySelector('.burger');
                const hidden = getComputedStyle(nav).display === 'none';
                const links = [...nav.querySelectorAll('a')];
                const tops = [...new Set(links.map(a => Math.round(a.getBoundingClientRect().top)))];
                return {navHidden: hidden, burgerShown: getComputedStyle(burger).display !== 'none',
                        n: links.length, rows: tops.length, h: Math.round(nav.getBoundingClientRect().height)};
            }""")
            flag = "" if (info["navHidden"] or info["rows"] == 1) else "  <-- WRAP!"
            print(f"nav {label} @{w}: {info}{flag}")
            if w in (1280, 1121, 1100):
                pg.screenshot(path=f"{OUT}/nav-{label}-{w}.png", clip={"x": 0, "y": 0, "width": w, "height": 90})

    # 홈 가이드 카드 3개
    pg.set_viewport_size({"width": 1280, "height": 900})
    pg.goto(f"{BASE}/", wait_until="domcontentloaded")
    pg.wait_for_timeout(400)
    pg.locator("#guide").scroll_into_view_if_needed()
    pg.wait_for_timeout(500)
    pg.screenshot(path=f"{OUT}/home-guide.png")
    print("home linkcards:", pg.locator(".linkcard h3").all_inner_texts())

    # matching 결과 화면 교차 링크
    pg.goto(f"{BASE}/matching/", wait_until="domcontentloaded")
    pg.wait_for_timeout(300)
    print("matching /fit/ links:", pg.locator('a[href="/fit/"]').count())

    # 모바일
    m = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, device_scale_factor=2)
    mp = m.new_page()
    mp.on("pageerror", lambda e: errs.append("M-PAGEERROR: " + str(e)))
    mp.on("console", lambda mm: errs.append("M-CONSOLE-ERR: " + mm.text) if mm.type == "error" else None)
    mp.goto(f"{BASE}/fit/", wait_until="domcontentloaded")
    mp.wait_for_timeout(400)
    run_flow(mp, "g3", "both", ["A", "A", "A", "B", "A", "A", "B", "A", "A", "A", "B", 2], 0)
    print("mobile:", mp.inner_text("#typeName"), "overflow:", mp.evaluate("() => document.documentElement.scrollWidth"))
    with mp.expect_download() as dl:
        mp.click("#saveCardBtn", force=True)
    dl.value.save_as(f"{OUT}/fit-card-mobile.png")
    print("mobile card:", dl.value.suggested_filename)

    print("ERRORS:", errs)
    b.close()

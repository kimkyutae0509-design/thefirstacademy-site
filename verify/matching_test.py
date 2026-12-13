import functools
import http.server
import socketserver
import threading

from playwright.sync_api import sync_playwright

ROOT = "/workspace/work/thefirstacademy-site"
PORT = 8813


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


httpd = socketserver.TCPServer(("127.0.0.1", PORT), functools.partial(Q, directory=ROOT))
threading.Thread(target=httpd.serve_forever, daemon=True).start()
URL = f"http://127.0.0.1:{PORT}/matching/"


def run_flow(page, gender, grade, choose_idx, env_type, shot=None):
    page.goto(URL, wait_until="domcontentloaded")
    page.wait_for_timeout(500)
    page.locator(f'.mchip[data-field="gender"][data-value="{gender}"]').click()
    page.locator(f'.mchip[data-field="grade"][data-value="{grade}"]').click()
    page.click("#startBtn")
    page.wait_for_timeout(300)
    for i in range(8):
        btns = page.locator("#qOpts .mopt")
        btns.nth(choose_idx[i] if isinstance(choose_idx, list) else choose_idx % 2).click()
        page.wait_for_timeout(120)
        page.locator("#strengthOpts .mopt").nth(i % 2).click()
        page.wait_for_timeout(120)
        page.click("#nextBtn")
        page.wait_for_timeout(200)
    # level 4
    for i in range(4):
        page.locator("#qOpts .mopt").nth(i % 3).click()
        page.wait_for_timeout(100)
        page.click("#nextBtn")
        page.wait_for_timeout(150)
    # env 2
    page.locator("#qOpts .mopt").nth(1).click()
    page.wait_for_timeout(100)
    page.click("#nextBtn")
    page.wait_for_timeout(150)
    if env_type == "same":
        page.locator("#qOpts .mopt").nth(1).click()
    elif env_type == "coed":
        page.locator("#qOpts .mopt").nth(2).click()
    else:
        page.locator("#qOpts .mopt").nth(0).click()
    page.wait_for_timeout(100)
    page.click("#nextBtn")
    page.wait_for_timeout(900)
    if shot:
        page.screenshot(path=shot, full_page=False)
    return page


errs = []
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 1280, "height": 900})
    pg = ctx.new_page()
    pg.on("pageerror", lambda e: errs.append("PAGEERROR: " + str(e)))
    pg.on("console", lambda m: errs.append("CONSOLE-ERR: " + m.text) if m.type == "error" else None)

    # 남학생, 중3, 공학 선호
    run_flow(pg, "male", "m3", [0, 0, 0, 0, 0, 0, 1, 0], "coed", "verify-shots/matching-male.png")
    print("male:", pg.inner_text("#typeName"), "|", pg.inner_text("#matchSub"))
    names = pg.locator(".match__name").all_inner_texts()
    print("  matches:", names)
    print("  axes:", pg.inner_text("#typeAxes").replace("\n", " "))
    print("  newnote:", pg.inner_text("#newSchoolsNote")[:120].replace("\n", " "))

    # 여학생, 중2, 같은 성별 선호
    run_flow(pg, "female", "m2", [1, 1, 1, 1, 1, 1, 0, 1], "same", "verify-shots/matching-female.png")
    print("female:", pg.inner_text("#typeName"), "|", pg.inner_text("#matchSub"))
    print("  matches:", pg.locator(".match__name").all_inner_texts())

    # 카드 저장 (다운로드)
    with pg.expect_download() as dl:
        pg.click("#saveCardBtn")
    d = dl.value
    d.save_as("/workspace/verify-shots/matching-card.png")
    print("card downloaded:", d.suggested_filename)

    # 모바일 화면
    m = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, device_scale_factor=2)
    mp = m.new_page()
    mp.on("pageerror", lambda e: errs.append("M-PAGEERROR: " + str(e)))
    mp.on("console", lambda mm: errs.append("M-CONSOLE-ERR: " + mm.text) if mm.type == "error" else None)
    run_flow(mp, "male", "m2", [0, 1, 0, 1, 1, 0, 0, 1], "any", None)
    mp.screenshot(path="verify-shots/matching-mobile-result.png", full_page=False)
    print("mobile:", mp.inner_text("#typeName"), mp.locator(".match__name").all_inner_texts())
    mp.locator(".mtype").scroll_into_view_if_needed()
    mp.screenshot(path="verify-shots/matching-mobile-card.png", full_page=False)

    print("ERRORS:", errs)
    b.close()

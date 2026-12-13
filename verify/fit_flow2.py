import functools
import http.server
import socketserver
import threading

from playwright.sync_api import sync_playwright

ROOT = "/workspace/work/thefirstacademy-site"
PORT = 8841
OUT = "/workspace/verify-shots/fit"


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


httpd = socketserver.TCPServer(("127.0.0.1", PORT), functools.partial(Q, directory=ROOT))
threading.Thread(target=httpd.serve_forever, daemon=True).start()
BASE = f"http://127.0.0.1:{PORT}"

errs = []
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 1280, "height": 900})
    pg = ctx.new_page()
    pg.on("pageerror", lambda e: errs.append("ERR: " + str(e)))
    pg.on("console", lambda m: errs.append("CONSOLE: " + m.text) if m.type == "error" else None)

    pg.goto(f"{BASE}/fit/", wait_until="domcontentloaded")
    pg.wait_for_timeout(400)
    pg.locator('.mchip[data-field="grade"][data-value="g2"]').click()
    pg.locator('.mchip[data-field="subject"][data-value="both"]').click()
    pg.click("#startBtn")
    pg.wait_for_timeout(700)
    pg.screenshot(path=f"{OUT}/fit-q1-after-scroll.png")

    # 진행 표시가 화면에 보이는지
    for sel in ["#progressText", ".mprog"]:
        box = pg.locator(sel).bounding_box()
        print(sel, box)

    # 앞으로 가기/뒤로 가기 답 유지 확인
    pg.locator("#qOpts .mopt").nth(1).click()
    pg.wait_for_timeout(80)
    pg.locator("#strengthOpts .mopt").nth(0).click()
    pg.wait_for_timeout(80)
    pg.click("#nextBtn")
    pg.wait_for_timeout(400)
    pg.click("#backBtn")
    pg.wait_for_timeout(400)
    print("back keeps answer:", pg.locator("#qOpts .mopt.is-on").inner_text().replace("\n", " "),
          "| strength on:", pg.locator("#strengthOpts .mopt.is-on").count())

    # 다시 하기 → 시작 화면, 학년/과목 유지
    pg.locator("#qOpts .mopt").nth(0).click()
    pg.wait_for_timeout(80)
    pg.locator("#strengthOpts .mopt").nth(0).click()
    for _ in range(11):
        pg.click("#nextBtn")
        pg.wait_for_timeout(200)
        pg.locator("#qOpts .mopt").nth(0).click()
        pg.wait_for_timeout(120)
        if pg.locator("#strengthOpts .mopt").count() and pg.locator("#qStrength.is-on").count():
            pg.locator("#strengthOpts .mopt").nth(0).click()
            pg.wait_for_timeout(100)
    pg.click("#nextBtn")
    pg.wait_for_timeout(900)
    print("result:", pg.inner_text("#typeName"), pg.inner_text("#fitNum"))
    print("share text:", pg.evaluate("() => document.querySelector('#copyBtn') && 'ok'"))

    # 결과 링크 복사(클립보드 권한 없음 → 상태 문구)
    pg.click("#copyBtn")
    pg.wait_for_timeout(500)
    print("copy status:", pg.inner_text("#shareStatus"))

    pg.click("#restartBtn")
    pg.wait_for_timeout(600)
    print("restart: start visible =", pg.locator("#stepStart.is-on").count(),
          "| grade kept =", pg.locator('.mchip[data-field="grade"].is-on').inner_text(),
          "| subject kept =", pg.locator('.mchip[data-field="subject"].is-on').inner_text())

    # matching 회귀 테스트
    pg.goto(f"{BASE}/matching/", wait_until="domcontentloaded")
    pg.wait_for_timeout(400)
    pg.locator('.mchip[data-field="gender"][data-value="female"]').click()
    pg.locator('.mchip[data-field="grade"][data-value="m2"]').click()
    pg.click("#startBtn")
    pg.wait_for_timeout(300)
    for i in range(8):
        pg.locator("#qOpts .mopt").nth(i % 2).click()
        pg.wait_for_timeout(60)
        pg.locator("#strengthOpts .mopt").nth(i % 2).click()
        pg.wait_for_timeout(60)
        pg.click("#nextBtn")
        pg.wait_for_timeout(90)
    for i in range(4):
        pg.locator("#qOpts .mopt").nth(i % 3).click()
        pg.wait_for_timeout(60)
        pg.click("#nextBtn")
        pg.wait_for_timeout(90)
    pg.locator("#qOpts .mopt").nth(0).click()
    pg.wait_for_timeout(60)
    pg.click("#nextBtn")
    pg.wait_for_timeout(90)
    pg.locator("#qOpts .mopt").nth(0).click()
    pg.wait_for_timeout(60)
    pg.click("#nextBtn")
    pg.wait_for_timeout(900)
    print("matching result:", pg.inner_text("#typeName"), "| matches:", pg.locator(".match__name").all_inner_texts())
    print("matching cross-link visible:", pg.locator('a[href="/fit/"]').count())
    pg.locator(".mnext-cards").last.scroll_into_view_if_needed()
    pg.wait_for_timeout(300)
    pg.screenshot(path=f"{OUT}/matching-crosslink.png")

    # 모바일 fit 시작 화면
    m = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, device_scale_factor=2)
    mp = m.new_page()
    mp.on("pageerror", lambda e: errs.append("MERR: " + str(e)))
    mp.goto(f"{BASE}/fit/", wait_until="domcontentloaded")
    mp.wait_for_timeout(400)
    mp.locator("#test").scroll_into_view_if_needed()
    mp.wait_for_timeout(300)
    mp.screenshot(path=f"{OUT}/fit-mobile-test.png")

    print("ERRORS:", errs)
    b.close()

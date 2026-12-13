import functools
import http.server
import socketserver
import threading

from playwright.sync_api import sync_playwright

ROOT = "/workspace/work/thefirstacademy-site"
PORT = 8817


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


httpd = socketserver.TCPServer(("127.0.0.1", PORT), functools.partial(Q, directory=ROOT))
threading.Thread(target=httpd.serve_forever, daemon=True).start()
BASE = f"http://127.0.0.1:{PORT}"

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 1280, "height": 900})
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append("PAGEERROR: " + str(e)))
    pg.on("console", lambda m: errs.append("CONSOLE-ERR: " + m.text) if m.type == "error" else None)

    # 히어로 + 시작 화면
    pg.goto(BASE + "/matching/", wait_until="domcontentloaded")
    pg.wait_for_timeout(700)
    pg.screenshot(path="verify-shots/matching-hero.png")
    pg.locator("#test").scroll_into_view_if_needed()
    pg.wait_for_timeout(300)
    pg.screenshot(path="verify-shots/matching-start.png")

    # 문항 화면 (2번째 문항까지)
    pg.locator('.mchip[data-field="gender"][data-value="male"]').click()
    pg.locator('.mchip[data-field="grade"][data-value="m3"]').click()
    pg.click("#startBtn")
    pg.wait_for_timeout(300)
    pg.screenshot(path="verify-shots/matching-quiz1.png")
    pg.locator("#qOpts .mopt").nth(0).click()
    pg.wait_for_timeout(250)
    pg.screenshot(path="verify-shots/matching-quiz-strength.png")

    # 하단 데이터 섹션
    pg.locator("#schools").scroll_into_view_if_needed()
    pg.wait_for_timeout(300)
    pg.screenshot(path="verify-shots/matching-schools.png")
    pg.evaluate("window.scrollBy(0, 900)")
    pg.wait_for_timeout(300)
    pg.screenshot(path="verify-shots/matching-schools2.png")

    # 데스크톱 폭 1100에서 헤더 nav 확인
    ctx2 = b.new_context(viewport={"width": 1120, "height": 800})
    pg2 = ctx2.new_page()
    pg2.goto(BASE + "/", wait_until="domcontentloaded")
    pg2.wait_for_timeout(500)
    pg2.screenshot(path="verify-shots/index-1120-nav.png", clip={"x": 0, "y": 0, "width": 1120, "height": 120})

    # 모바일: 시작 + 결과 카드 + 학교 데이터
    m = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, device_scale_factor=2)
    mp = m.new_page()
    mp.on("pageerror", lambda e: errs.append("M-PAGEERROR: " + str(e)))
    mp.on("console", lambda mm: errs.append("M-CONSOLE-ERR: " + mm.text) if mm.type == "error" else None)
    mp.goto(BASE + "/matching/", wait_until="domcontentloaded")
    mp.wait_for_timeout(600)
    mp.screenshot(path="verify-shots/matching-m-hero.png")
    mp.locator('.mchip[data-field="gender"][data-value="female"]').click()
    mp.locator('.mchip[data-field="grade"][data-value="m2"]').click()
    mp.click("#startBtn")
    mp.wait_for_timeout(300)
    mp.screenshot(path="verify-shots/matching-m-quiz.png")

    print("ERRORS:", errs)
    b.close()

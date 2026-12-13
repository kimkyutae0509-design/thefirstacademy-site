import functools
import http.server
import socketserver
import threading

from playwright.sync_api import sync_playwright

ROOT = "/workspace/work/thefirstacademy-site"
PORT = 8822
OUT = "/workspace/verify-shots/fit"


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


httpd = socketserver.TCPServer(("127.0.0.1", PORT), functools.partial(Q, directory=ROOT))
threading.Thread(target=httpd.serve_forever, daemon=True).start()
URL = f"http://127.0.0.1:{PORT}/fit/"


def run_flow(page, grade, subject, pattern, strength_idx=0):
    page.goto(URL, wait_until="domcontentloaded")
    page.wait_for_timeout(400)
    page.locator(f'.mchip[data-field="grade"][data-value="{grade}"]').click()
    page.locator(f'.mchip[data-field="subject"][data-value="{subject}"]').click()
    page.click("#startBtn")
    page.wait_for_timeout(250)
    for p in pattern:
        if p in ("A", "B"):
            page.locator("#qOpts .mopt").nth(0 if p == "A" else 1).click()
            page.wait_for_timeout(80)
            page.locator("#strengthOpts .mopt").nth(strength_idx).click()
            page.wait_for_timeout(80)
        else:
            page.locator("#qOpts .mopt").nth(int(p)).click()
            page.wait_for_timeout(80)
        page.click("#nextBtn")
        page.wait_for_timeout(130)
    page.wait_for_timeout(700)


with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 1280, "height": 900})
    pg = ctx.new_page()
    run_flow(pg, "g2", "both", ["A", "A", "A", "B", "A", "A", "B", "A", "A", "A", "B", 0], 0)
    print("type:", pg.inner_text("#typeName"), pg.inner_text("#fitNum"))
    pg.screenshot(path=f"{OUT}/full-desktop.png", full_page=True)

    m = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, device_scale_factor=2)
    mp = m.new_page()
    run_flow(mp, "g3", "both", ["A", "A", "A", "B", "A", "A", "B", "A", "A", "A", "B", 2], 0)
    mp.screenshot(path=f"{OUT}/full-mobile.png", full_page=True)
    print("mobile type:", mp.inner_text("#typeName"))
    print("mobile width overflow:", mp.evaluate("() => document.documentElement.scrollWidth"))
    b.close()

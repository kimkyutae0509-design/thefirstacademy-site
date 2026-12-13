import functools
import http.server
import socketserver
import threading

from playwright.sync_api import sync_playwright

ROOT = "/workspace/work/thefirstacademy-site"
PORT = 8829


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


httpd = socketserver.TCPServer(("127.0.0.1", PORT), functools.partial(Q, directory=ROOT))
threading.Thread(target=httpd.serve_forever, daemon=True).start()
URL = f"http://127.0.0.1:{PORT}/matching/"


def flow(pg):
    pg.goto(URL, wait_until="domcontentloaded")
    pg.wait_for_timeout(400)
    pg.locator('.mchip[data-field="gender"][data-value="female"]').click()
    pg.locator('.mchip[data-field="grade"][data-value="m3"]').click()
    pg.locator('.mchip[data-field="mbti"][data-value="ENFJ"]').click()
    pg.click("#startBtn")
    pg.wait_for_timeout(200)
    for i in range(8):
        pg.locator("#qOpts .mopt").nth(i % 2).click()
        pg.wait_for_timeout(60)
        pg.locator("#strengthOpts .mopt").nth(0).click()
        pg.wait_for_timeout(60)
        pg.click("#nextBtn")
        pg.wait_for_timeout(120)
    for i in range(4):
        pg.locator("#qOpts .mopt").nth(0 if i == 0 else 1).click()
        pg.wait_for_timeout(60)
        pg.click("#nextBtn")
        pg.wait_for_timeout(120)
    pg.locator("#qOpts .mopt").nth(1).click()
    pg.click("#nextBtn")
    pg.wait_for_timeout(120)
    pg.locator("#qOpts .mopt").nth(0).click()
    pg.click("#nextBtn")
    pg.wait_for_timeout(900)


with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 1280, "height": 1000})
    pg = ctx.new_page()
    flow(pg)
    pg.screenshot(path="verify-shots/result-1.png")
    pg.evaluate("window.scrollBy(0, 950)")
    pg.wait_for_timeout(300)
    pg.screenshot(path="verify-shots/result-2.png")
    pg.evaluate("window.scrollBy(0, 950)")
    pg.wait_for_timeout(300)
    pg.screenshot(path="verify-shots/result-3.png")
    pg.evaluate("window.scrollBy(0, 950)")
    pg.wait_for_timeout(300)
    pg.screenshot(path="verify-shots/result-4.png")

    m = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, device_scale_factor=2)
    mp = m.new_page()
    flow(mp)
    mp.screenshot(path="verify-shots/m-result-1.png")
    mp.evaluate("window.scrollBy(0, 780)")
    mp.wait_for_timeout(250)
    mp.screenshot(path="verify-shots/m-result-2.png")
    mp.evaluate("window.scrollBy(0, 780)")
    mp.wait_for_timeout(250)
    mp.screenshot(path="verify-shots/m-result-3.png")
    b.close()
    print("ok")

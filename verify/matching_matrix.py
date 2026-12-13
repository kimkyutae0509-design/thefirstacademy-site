import functools
import http.server
import socketserver
import threading

from playwright.sync_api import sync_playwright

ROOT = "/workspace/work/thefirstacademy-site"
PORT = 8825


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


httpd = socketserver.TCPServer(("127.0.0.1", PORT), functools.partial(Q, directory=ROOT))
threading.Thread(target=httpd.serve_forever, daemon=True).start()
URL = f"http://127.0.0.1:{PORT}/matching/"


def flow(pg, gender, grade, sides, strengths, level, commute, stype):
    pg.goto(URL, wait_until="domcontentloaded")
    pg.wait_for_timeout(300)
    pg.locator(f'.mchip[data-field="gender"][data-value="{gender}"]').click()
    pg.locator(f'.mchip[data-field="grade"][data-value="{grade}"]').click()
    pg.click("#startBtn")
    pg.wait_for_timeout(200)
    for i in range(8):
        pg.locator("#qOpts .mopt").nth(sides[i]).click()
        pg.wait_for_timeout(60)
        pg.locator("#strengthOpts .mopt").nth(strengths[i]).click()
        pg.wait_for_timeout(60)
        pg.click("#nextBtn")
        pg.wait_for_timeout(120)
    for i in range(4):
        pg.locator("#qOpts .mopt").nth(level[i]).click()
        pg.wait_for_timeout(60)
        pg.click("#nextBtn")
        pg.wait_for_timeout(120)
    pg.locator("#qOpts .mopt").nth(commute).click()
    pg.click("#nextBtn")
    pg.wait_for_timeout(120)
    pg.locator("#qOpts .mopt").nth(stype).click()
    pg.click("#nextBtn")
    pg.wait_for_timeout(700)
    return pg.inner_text("#typeName"), pg.locator(".match__name").all_inner_texts(), pg.locator(".match__score").all_inner_texts()


with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 1280, "height": 900})
    pg = ctx.new_page()
    cases = [
        ("여/중3, 경쟁·자기주도·내신·근거리", "female", "m3", [0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0], 0, 0),
        ("남/중2, 안정·관리·탐구·환경", "male", "m2", [1, 1, 1, 1, 1, 1, 1, 1], [1, 1, 1, 1, 1, 1, 1, 1], [1, 1, 1, 1], 1, 0),
        ("여/중3, 경쟁·자기주도·탐구·환경, 상위", "female", "m3", [0, 0, 0, 0, 1, 1, 1, 1], [0, 0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 1], 1, 0),
        ("남/중3, 경쟁·관리·내신·근거리, 중위", "male", "m3", [0, 0, 1, 1, 0, 0, 0, 0], [1, 1, 0, 0, 0, 0, 0, 0], [2, 1, 1, 1], 0, 0),
    ]
    for label, g, gr, sides, strengths, level, commute, stype in cases:
        t, names, scores = flow(pg, g, gr, sides, strengths, level, commute, stype)
        print(label)
        print("  ", t, "|", list(zip(names, scores)))
    b.close()

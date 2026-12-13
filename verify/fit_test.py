import functools
import http.server
import socketserver
import threading

from playwright.sync_api import sync_playwright

ROOT = "/workspace/work/thefirstacademy-site"
PORT = 8821
OUT = "/workspace/verify-shots/fit"


class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass


httpd = socketserver.TCPServer(("127.0.0.1", PORT), functools.partial(Q, directory=ROOT))
threading.Thread(target=httpd.serve_forever, daemon=True).start()
URL = f"http://127.0.0.1:{PORT}/fit/"


def run_flow(page, grade, subject, pattern, strength_idx=0, shot=None):
    """pattern: list of 12 entries; 'A'/'B' for axis questions, 0-2 for concern."""
    page.goto(URL, wait_until="domcontentloaded")
    page.wait_for_timeout(400)
    page.locator(f'.mchip[data-field="grade"][data-value="{grade}"]').click()
    page.locator(f'.mchip[data-field="subject"][data-value="{subject}"]').click()
    page.click("#startBtn")
    page.wait_for_timeout(250)
    for i, p in enumerate(pattern):
        if p in ("A", "B"):
            page.locator("#qOpts .mopt").nth(0 if p == "A" else 1).click()
            page.wait_for_timeout(90)
            page.locator("#strengthOpts .mopt").nth(strength_idx).click()
            page.wait_for_timeout(90)
        else:
            page.locator("#qOpts .mopt").nth(int(p)).click()
            page.wait_for_timeout(90)
        page.click("#nextBtn")
        page.wait_for_timeout(140)
    page.wait_for_timeout(700)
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

    # 1) 모두 A · 매우 그렇다 → 가장 밀착형
    run_flow(pg, "g2", "eng", ["A"] * 11 + [0], 0, f"{OUT}/fit-desktop-A.png")
    print("ALL-A:", pg.inner_text("#typeName"), "|", pg.inner_text("#fitNum"), "|", pg.inner_text("#fitStyle"))
    print("   axes:", pg.inner_text("#typeAxes").replace("\n", " "))
    print("   tracks:", pg.locator(".ftrack__name").all_inner_texts())
    print("   points:", pg.locator(".fpoint b").all_inner_texts())

    # 2) 모두 B · 매우 그렇다 → 대형 강의 자기주도
    run_flow(pg, "g4", "math", ["B"] * 11 + [1], 0)
    print("ALL-B:", pg.inner_text("#typeName"), "|", pg.inner_text("#fitNum"), "|", pg.inner_text("#fitLabel"))
    print("   honest:", pg.locator("#fitHonest").inner_text()[:60].replace("\n", " "))
    print("   tracks:", pg.locator(".ftrack__name").all_inner_texts())

    # 3) 반반 · 조금 그렇다 → 균형
    half = ["A", "B", "A", "B", "A", "B", "A", "B", "A", "B", "A", 2]
    run_flow(pg, "g1", "both", half, 1, f"{OUT}/fit-desktop-mid.png")
    print("HALF:", pg.inner_text("#typeName"), "|", pg.inner_text("#fitNum"), "|", pg.inner_text("#fitLabel"))
    print("   tracks:", pg.locator(".ftrack__name").all_inner_texts())

    # 4) 카드 저장
    with pg.expect_download() as dl:
        pg.click("#saveCardBtn")
    d = dl.value
    d.save_as(f"{OUT}/fit-card.png")
    print("card:", d.suggested_filename)
    pg.locator(".mtype").scroll_into_view_if_needed()
    pg.wait_for_timeout(300)
    pg.screenshot(path=f"{OUT}/fit-result-top.png")

    # 5) nav 한 줄 여부 (fit / matching / home)
    for label, u in [("fit", URL), ("matching", f"http://127.0.0.1:{PORT}/matching/"),
                     ("home", f"http://127.0.0.1:{PORT}/")]:
        for w in (1280, 1120, 1050):
            pg.set_viewport_size({"width": w, "height": 900})
            pg.goto(u, wait_until="domcontentloaded")
            pg.wait_for_timeout(300)
            box = pg.evaluate("""() => {
                const nav = document.querySelector('.nav');
                if (!nav) return null;
                const links = [...nav.querySelectorAll('a')];
                const tops = links.map(a => Math.round(a.getBoundingClientRect().top));
                const nw = Math.round(nav.getBoundingClientRect().width);
                const avail = Math.round(nav.parentElement.getBoundingClientRect().width);
                return {n: links.length, tops: [...new Set(tops)], navW: nw, availW: avail,
                        navH: Math.round(nav.getBoundingClientRect().height)};
            }""")
            print(f"nav {label} @{w}:", box)
            pg.screenshot(path=f"{OUT}/nav-{label}-{w}.png", clip={"x": 0, "y": 0, "width": w, "height": 90})

    # 6) 모바일
    m = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, device_scale_factor=2)
    mp = m.new_page()
    mp.on("pageerror", lambda e: errs.append("M-PAGEERROR: " + str(e)))
    mp.on("console", lambda mm: errs.append("M-CONSOLE-ERR: " + mm.text) if mm.type == "error" else None)
    mp.goto(URL, wait_until="domcontentloaded")
    mp.wait_for_timeout(500)
    mp.screenshot(path=f"{OUT}/fit-mobile-start.png")
    run_flow(mp, "g3", "both", ["A"] * 11 + [2], 0, None)
    print("mobile:", mp.inner_text("#typeName"), mp.locator(".ftrack__name").all_inner_texts())
    mp.locator(".mtype").scroll_into_view_if_needed()
    mp.wait_for_timeout(300)
    mp.screenshot(path=f"{OUT}/fit-mobile-result.png")
    mp.locator("#fitBar").scroll_into_view_if_needed()
    mp.wait_for_timeout(300)
    mp.screenshot(path=f"{OUT}/fit-mobile-fit.png")

    print("ERRORS:", errs)
    b.close()

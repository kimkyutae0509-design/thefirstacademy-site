import sys

from playwright.sync_api import sync_playwright

BASE = "https://thefirstacademy.kr"
OUT = "/workspace/verify-shots/fit"

errs = []
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 1280, "height": 900})
    pg = ctx.new_page()
    pg.on("pageerror", lambda e: errs.append("ERR: " + str(e)))
    pg.on("console", lambda m: errs.append("CONSOLE: " + m.text) if m.type == "error" else None)

    r = pg.goto(f"{BASE}/fit/", wait_until="domcontentloaded")
    print("status:", r.status, "| title:", pg.title())
    pg.wait_for_timeout(800)

    pg.locator('.mchip[data-field="grade"][data-value="g2"]').click()
    pg.locator('.mchip[data-field="subject"][data-value="eng"]').click()
    pg.click("#startBtn")
    pg.wait_for_timeout(400)
    for i in range(11):
        pg.locator("#qOpts .mopt").nth(0).click()
        pg.wait_for_timeout(70)
        pg.locator("#strengthOpts .mopt").nth(0).click()
        pg.wait_for_timeout(70)
        pg.click("#nextBtn")
        pg.wait_for_timeout(120)
    pg.locator("#qOpts .mopt").nth(0).click()
    pg.wait_for_timeout(120)
    pg.click("#nextBtn")
    pg.wait_for_timeout(1200)
    print("live result:", pg.inner_text("#typeName"), "|", pg.inner_text("#fitNum"), "|", pg.inner_text("#fitStyle"))
    pg.screenshot(path=f"{OUT}/live-result.png")

    with pg.expect_download() as dl:
        pg.click("#saveCardBtn")
    dl.value.save_as(f"{OUT}/live-card.png")
    print("card:", dl.value.suggested_filename)

    # 사이트맵 · 서비스워커
    for path in ["/sitemap.xml", "/sw.js", "/matching/", "/"]:
        rr = pg.goto(BASE + path, wait_until="domcontentloaded")
        body = pg.content()
        print(path, rr.status, ("fit" in body) if path in ("/sitemap.xml", "/sw.js") else "")

    # 홈 · 고교매칭에서 /fit/ 링크
    pg.goto(f"{BASE}/", wait_until="domcontentloaded")
    pg.wait_for_timeout(600)
    print("home fit links:", pg.locator('a[href="fit/"], a[href="/fit/"]').count())
    pg.goto(f"{BASE}/matching/", wait_until="domcontentloaded")
    pg.wait_for_timeout(500)
    print("matching fit links:", pg.locator('a[href="/fit/"]').count())

    # 모바일 라이브
    m = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, device_scale_factor=2)
    mp = m.new_page()
    mp.on("pageerror", lambda e: errs.append("MERR: " + str(e)))
    mp.goto(f"{BASE}/fit/", wait_until="domcontentloaded")
    mp.wait_for_timeout(700)
    mp.screenshot(path=f"{OUT}/live-mobile.png")
    print("mobile overflow:", mp.evaluate("() => document.documentElement.scrollWidth"))

    print("ERRORS:", errs)
    b.close()

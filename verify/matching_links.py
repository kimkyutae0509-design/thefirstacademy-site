from playwright.sync_api import sync_playwright

URL = "https://thefirstacademy.kr/matching/"

with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 1280, "height": 950})
    pg = ctx.new_page()
    errs = []
    pg.on("pageerror", lambda e: errs.append("PAGEERROR " + str(e)))
    pg.on("console", lambda m: errs.append("CONSOLE " + m.text) if m.type == "error" else None)
    pg.goto(URL, wait_until="domcontentloaded")
    pg.wait_for_timeout(1200)

    hrefs = pg.eval_on_selector_all("a[href^='/']", "els => [...new Set(els.map(e => e.getAttribute('href')))]")
    print("internal links:", hrefs)
    for h in hrefs:
        r = pg.request.get("https://thefirstacademy.kr" + h.split("#")[0])
        print(h, r.status)

    m = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, device_scale_factor=2)
    mp = m.new_page()
    mp.on("pageerror", lambda e: errs.append("M " + str(e)))
    mp.goto(URL, wait_until="domcontentloaded")
    mp.wait_for_timeout(1000)
    print("mobile overflow:", mp.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth"))
    print("ERRORS:", errs)
    b.close()

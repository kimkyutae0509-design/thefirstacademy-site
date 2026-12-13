from playwright.sync_api import sync_playwright

URL = "https://thefirstacademy.kr/matching/"


def flow(pg, gender, grade, sides):
    pg.goto(URL, wait_until="domcontentloaded", timeout=60000)
    pg.wait_for_timeout(1200)
    pg.locator(f'.mchip[data-field="gender"][data-value="{gender}"]').click()
    pg.locator(f'.mchip[data-field="grade"][data-value="{grade}"]').click()
    pg.click("#startBtn")
    pg.wait_for_timeout(300)
    for i in range(8):
        pg.locator("#qOpts .mopt").nth(sides[i]).click()
        pg.wait_for_timeout(80)
        pg.locator("#strengthOpts .mopt").nth(i % 2).click()
        pg.wait_for_timeout(80)
        pg.click("#nextBtn")
        pg.wait_for_timeout(150)
    for i in range(4):
        pg.locator("#qOpts .mopt").nth(i % 3).click()
        pg.wait_for_timeout(80)
        pg.click("#nextBtn")
        pg.wait_for_timeout(150)
    pg.locator("#qOpts .mopt").nth(0).click()
    pg.click("#nextBtn")
    pg.wait_for_timeout(150)
    pg.locator("#qOpts .mopt").nth(0).click()
    pg.click("#nextBtn")
    pg.wait_for_timeout(900)
    return pg.inner_text("#typeName"), pg.locator(".match__name").all_inner_texts()


errs = []
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 1280, "height": 950})
    pg = ctx.new_page()
    pg.on("pageerror", lambda e: errs.append("PAGEERROR: " + str(e)))
    pg.on("console", lambda m: errs.append("CONSOLE-ERR: " + m.text) if m.type == "error" else None)
    t, names = flow(pg, "male", "m3", [0, 0, 0, 1, 0, 0, 0, 0])
    print("live:", t, names)
    pg.screenshot(path="verify-shots/live-matching-result.png")

    # 카드 저장 동작
    with pg.expect_download() as dl:
        pg.click("#saveCardBtn")
    print("download:", dl.value.suggested_filename)

    # 홈 nav 및 링크 확인
    pg.goto("https://thefirstacademy.kr/", wait_until="domcontentloaded")
    pg.wait_for_timeout(800)
    print("home nav has matching:", pg.locator('nav.nav a[href="matching/"]').count())
    pg.goto("https://thefirstacademy.kr/schools/", wait_until="domcontentloaded")
    pg.wait_for_timeout(500)
    print("schools link:", pg.locator('a[href="/matching/"]').count())
    pg.goto("https://thefirstacademy.kr/roadmap/", wait_until="domcontentloaded")
    pg.wait_for_timeout(500)
    print("roadmap link:", pg.locator('a[href="/matching/"]').count())

    # 모바일 라이브
    m = b.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, device_scale_factor=2)
    mp = m.new_page()
    mp.on("pageerror", lambda e: errs.append("M-PAGEERROR: " + str(e)))
    mp.goto(URL, wait_until="domcontentloaded")
    mp.wait_for_timeout(900)
    mp.screenshot(path="verify-shots/live-matching-mobile.png")

    print("ERRORS:", errs)
    b.close()

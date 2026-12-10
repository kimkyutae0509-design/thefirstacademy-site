#!/usr/bin/env python3
"""모바일 햄버거 드로어 섹션 이동 검증 스크립트.

모바일 뷰포트(iPhone 14 390x844)에서 드로어를 열고 각 내부 섹션 링크를 눌렀을 때
실제로 해당 섹션 위치로 스크롤되는지 확인한다.
"""
import pathlib
import sys
import time

from playwright.sync_api import sync_playwright

HERE = pathlib.Path(__file__).resolve().parent
URL = (HERE.parent / "index.html").as_uri()
SECTIONS = ["winter", "about", "program", "reels", "faculty", "rules", "faq", "contact"]


def run(url=URL):
    results = []
    with sync_playwright() as p:
        browser = p.chromium.launch()
        ctx = browser.new_context(
            viewport={"width": 390, "height": 844},
            device_scale_factor=3,
            is_mobile=True,
            has_touch=True,
            user_agent=(
                "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) "
                "AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1"
            ),
        )
        page = ctx.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.goto(url, wait_until="load")
        page.wait_for_timeout(600)
        # 기본 해시 점프를 막고 직접 스크롤하는지 확인하기 위한 관찰용 리스너
        page.evaluate(
            """() => {
                window.__defaultPrevented = null;
                document.addEventListener('click', (e) => {
                    const a = e.target.closest && e.target.closest('#drawer a');
                    if (a) window.__defaultPrevented = e.defaultPrevented;
                }, false);
            }"""
        )

        for sec in SECTIONS:
            # 매 섹션마다 맨 위에서 시작
            page.evaluate("window.scrollTo(0,0)")
            page.wait_for_timeout(250)
            page.click("#burger")
            page.wait_for_timeout(400)
            drawer_open = page.evaluate(
                "document.getElementById('drawer').classList.contains('is-open')"
            )
            link = page.locator(f"#drawer a[href='#{sec}']")
            link.click()
            page.wait_for_timeout(1500)  # smooth scroll 종료 대기
            info = page.evaluate(
                """(id) => {
                    const el = document.getElementById(id);
                    const r = el.getBoundingClientRect();
                    const headerH = document.querySelector('.header').offsetHeight;
                    return {
                        scrollY: Math.round(window.pageYOffset),
                        docScroll: Math.round(document.documentElement.scrollTop),
                        bodyOverflow: getComputedStyle(document.body).overflow,
                        drawerOpen: document.getElementById('drawer').classList.contains('is-open'),
                        topInViewport: Math.round(r.top),
                        sectionOffsetTop: Math.round(r.top + window.pageYOffset),
                        headerH: headerH,
                        hash: location.hash,
                        noScroll: document.body.classList.contains('no-scroll'),
                        defaultPrevented: window.__defaultPrevented
                    };
                }""",
                sec,
            )
            ok = (
                info["scrollY"] > 300
                and abs(info["topInViewport"] - info["headerH"]) <= 40
                and info["bodyOverflow"] != "hidden"
                and not info["drawerOpen"]
                and not info["noScroll"]
                and info["defaultPrevented"] is True
                and info["hash"] == f"#{sec}"
            )
            info.update({"section": sec, "drawerOpenedBeforeClick": drawer_open, "pass": ok})
            results.append(info)
            print(("PASS " if ok else "FAIL "), sec, info)

        # 여기까지(홈 문서)에서 발생한 JS 오류만 기록. 이후 roadmap/ 이동은 file:// 에서
        # 크롬의 디렉터리 목록 페이지를 로드하여 자체 스크립트 오류가 섞이므로 제외.
        errors_for_index = list(errors)

        # 외부 페이지 링크(roadmap/)는 그대로 이동해야 함
        page.evaluate("window.scrollTo(0,0)")
        page.click("#burger")
        page.wait_for_timeout(400)
        page.click("#drawer a[href='roadmap/']")
        page.wait_for_timeout(1200)
        nav = page.evaluate("({url: location.pathname.split('/').slice(-2).join('/'), y: Math.round(window.pageYOffset)})")
        print("roadmap/ ->", nav)
        results.append({"section": "roadmap/", "pass": nav["url"].endswith("roadmap/index.html") or nav["url"].endswith("roadmap/"), **nav})

        # 데스크톱 회귀 확인: 상단 내비게이션 앵커·페이지 로드에 문제 없어야 함
        desk = browser.new_context(viewport={"width": 1280, "height": 900})
        dp = desk.new_page()
        derr = []
        dp.on("pageerror", lambda e: derr.append(str(e)))
        dp.goto(url, wait_until="load")
        dp.wait_for_timeout(500)
        dp.click(".nav a[href='#program']")
        dp.wait_for_timeout(1400)
        dinfo = dp.evaluate(
            """() => {
                const el = document.getElementById('program');
                const r = el.getBoundingClientRect();
                return { scrollY: Math.round(window.pageYOffset), topInViewport: Math.round(r.top),
                         headerH: document.querySelector('.header').offsetHeight,
                         hash: location.hash, burgerVisible: getComputedStyle(document.getElementById('burger')).display };
            }"""
        )
        desk_ok = (
            dinfo["scrollY"] > 300
            and abs(dinfo["topInViewport"] - dinfo["headerH"]) <= 40
            and dinfo["hash"] == "#program"
            and dinfo["burgerVisible"] == "none"
            and not derr
        )
        print(("PASS " if desk_ok else "FAIL "), "desktop nav #program", dinfo, derr)
        results.append({"section": "desktop nav #program", "pass": desk_ok, **dinfo})

        # 해시로 직접 진입(새로고침/공유 링크)도 섹션에 도착해야 함
        dp.goto(url + "#faculty", wait_until="load")
        dp.wait_for_timeout(1200)
        hinfo = dp.evaluate(
            """() => {
                const r = document.getElementById('faculty').getBoundingClientRect();
                return { scrollY: Math.round(window.pageYOffset), topInViewport: Math.round(r.top),
                         headerH: document.querySelector('.header').offsetHeight };
            }"""
        )
        hash_ok = abs(hinfo["topInViewport"] - hinfo["headerH"]) <= 40
        print(("PASS " if hash_ok else "FAIL "), "direct #faculty entry", hinfo)
        results.append({"section": "direct #faculty entry", "pass": hash_ok, **hinfo})
        desk.close()

        if errors_for_index:
            print("PAGE ERRORS:", errors_for_index)
            results.append({"section": "js errors (mobile index)", "pass": not errors_for_index, "errors": errors_for_index})

        browser.close()

    failed = [r for r in results if not r["pass"]]
    print(f"\n{len(results) - len(failed)}/{len(results)} passed")
    return 1 if failed else 0


if __name__ == "__main__":
    arg = sys.argv[1] if len(sys.argv) > 1 else URL
    sys.exit(run(arg))

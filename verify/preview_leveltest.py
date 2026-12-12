#!/usr/bin/env python3
"""연말 레벨테스트 문구 반영 후 화면 미리보기 캡처.

로컬 파일(file://)로 렌더링해 데스크톱·모바일에서 새 문구의 배치(줄바꿈·겹침)를 확인한다.
"""
import pathlib

from playwright.sync_api import sync_playwright

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent
OUT = ROOT.parent.parent / "downloads" / "homepage-2026-12-12-leveltest"
OUT.mkdir(parents=True, exist_ok=True)

SHOTS = [
    # (name, page, selector or None, viewport width, full_page)
    ("index-hero-desktop", "index.html", "section.hero", 1440, False),
    ("index-contact-desktop", "index.html", "#contact", 1440, False),
    ("index-faq-desktop", "index.html", "#faq", 1440, False),
    ("index-hero-mobile", "index.html", "section.hero", 390, False),
    ("index-contact-mobile", "index.html", "#contact", 390, False),
    ("winter-hero-desktop", "winter/index.html", "section.phero", 1440, False),
    ("winter-steps-desktop", "winter/index.html", "[aria-labelledby='stepTitle']", 1440, False),
    ("winter-hero-mobile", "winter/index.html", "section.phero", 390, False),
    ("winter-bottom-mobile", "winter/index.html", None, 390, False),
    ("schools-hero-desktop", "schools/index.html", "section.phero", 1440, False),
    ("schools-steps-desktop", "schools/index.html", "[aria-labelledby='stepTitle']", 1440, False),
    ("schools-hero-mobile", "schools/index.html", "section.phero", 390, False),
]


def run():
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for name, rel, sel, width, full in SHOTS:
            url = (ROOT / rel).as_uri()
            mobile = width < 500
            ctx = browser.new_context(
                viewport={"width": width, "height": 900 if not mobile else 844},
                device_scale_factor=2 if mobile else 1,
                is_mobile=mobile,
                has_touch=mobile,
            )
            page = ctx.new_page()
            page.goto(url, wait_until="load")
            page.wait_for_timeout(900)
            target = page.locator(sel).first if sel else page
            if mobile and sel is None:
                page.evaluate("window.scrollTo(0, document.body.scrollHeight)")
                page.wait_for_timeout(500)
            path = OUT / f"{name}.png"
            if sel:
                target.screenshot(path=str(path))
            else:
                page.screenshot(path=str(path))
            print("saved", path)
            ctx.close()
        browser.close()


if __name__ == "__main__":
    run()

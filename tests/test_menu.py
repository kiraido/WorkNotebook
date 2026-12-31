"""Test the compact task menu in an isolated browser context."""
from pathlib import Path

from playwright.sync_api import sync_playwright


def verify(page):
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.set_default_timeout(3500)
    page.goto((Path(__file__).resolve().parents[1] / "src/notebook.html").as_uri())
    click, press = page.click, page.keyboard.press
    quick = page.locator("#text")
    click("#addLine")
    quick.click()
    assert quick.evaluate("el => getComputedStyle(el).outlineStyle") == "none"
    assert page.locator("#quick").evaluate("el => getComputedStyle(el).boxShadow") == "none"
    press("ArrowLeft")
    assert page.locator("#quick").evaluate("el => getComputedStyle(el).boxShadow") == "none"
    press("Tab")
    press("Shift+Tab")
    assert quick.evaluate("el => el === document.activeElement")
    assert page.locator("#quick").evaluate("el => getComputedStyle(el).boxShadow") != "none"
    for name in ("核对设备清单", "确认到场时间", "准备说明资料"):
        quick.fill(name)
        press("Enter")

    def focus():
        return page.evaluate("document.activeElement.dataset.op || document.activeElement.dataset.group")

    def bounds():
        assert page.evaluate("""() => [...document.querySelectorAll('#taskMenu, .fly:not([hidden])')]
          .every(el => {
            const r = el.getBoundingClientRect();
            return r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight;
          })""")

    row = page.locator("#all .entry").first
    row.locator(".label").press("Shift+F10")
    assert page.locator("#taskMenu > button:visible").count() == 7
    assert focus() == "edit"
    press("End")
    assert focus() == "extra"
    press("ArrowRight")
    assert focus() == "tags"
    press("ArrowDown")
    press("ArrowDown")
    assert focus() == "down"
    press("Escape")
    assert focus() == "extra"
    press("ArrowUp")
    press("Enter")
    assert focus() == "due"
    press("ArrowLeft")
    press("Escape")
    assert not page.is_visible("#taskMenu")
    assert row.locator(".more").evaluate("b => document.activeElement === b")
    row.locator(".label").click(button="right")
    page.hover("[data-group=date]")
    page.wait_for_selector("#task-date")
    bounds()
    click("[data-op=due]")
    assert page.is_visible("#noDue")
    click("#close")
    row.locator(".more").click()
    click("[data-group=extra]")
    bounds()
    click("[data-op=delete]")
    assert page.is_visible(".removeConfirm")
    click("#actions button:first-child")
    assert page.locator("#all .entry").count() == 3
    for width in (920, 424, 375):
        page.set_viewport_size({"width": width, "height": 470})
        row.locator(".more").click()
        click("[data-group=extra]")
        bounds()
        if width == 375:
            click("#task-extra .back")
            assert page.is_visible("[data-op=edit]")
        else:
            assert page.evaluate("""document.querySelector('#task-extra').getBoundingClientRect().right
                <= document.querySelector('#taskMenu').getBoundingClientRect().left""")
        click("#wt")
        assert not page.is_visible("#taskMenu")
    assert not errors, errors


if __name__ == "__main__":
    with sync_playwright() as driver:
        browser = driver.chromium.launch(channel="msedge", headless=True)
        try:
            verify(browser.new_page(viewport={"width": 1060, "height": 760}))
            print("PASS menu")
        finally:
            browser.close()

from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(channel="msedge", headless=True)
    page = browser.new_page(viewport={"width": 440, "height": 520})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(3000)
    page.goto((Path(__file__).resolve().parents[1] / "src/notebook.html").as_uri())
    press = page.keyboard.press
    page.locator("#every").focus()
    press("/")
    assert page.locator("#text").evaluate("e => e === document.activeElement")
    for text in ["项目 A", "项目 B", "项目 C"]:
        page.fill("#text", text)
        press("Enter")
    labels = page.locator("#all .label")
    labels.first.press("ArrowDown")
    assert page.evaluate("document.activeElement.textContent") == "项目 B"
    # Verify real commit, focus, event snapshot and deadline invalidation.
    assert page.evaluate("""() => {
        const focused = document.activeElement;
        const other = document.querySelector('#all .label');
        commit(d => { d[day].items[0].text = '新项目'; });
        return focused === document.activeElement && !other.isConnected;
    }""")
    labels.first.click()
    assert page.input_value("#body textarea") == "新项目"
    page.click("#close")
    page.click("#addLine")
    page.click("#deadline")
    assert page.evaluate("document.querySelector('#body').scrollWidth <= document.querySelector('#body').clientWidth")
    page.get_by_text("明天 09:00", exact=True).click()
    page.click("#actions .primary")
    assert page.evaluate("quickDue === shift(now(), 1) + 'T09:00'")
    page.click("#summary")
    page.locator(".choice").last.click()
    page.click("#resetFilters")
    assert page.is_hidden("#resetFilters")
    press("Control+f")
    page.fill("#query", "项目 b")
    press("ArrowDown")
    assert page.evaluate("document.activeElement.parentElement.id") == "results"
    press("ArrowUp")
    press("Enter")
    assert page.get_attribute("#menu", "aria-expanded") == "false"
    assert page.locator("#all .spot .label").inner_text() == "项目 B"
    assert not errors, errors
    print("PASS workspace")
    browser.close()

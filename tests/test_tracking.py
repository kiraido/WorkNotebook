"""Run the tracking workflow with synthetic records in a fresh browser context."""
from pathlib import Path
from playwright.sync_api import sync_playwright


def test_tracking(page):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(3000)
    page.clock.set_fixed_time("2026-03-16T11:30:00+08:00")
    page.goto((Path(__file__).resolve().parents[1] / "src/notebook.html").as_uri())
    click, fill, text = page.click, page.fill, page.inner_text
    page.evaluate("""() => {
        const legacy = {[now()]:{work:'原来日记',items:[
          {text:'检查设计稿',due:'',done:'',order:1},
          {text:'整理周报',due:'',done:'',order:2}
        ]}}
        localStorage.setItem('workNotebook_v2',JSON.stringify(legacy))
    }""")
    page.reload()
    assert page.evaluate("tasks.every(t=>!t.history && !t.following)")
    assert text("#nFollow") == "0"
    click("#create")
    fill("#body textarea[aria-label=任务内容]", "核对项目进度")
    fill("#category", "项目协作")
    page.select_option("#taskStage", "跟进中")
    fill("#taskMemo", "周四复核图纸")
    click("#hours")
    page.select_option("#alertLead","30")
    page.select_option("#repeat","weekly")
    click("#actions .primary")
    assert text("#nFollow") == "1"
    click("#following")
    assert text("#n3") == "3"
    assert page.locator("#all .entry").count() == 1
    click("#all .trailJump")
    fill("#progress","已与项目组确认交付时间")
    click("#actions .primary")
    click("#all .more")
    click("[data-group=extra]")
    click("[data-op=pin]")
    click("#all .more")
    click("[data-group=date]")
    click("#taskMenu .delays button")
    click("#all .trailJump")
    assert "截止时间" in text(".trailList")
    assert "置顶任务" in text(".trailList")
    assert "确认交付时间" in text(".trailList")
    click("#close")
    click("#all .check")
    assert text("#nFollow") == "0" and text("#n2") == "1"
    click("#finished .check")
    assert text("#nFollow") == "1"
    page.reload()
    click("#summary")
    click('[data-category="项目协作"]')
    assert page.locator("#all .entry").count()==1
    click("#all .label")
    assert page.input_value("#taskMemo")=="周四复核图纸"
    assert page.input_value("#taskStage")=="跟进中"
    assert page.input_value("#alertLead")=="30"
    assert page.input_value("#repeat")=="weekly"
    click("#close")
    click("#week")
    report=page.input_value(".report")
    assert "【项目协作】" in report and "跟进中" in report and "确认交付时间" in report
    assert "周四复核图纸" not in report
    click("#close")
    click("#menu")
    fill("#query","复核图纸")
    click("#results button")
    assert page.is_visible("#taskMemo")
    click("#close")
    page.keyboard.press("Control+f")
    fill("#query","确认交付时间")
    click("#results button")
    assert page.is_visible("#progress")
    click("#close")
    click("#menu")
    click("#backup")
    with page.expect_download() as download:
        click("text=导出全部备份")
    backup=download.value.path()
    page.evaluate("localStorage.clear()")
    page.reload()
    click("#menu")
    click("#backup")
    page.set_input_files("#file",backup)
    click("text=确认补入")
    page.reload()
    assert text("#nFollow")=="1"
    assert page.evaluate("tasks[0].history.some(e=>e.text.includes('确认交付时间'))")
    page.set_viewport_size(dict(width=424,height=480))
    click("#following")
    click("#all .more")
    click("[data-op=follow]")
    assert text("#nFollow")=="0"
    click("#toast button")
    assert text("#nFollow")=="1"
    click("#all .label")
    fill("#taskMemo","更新备注")
    click("#close")
    assert page.is_visible("#feedback")
    click("#actions .primary")
    click("#all .trailJump")
    assert "更新任务备注" in text(".trailList")
    assert page.locator(".trailList li").last.get_attribute("data-kind")=="new"
    assert page.locator(".trailList textarea#progress").is_visible()
    assert page.evaluate("document.querySelector('.trailList').scrollLeft>0")
    click(".trailControls button:first-child")
    assert page.evaluate("document.querySelector('.trailList').scrollLeft==0")
    assert page.locator(".trailList li").first.get_attribute("data-kind")=="start"
    click(".trailControls button:last-child")
    fill("#progress","记录长文本。" * 40)
    click("#actions .primary")
    click("#all .trailJump")
    latest=page.locator(".trailList li[data-kind=progress]").last
    latest.locator("button").click()
    assert latest.locator("button").get_attribute("aria-expanded")=="true"
    assert latest.locator(".trailContent").inner_text()=="记录长文本。" * 40
    latest.locator("button").click()
    click("#close")
    click("#every")
    page.locator("#all .entry").filter(has_text="检查设计稿").locator(".trailJump").click()
    assert page.locator(".trailList li").first.locator("time").inner_text()=="2026-03-16"
    assert not errors,errors


if __name__=="__main__":
    with sync_playwright() as driver:
        browser=driver.chromium.launch(channel="msedge",headless=True)
        try:
            test_tracking(browser.new_page(timezone_id="Asia/Shanghai",viewport=dict(width=1060,height=760)))
            print("PASS timeline")
        finally:
            browser.close()

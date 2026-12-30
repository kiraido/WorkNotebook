"""Check that parallel confirmations stay inside one task and survive export and restore."""
from pathlib import Path

from playwright.sync_api import sync_playwright


def verify(page):
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.set_default_timeout(4000)
    page.goto((Path(__file__).resolve().parents[1] / "src/notebook.html").as_uri())
    click = page.click
    lanes = page.locator(".waitLane")

    def save():
        click("#actions .primary")
        assert not page.is_visible("dialog"), page.inner_text("#feedback")

    click("#create")
    page.fill("textarea[aria-label=任务内容]", "准备展览手册")
    click("#flowTab")
    page.locator(".nodeText").first.fill("分发初稿")
    page.locator(".nodeText").last.fill("安排印刷")
    page.fill(".edgePerson", "设计组")
    page.fill(".edgeEvent", "确认封面")
    click(".addWait")
    assert lanes.count() == 2
    assert lanes.first.locator(".edgePerson").input_value() == "设计组"
    click("#actions .primary")
    assert "空白分支" in page.inner_text("#feedback")
    lanes.last.locator(".edgePerson").fill("编辑组")
    lanes.last.locator(".edgeEvent").fill("核对文字")
    assert not page.locator(".edgeConfirm:visible").count()
    click(".stepAdvance")
    assert page.locator(".edgeConfirm:visible").count() == 2
    lanes.last.locator(".edgeConfirm").click()
    assert "1/2" in page.inner_text(".parallelTitle")
    assert not page.locator(".stepAdvance:visible").count()
    assert page.input_value("#taskStage") == "跟进中"
    with page.expect_download() as image:
        click("#exportFlow")
    assert image.value.path().read_bytes().startswith(b"\x89PNG")
    save()
    page.reload()
    assert page.inner_text("#nFollow") == "1"
    assert page.locator("#all .entry").count() == 1
    assert "设计组" not in page.inner_text("#all")
    click("#menu")
    click("#backup")
    with page.expect_download() as backup:
        click("text=导出全部备份")
    page.evaluate("localStorage.clear()")
    page.reload()
    click("#menu")
    click("#backup")
    page.set_input_files("#file", backup.value.path())
    click("text=确认补入")
    page.reload()
    page.set_viewport_size({"width": 424, "height": 480})
    click("#following")
    click("#all .label")
    assert "编辑组" in lanes.last.inner_text()
    assert "设计组" in page.inner_text(".flowFocus")
    assert page.locator(".edgeConfirm:visible").count() == 1
    click(".undoWait")
    lanes.first.locator(".edgeConfirm").click()
    assert "编辑组" in page.inner_text(".flowFocus")
    lanes.last.locator(".edgeConfirm").click()
    assert page.input_value("#taskStage") == "待处理"
    assert page.is_visible(".stepAdvance")
    click("#rewindFlow")
    assert "1/2" in page.inner_text(".parallelTitle")
    assert not page.locator(".stepAdvance:visible").count()
    click(".edgeConfirm")
    click(".stepAdvance")
    save()
    assert page.inner_text("#n2") == "1"
    click("#finished .trailJump")
    assert "已确认 编辑组" in page.inner_text(".trailList")
    assert "已确认 设计组" in page.inner_text(".trailList")
    click("#close")
    click("#create")
    page.fill("textarea[aria-label=任务内容]", "批量输入")
    click("#flowTab")
    click("#batchSteps")
    page.fill("#stepsBulk", "开始\n等待|甲|确认时间\n等待|乙|确认地点\n等待|丙|核对名单\n发出邀请")
    click("#appendStep")
    assert lanes.count() == 3
    for _ in range(2):
        delete = lanes.last.locator(".removeWait")
        delete.click()
        delete.click()
    assert not lanes.count()
    assert page.input_value(".edgePerson") == "甲"
    assert not errors, errors


if __name__ == "__main__":
    with sync_playwright() as driver:
        browser = driver.chromium.launch(channel="msedge", headless=True)
        try:
            verify(browser.new_page(viewport={"width": 1066, "height": 784}))
            print("PASS parallel")
        finally:
            browser.close()

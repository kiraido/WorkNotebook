"""Check that a task's private steps advance in sequence in the desktop UI."""
from pathlib import Path
from playwright.sync_api import sync_playwright


def verify_flow(page):
    errors = []
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_default_timeout(3000)
    page.clock.set_fixed_time("2026-03-16T09:35:00+08:00")
    page.goto((Path(__file__).resolve().parents[1]/'src/notebook.html').as_uri())
    click,fill,txt=page.click,page.fill,page.inner_text
    def save():
        click('#actions .primary')
        assert not page.is_visible('dialog'), txt('#feedback')
    def flow():
        click('#all .more')
        click('[data-op=flow]')
    click('#create')
    fill('textarea[aria-label="任务内容"]','完成资料交接')
    click('#flowTab')
    nodes=page.locator('.flowNode .nodeText')
    assert nodes.count()==2 and not page.is_visible('#stepsBulk')
    click('.flowNode .nodeHead')
    assert nodes.first.evaluate('(el)=>document.activeElement===el')
    page.keyboard.insert_text('提交资料清单')
    click('.arrowLine')
    page.keyboard.insert_text('项目组')
    page.keyboard.press('Enter')
    page.keyboard.insert_text('确认资料齐全')
    click('#actions .primary')
    assert page.is_visible('dialog') and '第 2 步' in txt('#feedback')
    nodes.nth(1).fill('整理并归档')
    nodes.nth(1).press('Enter')
    assert nodes.count()==3
    page.keyboard.insert_text('复核')
    remove=page.locator('.stepDelete').last
    remove.click()
    remove.click()
    assert page.locator('.flowNode').count()==2
    assert page.locator('.flowEdge').count()==1
    assert not page.is_visible('.edgeConfirm')
    assert page.locator('.stepAdvance:visible').count()==1
    save()
    assert txt('#n3')=='1' and txt('#nFollow')=='0'
    click('#all .check')
    assert page.is_visible('#flowPanel')
    assert nodes.nth(1).input_value()=='整理并归档'
    assert page.input_value('.edgePerson')=='项目组'
    assert page.input_value('.edgeEvent')=='确认资料齐全'
    nodes.nth(1).fill('完成归档')
    click('.stepAdvance')
    assert page.is_visible('.edgeConfirm')
    fill('.edgePerson','')
    fill('.edgeEvent','')
    assert page.input_value('#taskStage')=='待处理'
    fill('.edgePerson','审查组')
    fill('.edgeEvent','确认资料齐全')
    assert not page.is_visible('.stepAdvance')
    assert page.input_value('#taskStage')=='跟进中'
    with page.expect_download() as dl:
        click('#exportFlow')
    assert dl.value.path().read_bytes()[:8]==bytes.fromhex('89504e470d0a1a0a')
    save()
    page.reload()
    assert txt('#nFollow')=='1'
    assert '确认资料齐全' not in txt('#all')
    click('#following')
    assert page.locator('#all .entry').count()==1
    click('#all .label')
    assert page.is_visible('.edgeConfirm')
    assert page.input_value('.edgePerson')=='审查组'
    assert nodes.first.input_value()=='完成归档'
    click('.edgeConfirm')
    assert page.input_value('#taskStage')=='待处理'
    assert page.is_visible('.stepAdvance')
    save()
    click('#every')
    assert txt('#nFollow')=='0'
    flow()
    click('#rewindFlow')
    assert page.is_visible('.edgeConfirm')
    click('.edgeConfirm')
    click('.stepAdvance')
    save()
    assert txt('#n2')=='1' and txt('#n3')=='0'
    click('#finished .check')
    click('#rewindFlow')
    save()
    assert txt('#n3')=='1'
    click('#all .trailJump')
    assert '确认资料齐全' in txt('.trailList')
    click('#close')
    click('#menu')
    click('#backup')
    with page.expect_download() as dl:
        click('text=导出全部备份')
    backup=dl.value.path()
    page.evaluate('localStorage.clear()')
    page.reload()
    click('#menu')
    click('#backup')
    page.set_input_files('#file',backup)
    click('text=确认补入')
    page.reload()
    page.set_viewport_size(dict(width=424,height=480))
    flow()
    assert page.locator('.flowNode').count()==2
    assert '确认资料齐全' in txt('.flowEdge')
    click('#batchSteps')
    fill('#stepsBulk','检查结果\n等待｜评审组｜签字\n完成交付\n提交总结')
    click('#appendStep')
    assert page.locator('.flowNode').count()==5
    assert page.evaluate("document.querySelector('.flowTrack').scrollWidth>document.querySelector('.flowTrack').clientWidth")
    save()
    assert page.locator('#all .entry').count()==1
    flow()
    click('#newStep')
    assert nodes.last.evaluate('(el)=>document.activeElement===el')
    save()
    flow()
    assert page.locator('.flowNode').count()==5
    nodes.last.fill('')
    click('#actions .primary')
    assert '第 5 步' in txt('#feedback')
    nodes.last.fill('新的总结')
    save()
    flow()
    assert nodes.last.input_value()=='新的总结'
    assert not errors,errors


if __name__=='__main__':
    with sync_playwright() as driver:
        browser=driver.chromium.launch(channel='msedge',headless=True)
        try:
            verify_flow(browser.new_page(viewport=dict(width=1060,height=780),timezone_id="Asia/Shanghai"))
            print('PASS 1.7.3')
        finally:
            browser.close()

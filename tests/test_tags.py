"""Tag editing, layout, persistence, drafts and backups."""
from pathlib import Path
from playwright.sync_api import sync_playwright


def verify_tags(page):
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.set_default_timeout(3500)
    page.goto((Path(__file__).resolve().parents[1]/'src/notebook.html').as_uri())
    click, fill = page.click, page.fill
    def save():
        click('#actions .primary')
    def select(tag):
        click(f'button[data-tag="{tag}"]')
    def tags():
        return page.evaluate("tasks.find(t=>t.text==='整理资料').tags")

    click('#addLine')
    fill('#text','整理资料')
    click('#quickTags')
    select('紧急')
    select('重要')
    fill('#newTag','合同')
    page.press('#newTag','Enter')
    save()
    page.reload()
    assert page.input_value('#text')=='整理资料'
    click('#addLine')
    click('#quick .primary')
    assert tags()==['紧急','重要','合同']
    row = page.locator('#all .entry').first
    name = row.locator('.label').bounding_box()
    chip = row.locator('.tagChip').first.bounding_box()
    assert 0 < chip['x']-name['x']-name['width'] < 16
    assert abs((name['y']+name['height']/2)-(chip['y']+chip['height']/2))<3
    click('#all .inlineTags')
    select('重要')
    select('综合')
    fill('#newTag','合同')
    save()
    assert tags()==['紧急','合同','综合']
    click('#toast button')
    assert tags()==['紧急','重要','合同']
    row.locator('.label').click(button='right')
    click('[data-group=extra]')
    click('[data-op=tags]')
    select('家客')
    save()
    assert page.inner_text('#all .tagMore')=='+1'
    click('#create')
    fill('#body textarea[aria-label="任务内容"]','提交报告')
    select('综合')
    fill('#category','工作')
    save()
    click('#summary')
    click('[data-filter-tag="家客"]')
    assert page.inner_text('#n3')=='1' and page.inner_text('#all .label')=='整理资料'
    click('#summary')
    click('[data-filter-tag="*"]')
    assert page.inner_text('#n3')=='2'
    click('#menu')
    click('#backup')
    with page.expect_download() as result:
        click('text=导出全部备份')
    backup=result.value.path()
    page.evaluate('localStorage.clear()')
    page.reload()
    click('#menu')
    click('#backup')
    page.set_input_files('#file',backup)
    click('text=确认补入')
    page.reload()
    assert tags()==['紧急','重要','合同','家客']
    page.set_viewport_size(dict(width=424,height=480))
    page.locator('#all .check').first.click()
    assert page.locator('#finished .tagChip').count()==3
    click('#finished .inlineTags')
    click('.tagInputLine button:last-child')
    save()
    assert tags()==[]
    assert not errors, errors


if __name__=='__main__':
    with sync_playwright() as p:
        browser=p.chromium.launch(channel='msedge',headless=True)
        try:
            verify_tags(browser.new_page(viewport=dict(width=1060,height=760)))
            print('PASS 1.7.1')
        finally:
            browser.close()

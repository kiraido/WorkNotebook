"""Run with Python, Playwright and Edge in an isolated context."""
from pathlib import Path
from playwright.sync_api import sync_playwright

def check(page):
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.set_default_timeout(3500)
    page.clock.set_fixed_time("2026-01-31T09:00:00+08:00")
    page.add_init_script("""window.sent = [];
        window.desktop = {
          alertTask: async (title, detail)=>sent.push([title,detail]),
          pin: async state=>state
        }""")
    page.goto((Path(__file__).resolve().parents[1] / 'src' / 'notebook.html').as_uri())
    click, fill = page.click, page.fill
    def row(text):
        return page.locator('#all .entry').filter(has_text=text).first
    def menu(text, op):
        row(text).locator('.label').click(button='right')
        if op=='pin':click('[data-group=extra]')
        if op=='delay':click('[data-group=date]')
        click('[data-op="'+op+'"]')
    def task(text):
        return page.evaluate("(text)=>tasks.find(t=>t.text===text)",text)

    click('#addLine')
    for text in ['整理会议记录','核对数据']:
        fill('#text',text)
        page.press('#text','Enter')
    menu('核对数据','pin')
    assert page.locator('#all .label').first.inner_text()=='核对数据'
    assert task('核对数据')['pinned']
    click('#create')
    fill('#body textarea','提交月报')
    click('#hours')
    page.select_option('#repeat','monthly')
    page.select_option('#alertLead','custom')
    fill('#customLead','45')
    click('#actions .primary')
    assert task('提交月报')['repeat']['next']=='2026-02-28'
    assert task('提交月报')['remind']==45
    assert task('提交月报')['due']=='2026-01-31T10:00'
    page.evaluate('runSchedule()')
    assert page.evaluate('sent.length')==0
    page.clock.set_fixed_time("2026-01-31T09:16:00+08:00")
    page.evaluate('runSchedule()')
    page.evaluate('runSchedule()')
    assert page.evaluate('sent.length')==1
    page.reload()
    assert page.evaluate('sent.length')==0
    row('提交月报').locator('.more').click()
    click('[data-group=date]')
    click('#taskMenu .delays button:nth-child(2)')
    assert task('提交月报')['due']=='2026-01-31T13:00'
    assert task('提交月报')['repeat']['time']=='10:00'
    click('#toast button')
    assert task('提交月报')['due']=='2026-01-31T10:00'
    menu('提交月报','delay')
    fill('#delayCount','2')
    page.select_option('#delayUnit','days')
    click('#actions .primary')
    assert task('提交月报')['due']=='2026-02-02T10:00'
    row('提交月报').locator('.check').click()
    page.clock.set_fixed_time("2026-02-28T08:30:00+08:00")
    page.reload()
    assert page.locator('#all .entry',has_text='提交月报').count()==1
    assert page.evaluate("tasks.find(t=>t.repeat).repeat.next")=='2026-03-31'
    page.reload()
    assert page.locator('#all .entry',has_text='提交月报').count()==1
    assert page.locator('#all .label').first.inner_text()=='核对数据'
    page.set_viewport_size(dict(width=424,height=480))
    menu('提交月报','edit')
    page.select_option('#repeat','')
    click('#actions .primary')
    page.clock.set_fixed_time("2026-03-31T09:00:00+08:00")
    page.reload()
    assert page.locator('#all .entry',has_text='提交月报').count()==1
    click('#menu')
    click('#backup')
    with page.expect_download() as result:
        click('text=导出全部备份')
    path = result.value.path()
    page.evaluate('localStorage.clear()')
    page.reload()
    click('#menu')
    click('#backup')
    page.set_input_files('#file',path)
    click('text=确认补入')
    assert task('核对数据')['pinned']
    assert page.evaluate("tasks.find(t=>t.text==='提交月报'&&!t.done).remind")==45
    assert not errors,errors

if __name__ == '__main__':
    with sync_playwright() as p:
        browser=p.chromium.launch(channel='msedge',headless=True)
        try:
            check(browser.new_page(timezone_id='Asia/Shanghai',viewport=dict(width=1060,height=760)))
            print('PASS 1.6.0')
        finally:
            browser.close()

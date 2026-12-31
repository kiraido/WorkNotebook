"""Only explicit controls should create tasks, even when a list is empty."""
from pathlib import Path

from playwright.sync_api import sync_playwright


def check(page):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(4000)
    page.goto((Path(__file__).resolve().parents[1] / 'src/notebook.html').as_uri())
    click, press = page.click, page.keyboard.press

    def folded():
        assert page.is_hidden('dialog')
        assert page.is_hidden('#quick')
        assert page.is_visible('#addLine')
        assert page.locator('#addLine svg path').evaluate(
            "el => getComputedStyle(el).stroke !== 'none'")

    def click_space():
        rect = page.locator('#pendingArea').bounding_box()
        page.mouse.click(rect['x'] + rect['width'] / 2, rect['y'] + rect['height'] - 8)
        folded()

    folded()
    for selector in ['#wt', '#all .emptyHint', '#finished .emptyHint']:
        click(selector)
        folded()
    click_space()
    click('#addLine')
    assert page.locator('#text').evaluate("el => el === document.activeElement")
    page.fill('#text', '准备样稿')
    click('#quickTags')
    click('[data-tag="重要"]')
    click('#actions .primary')
    click('#deadline')
    click('#hours')
    click('#actions .primary')
    due = page.evaluate('quickDue')
    assert due
    press('Escape')
    folded()
    assert page.is_visible('#resumeDraft')
    page.reload()
    folded()
    press('/')
    assert page.input_value('#text') == '准备样稿'
    assert page.evaluate('quickDue') == due
    assert page.evaluate('quickTags') == ['重要']
    click('#quick .primary')
    folded()
    assert page.is_hidden('#resumeDraft')
    assert page.inner_text('#n3') == '1'
    assert page.locator('#addLine').bounding_box()['y'] - page.locator('#all .entry').evaluate(
        'el=>el.getBoundingClientRect().bottom') < 12
    click_space()
    click('#addLine')
    for title in ('复核样稿','安排印刷'):
        page.fill('#text',title)
        press('Enter')
    click_space()
    assert page.inner_text('#n3') == '3'
    click('#following')
    click('#addLine')
    page.fill('#text','等设计组确认')
    click('#quick .primary')
    assert page.inner_text('#nFollow') == '1'
    click('#every')
    assert page.inner_text('#create') == '新增任务'
    click('#create')
    assert page.is_visible('dialog')
    click('#close')
    click('#add2')
    assert page.is_visible('dialog')
    click('#close')
    page.evaluate("""commit(d=>{
      for(let i=0;i<120;i++) d[day].items.push({text:'测试任务 '+i,done:'',due:''})
    })""")
    for width in (1066,440,375):
        page.set_viewport_size(dict(width=width, height=530))
        assert page.evaluate("""() => {
          const all=$('all'), line=$('addLine').getBoundingClientRect();
          return all.scrollHeight>all.clientHeight && line.top>=all.getBoundingClientRect().bottom
            && line.bottom<document.querySelector('.doneBox').getBoundingClientRect().top
            && line.bottom<innerHeight;
        }""")
        click('#addLine')
        assert page.evaluate("document.activeElement===$('text') && $('quick').scrollWidth<=$('quick').clientWidth+1")
        click('#foldQuick')
        folded()
    assert not errors, errors


if __name__ == '__main__':
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel='msedge', headless=True)
        try:
            check(browser.new_page(viewport=dict(width=1066,height=784)))
            print('PASS explicit add row')
        finally:
            browser.close()

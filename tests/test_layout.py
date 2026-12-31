"""Exercise the task list at desktop and narrow widths using synthetic records."""
from pathlib import Path

from playwright.sync_api import sync_playwright


def check(page):
    page.set_default_timeout(3500)
    page.add_init_script("window.desktop = {pin: async state => state}")
    page.goto((Path(__file__).resolve().parents[1] / "src/notebook.html").as_uri())
    page.evaluate("""() => {
        commit(d => {
          d[shift(now(),-1)]={work:'',items:[
            {text:'更新日程',due:now()+'T19:00',done:'',pinned:true,tags:['重要']},
            {text:'提交申请',due:shift(now(),-1)+'T11:30',done:''},
            {text:'核对图稿和说明文字'.repeat(6),due:'',done:'',tags:['设计组'],following:true},
            {text:'寄送资料',due:'',done:''}
          ]};
        });
    }""")
    for width in (1066, 900, 750, 600, 440, 424, 375):
        page.set_viewport_size(dict(width=width, height=720))
        assert page.evaluate("""() => {
          const rows=[...document.querySelectorAll('#all .entry')];
          const box=(r,s)=>r.querySelector(s).getBoundingClientRect();
          const x=box(rows[0],'.label').left;
          return rows.length===4 &&
            [...document.querySelectorAll('header,#quick,.tabs,#all')].every(
              el=>el.scrollWidth<=el.clientWidth+1) &&
            rows.every(r=>{
              const clock=box(r,'.due'), history=box(r,'.trailJump'), more=box(r,'.more');
              return Math.abs(box(r,'.label').left-x)<1 &&
                (clock.right<=history.left+1 || clock.top>=history.bottom-1) &&
                history.right<=more.left+1;
            });
        }"""), width
        page.click('#summary')
        page.locator('.choice').last.click()
        assert page.locator('#resetFilters svg').is_visible(), width
        page.click('#resetFilters')
    row = page.locator('#all .entry').last
    row.locator('.due').click()
    assert page.is_visible('#noDue')
    page.click('#close')
    row.locator('.trailJump').click()
    assert page.is_visible('#progress')
    page.click('#close')
    row.locator('.more').click()
    assert page.is_visible('#taskMenu')
    page.keyboard.press('Escape')
    page.click('#all .followTag')
    assert page.is_visible('#flowPanel')


if __name__ == "__main__":
    with sync_playwright() as driver:
        browser = driver.chromium.launch(channel="msedge", headless=True)
        try:
            check(browser.new_page())
            print("PASS responsive workspace")
        finally:
            browser.close()

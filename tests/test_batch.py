"""Task tools in a clean browser profile, using fictional records only."""
from pathlib import Path

from playwright.sync_api import sync_playwright


def check(page):
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.set_default_timeout(4000)
    page.clock.set_fixed_time("2026-03-16T09:35:00+08:00")
    page.goto((Path(__file__).resolve().parents[1] / "src/notebook.html").as_uri())
    click = page.click
    run = page.evaluate
    assert run("""() => commit(d => {
        d[shift(now(),-8)] = {work:'',items:[
          {text:'安排展览',category:'策划',memo:'内部备注',tags:['设计'],following:true,
           due:'',done:'',steps:[
             {text:'起草说明',at:Date.now()-49*3600000},
             {text:'分发材料',at:0,before:[
                {person:'甲组',event:'确认',at:Date.now()-1000},
                {person:'乙组',event:'核对',at:0}]}],
           history:[{at:Date.now(),type:'progress',text:'已收到回信'}]},
          {text:'完成封面',done:now(),due:''}
        ]};
        d[now()] = {work:'今日记录',items:[
          {text:'整理书单',done:'',due:now()+'T15:00'},
          {text:'安排会议',done:'',due:''}
        ]};
        d[shift(now(),9)] = {work:'',items:[{text:'远期安排',done:'',due:''}]};
    })""")
    assert page.inner_text("#all .flowCount") == "1/2"
    assert "已等 2 天" in page.inner_text("#all .followTag")
    assert "分发材料" not in page.inner_text("#all")
    click(".flowCount")
    assert page.is_visible("#flowPanel")
    click("#close")
    click("#week")
    report = page.input_value(".report")
    for part in ("本周完成 1 项", "跨周 1 项", "已等 2 天", "已确认 1/2",
                 "已收到回信", "今日记录", "完成封面", "本周成果"):
        assert part in report, report
    assert "远期安排" not in report and "内部备注" not in report
    click("#close")
    click("#all .entry:has(.flowCount) .more")
    click("[data-group=extra]")
    click("[data-op=duplicate]")
    assert run("""() => {
      const t = data[now()].items.at(-1);
      return t.text==='安排展览' && t.category==='策划' && t.tags[0]==='设计' &&
        t.memo==='内部备注' && !t.done && !t.following && !t.due &&
        t.steps.every(s => !s.at && Flow.conditions(s.before).every(w => !w.at)) &&
        !t.history.some(e => e.type==='progress');
    }""")
    click("#toast button")
    assert run("tasks.length") == 5
    click("#focusDay")
    click("#batch")
    click("#selectPending")
    assert page.inner_text("#batchCount") == "已选 2"
    click("#batchTags")
    page.fill("#newTag", "活动")
    click("#actions .primary")
    assert run("tasks.filter(t => t.tags?.includes('活动')).length") == 2
    click("#toast button")
    assert run("!tasks.some(t => t.tags?.includes('活动'))")
    click("#batch")
    click("#selectPending")
    click("#batchDue")
    click("#actions .primary")
    assert "请选择时间" in page.inner_text("#feedback")
    page.fill("#amount", "4")
    click("#hours")
    click("#actions .primary")
    assert run("data[now()].items.every(t => t.due === now() + 'T13:35')")
    click("#every")
    click("#batch")
    click("#selectPending")
    click("#following")
    assert page.inner_text("#batchCount") == "已选 1"
    click("#every")
    page.locator('.entry').filter(has_text="整理书单").locator('.check').click()
    click("#batchStage")
    assert "1 项由流程控制" in page.inner_text("#body")
    page.select_option("#batchTarget", "已完成")
    click("#actions .primary")
    assert run("data[now()].items[0].done===now() && !data[now()].items[1].done")
    assert page.inner_text("#nFollow") == "1"
    page.reload()
    assert page.inner_text("#n2") == "2"
    click("#batch")
    click("#finished .check")
    click("#expand")
    click("#expand")
    assert page.inner_text("#batchCount") == "已选 0"
    assert page.locator("#finished .selectedTask").count() == 0
    page.keyboard.press("Escape")
    for width in (375, 540, 790, 1066):
        page.set_viewport_size(dict(width=width, height=650))
        for button in ("#batch", "#exitBatch"):
            click(button)
            assert run("""[...document.querySelectorAll('.heading,#batchBar,#all,#finished')]
              .every(el => el.scrollWidth <= el.clientWidth + 1)"""), width
    assert not errors, errors


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="msedge", headless=True)
        check(browser.new_page(timezone_id="Asia/Shanghai"))
        browser.close()
        print("Task tools passed")

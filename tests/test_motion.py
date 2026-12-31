"""Check feedback scope, reduced motion and immediate actions without timing sleeps."""
from pathlib import Path
from time import monotonic

from playwright.sync_api import sync_playwright


def check(page):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(4000)
    page.emulate_media(reduced_motion="no-preference")
    page.goto((Path(__file__).resolve().parents[1] / "src/notebook.html").as_uri())
    def verify_after_paint(condition):
        # Under load, the animationstart event can arrive after the second frame.
        deadline = monotonic() + 2
        while monotonic() < deadline:
            page.evaluate("() => new Promise(resolve => requestAnimationFrame(() => resolve(true)))")
            if page.evaluate(condition):
                return
        raise AssertionError((condition, page.evaluate("starts")))

    page.click("#addLine")
    page.fill("#text", "准备资料")
    page.press("#text", "Enter")
    assert page.inner_text("#n3") == "1"
    page.evaluate("""() => {
      window.starts = [];
      document.addEventListener('animationstart', e => starts.push(e.animationName));
    }""")
    page.click("#all .check")
    assert page.inner_text("#n2") == "1"
    verify_after_paint("starts.includes('checkIn')")
    page.click("#finished .check")
    assert page.inner_text("#n3") == "1"
    page.click("#all .more")
    page.click("[data-group=date]")
    assert page.is_visible("#task-date")
    verify_after_paint("starts.includes('reveal')")
    page.keyboard.press("Escape")
    page.keyboard.press("Escape")
    assert page.is_hidden("#taskMenu")
    page.click("#menu")
    verify_after_paint("starts.includes('sidebarIn')")
    page.click("#hideSide")
    # Even back-to-back clicks must not queue status animations.
    assert page.evaluate("""() => {
      for (let i=0; i<30; i++) flash($('n3'));
      return $('n3').getAnimations().filter(a=>a.playState==='running').length === 1;
    }""")
    page.emulate_media(reduced_motion="reduce")
    verify_after_paint("reducedMotion.matches && !document.getAnimations().length")
    page.evaluate("starts.length=0")
    page.click("#focusDay")
    page.click("#all .check")
    assert page.inner_text("#n2") == "1"
    page.click("#finished .more")
    assert page.is_visible("#taskMenu")
    assert page.evaluate("!document.getAnimations().length && !starts.length")
    page.keyboard.press("Escape")
    page.emulate_media(reduced_motion="no-preference")
    verify_after_paint("!reducedMotion.matches")
    assert page.evaluate("""() => {
      data = {[day]: {work:'', items:Array.from({length:1000},(_,i)=>
        ({text:'示例 '+i,due:'',done:''}))}};
      index();
      render();
      const first = document.querySelector('#all .entry');
      data[day].items[500].text+='x';
      index();
      render();
      return first === document.querySelector('#all .entry') &&
        !$('all').getAnimations({subtree:true}).length;
    }""")
    assert not errors, errors


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="msedge", headless=True)
        try:
            check(browser.new_page(viewport={"width": 1066, "height": 784}))
            print("PASS motion")
        finally:
            browser.close()

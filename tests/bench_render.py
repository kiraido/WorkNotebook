"""Measure warm index + render + layout in an isolated Edge page, outside storage I/O."""
from pathlib import Path
from statistics import median
from playwright.sync_api import sync_playwright

with sync_playwright() as playwright:
    browser = playwright.chromium.launch(channel="msedge", headless=True)
    page = browser.new_page(viewport={"width": 1120, "height": 750})
    page.goto((Path(__file__).resolve().parents[1] / "src/notebook.html").as_uri())
    samples, reused = page.evaluate("""() => {
      data = { [day]: { work: '', items: Array.from({ length: 1000 }, (_, i) =>
        ({ text: 'task ' + i, due: '', done: '' })) } };
      index();
      render();
      document.body.offsetHeight;
      const first = document.querySelector('.entry');
      const samples = [];
      for (let i = 0; i < 7; i++) {
        const start = performance.now();
        data[day].items[500].text += 'x';
        index();
        render();
        document.body.offsetHeight;
        samples.push(performance.now() - start);
      }
      return [samples, first === document.querySelector('.entry')];
    }""")
    print(f"Median {median(samples):.1f} ms, first row reused = {reused}")
    browser.close()

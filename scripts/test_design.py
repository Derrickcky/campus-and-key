"""Visual regression and accessibility checks. See scripts/README.md for setup."""
import os
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

url = os.getenv("REPORT_URL", "http://127.0.0.1:8765/")
axe = Path(os.environ["AXE_JS"])
shots = os.getenv("DESIGN_SHOTS")
devices = {1440: ("desktop", 1000), 768: ("tablet", 1100), 390: ("mobile", 1000)}
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    page = browser.new_page(reduced_motion="reduce")
    issues = []
    page.on("pageerror", lambda e: issues.append(str(e)))
    page.on("console", lambda m: issues.append(m.text) if m.type=="error" else None)
    page.on("requestfailed", lambda r: issues.append(r.url))
    page.on("response", lambda r: issues.append(r.url) if r.status>=400 else None)
    page.goto(url)
    page.evaluate("document.fonts.ready")
    assert page.evaluate("""['16px Inter','16px "Source Serif"','italic 16px "Source Serif"']
      .every(f=>document.fonts.check(f))""")
    assert page.evaluate("""performance.getEntriesByType('resource')
      .every(r=>new URL(r.name).origin===location.origin)""")
    page.add_script_tag(path=str(axe))
    page.keyboard.press('Tab')
    assert page.locator('.skip').evaluate('n=>n===document.activeElement')
    page.keyboard.press('Enter')
    for w in [1920,1440,1366,1280,1024,960,768,760,560,430,390,375,320]:
        device,height = devices.get(w, ('',950))
        page.set_viewport_size(dict(width=w,height=height))
        for mode in ['light','dark']:
            assert page.get_attribute('html','data-theme')==mode
            page.evaluate("window.scrollTo(0,0)")
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), w
            overflow = page.evaluate("""[...document.querySelectorAll(
                'section,article,.plot,nav,table,.duo,.bar-row,.metrics,#filters,button,.metric h2,fieldset,figure')]
                .filter(n=>n.clientWidth&&n.scrollWidth>n.clientWidth+1).map(n=>n.id||n.className)""")
            assert not overflow,(w,mode,overflow)
            assert page.evaluate("""[...document.querySelectorAll('a[href^="#"]')]
                .every(a=>document.getElementById(a.hash.slice(1)))""")
            assert page.evaluate("""[...document.querySelectorAll('#map button')].every(b=>{
              const r=b.getBoundingClientRect();
              return r.left>=0 && r.right<=innerWidth
            })"""),w
            if device:
                print(device,mode,'KPI top',page.locator('.metrics').bounding_box()['y'])
                if shots:
                    page.screenshot(path=Path(shots)/f'{device}-after-{mode}.png')
                    if device=='desktop' and mode=='light':
                        for name in ('market-map','q4','insights'):
                            page.locator('#'+name).screenshot(path=Path(shots)/f'{name}.png')
                violations=page.evaluate("""async()=> (await axe.run({runOnly:{type:'tag',
                    values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}}))
                    .violations.map(v=>[v.id,v.nodes[0].target,v.nodes[0].failureSummary])""")
                assert not violations,(w,mode,violations)
            page.click('#theme')
    for i,link in enumerate(page.locator('header nav a').all()):
        page.locator('header .brand').focus()
        for _ in range(i+1):
            page.keyboard.press('Tab')
        assert link.evaluate("e=>e===document.activeElement")
        assert link.evaluate("e=>getComputedStyle(e).outlineStyle!=='none'")
        link.press('Enter')
        assert page.url.endswith(link.get_attribute('href'))
    assert not issues,issues
    print("PASS: assets, anchors, keyboard, responsive layouts and axe-core")
    browser.close()

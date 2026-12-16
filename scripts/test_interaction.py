"""Round two regression checks on the unmodified, locally served dashboard."""
import os
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

url = os.getenv('REPORT_URL', 'http://127.0.0.1:8765/')
shots = os.getenv('INTERACTION_SHOTS')


def check_tip(fragment):
    tip = page.locator('#market-tip')
    tip.wait_for(state='visible', timeout=1500)
    assert fragment in tip.text_content(), (fragment, tip.text_content())
    assert tip.evaluate("""el=>{
        const b=el.getBoundingClientRect();
        return b.left>=0 && b.top>=0 && b.right<=innerWidth && b.bottom<=innerHeight;
    }""")


def check_geometry():
    # Infer the expected length from the visible value and tick maximum.
    issues = page.evaluate("""() => {
      const errors=[];
      for (const plot of document.querySelectorAll('.plot')) {
        const id=plot.parentElement.id;
        const ticks=[...plot.querySelectorAll('.axis span')];
        if (!ticks.length) continue;
        const number=s=>Number(s.replace('−','-').replace(/[$,%]| days/g,''));
        const limit=number(ticks.at(-1).textContent);
        const split=plot.classList.contains('split');
        const first=split?-limit:0;
        for(const [i,tick] of ticks.entries()) {
          if (Math.abs(number(tick.textContent)-first-i*(limit-first)/4)>.0001)
            errors.push([id,'tick',tick.textContent]);
        }
        const firstRail=plot.querySelector('.rail').getBoundingClientRect();
        if (plot.classList.contains('columns') && firstRail.height>firstRail.width) {
          ticks.forEach((tick,i)=>{
            const box=tick.getBoundingClientRect();
            if(Math.abs(box.top+box.height/2-(firstRail.bottom-i*firstRail.height/4))>1)
              errors.push([id,'vertical tick alignment',i]);
          });
        }
        for (const mark of plot.querySelectorAll('.mark')) {
          const value=mark.lastElementChild.firstChild.textContent;
          const rail=mark.querySelector('.rail').getBoundingClientRect();
          const bar=mark.querySelector('.rail i').getBoundingClientRect();
          const vertical=rail.height>rail.width && plot.classList.contains('columns');
          const size=vertical?rail.height:rail.width;
          const length=vertical?bar.height:bar.width;
          const n=value==='—'?0:number(value);
          const drawn=length/size*(limit-first);
          if(!Number.isFinite(n)||Math.abs(drawn-Math.abs(n))>.0051+(limit-first)*.03/size)
            errors.push([id,value,drawn]);
          if (split && Math.abs((n<0?bar.right:bar.left)-rail.left-rail.width/2)>.1)
            errors.push([id,'zero',value]);
          if (vertical && Math.abs(rail.bottom-bar.bottom)>.1) errors.push([id,'baseline']);
        }
      }
      return errors;
    }""")
    assert not issues, issues[:6]


def capture(name):
    if shots:
        page.screenshot(path=Path(shots)/(name+'.png'))


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    errors=[]
    for width,height in [(1440,900),(768,980),(390,844),(320,640)]:
        page=browser.new_page(viewport=dict(width=width,height=height),
                              has_touch=width<=390,reduced_motion='reduce')
        page.set_default_timeout(4000)
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
        page.goto(url)
        page.evaluate('document.fonts.ready')
        assert page.locator('.axis').count()==10
        assert page.locator('.mark[tabindex="0"]').count()==10
        assert page.locator('#q5 [data-badge="Tied · Fastest"]').count()==4
        assert page.locator('#q3 .negative [data-badge]').count()==1
        assert page.locator('#q4 .negative [data-badge]').count()==2
        assert page.locator('.mark').first.evaluate("e=>getComputedStyle(e).transitionDuration")=='0s'
        check_geometry()
        for mode in ['light','dark']:
            assert page.get_attribute('html','data-theme')==mode
            for q in range(1,11):
                plot=page.locator(f'#q{q} .plot')
                mark=plot.locator('.mark').first
                mark.evaluate("m=>m.scrollIntoView({block:'center'})")
                mark.focus()
                mark.press('Enter')
                check_tip(mark.locator('span').first.text_content().split(' · ')[0])
                if q==4 and width==1440 and mode=='light':
                    capture('keyboard-chart')
                page.keyboard.press('ArrowDown')
                assert plot.locator('.mark').nth(1).evaluate('m=>m===document.activeElement')
                page.keyboard.press('End')
                assert plot.locator('.mark').last.evaluate('m=>m===document.activeElement')
                page.keyboard.press('Home')
                page.keyboard.press('Escape')
                assert page.locator('#market-tip').is_hidden()
            page.click('#theme')
        for selector in ['#chart button','#city-table button']:
            button=page.locator(selector).first
            button.evaluate("m=>m.scrollIntoView({block:'center'})")
            button.focus()
            button.press('Enter')
            assert button.evaluate("b=>b===document.activeElement && b.getAttribute('aria-pressed')==='true'")
            check_tip('Davis, CA')
            page.keyboard.press('Escape')
        sort=page.locator('.table-panel th button').nth(1)
        sort.press('Enter')
        assert page.locator('th[aria-sort]').count()==1
        assert 'Ascending' in page.inner_text('#sort-state')
        sort.press('Space')
        assert 'Descending' in page.inner_text('#sort-state')
        page.locator('#from').press('ArrowRight')
        assert page.input_value('#near')=='0.1'
        page.locator('#to').press('ArrowLeft')
        assert page.input_value('#far')=='15'
        page.locator('#q9 select').first.select_option('Carrboro, NC')
        page.locator('#q9 select').last.select_option('2024')
        assert page.locator('#q9 [data-badge="Tied · Peak"]').count()==2
        page.select_option('#q7 select','34')
        page.locator('#q8 input').first.fill('5000000')
        page.locator('#q8 input').last.fill('5000000')
        check_geometry()
        page.locator('#q10 input').first.fill('1')
        assert page.locator('#q10 .axis,#q10 .mark').count()==0
        pin=page.locator('#map button[aria-label$="Madison, WI"]')
        pin.evaluate("m=>m.scrollIntoView({block:'center'})")
        if width<=390:
            pin.tap()
            assert page.input_value('#city')=='Madison, WI'
            check_tip('Madison, WI')
            page.locator('#q9 .winner').first.tap()
            check_tip('Carrboro, NC')
            if width==390:
                capture('touch-chart')
        else:
            pin.hover()
            check_tip('Madison, WI')
            if width==1440:
                capture('map-hover')
        page.keyboard.press('Escape')
        assert page.locator('#market-tip').is_hidden()
        page.close()
        print('PASS',width)
    assert not errors,errors
    browser.close()

"""Fault injection in Chromium. The source files are never written."""
import os
import shutil
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
url = os.getenv('REPORT_URL', 'http://127.0.0.1:8765/')
source = (root/'assets/sales.js').read_text()


def check(page):
    assert page.locator('.study').count() == 10
    assert page.locator('#questions a').count() == 10
    assert page.evaluate("""() => ['NaN','Infinity','undefined'].every(s=>
        !document.body.innerText.includes(s) && !document.querySelector('[style*="'+s+'"]'))""")
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert not errors, errors


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(viewport={'width':320, 'height':800}, reduced_motion='reduce')
    page.set_default_timeout(5000)
    errors = []
    page.route("**/*", lambda r: r.continue_())  # Keep HTTP caching disabled across one-shot faults.
    page.on('pageerror', lambda e: errors.append(str(e)))
    attempt = 0
    for file, body in [
        ('sales', 'window.SALES={rows:[],campuses:[]};'),
        ('sales', None), ('data', None), ('data', 'window.HOME_DATA={cities:[null]}'),
        ('sales', source+'SALES.rows[0]=null'),
        ('sales', source+'SALES.rows[0][5]="2025-13"'),
        ('sales', source+'SALES.rows[0][2]=Infinity'),
        ('sales', source+'SALES.rows[0][7]=-1'),
        ('sales', source+'SALES.rows.pop()'),
        ('sales', source+'SALES.rows.forEach(r=>r[6]=null)'),
    ]:
        page.route('**/assets/'+file+'.js', lambda r: r.abort() if body is None else
                   r.fulfill(content_type='application/javascript', body=body), times=1)
        attempt += 1
        page.goto(url+f'?case={attempt}&city=Davis%2C+CA#questions')
        check(page)
        assert page.is_visible('#availability') and page.is_visible('#p2 .prose')
        assert page.locator('.answer a[href="#availability"]').count() == 10
        assert not page.locator('.mark').count()
    page.click('#theme')
    page.click('#q10 .answer a')
    page.locator('#availability button').press('Enter')
    page.wait_for_selector('#matches:has-text("941")')
    assert page.inner_text('#matches') == '941' and page.inner_text('#median') == '$889,000'
    assert page.get_attribute('html','data-theme') == 'dark'
    check(page)
    page.route('**/assets/states.js', lambda r: r.abort(), times=1)
    page.set_viewport_size({'width':1280,'height':850})
    page.goto(url+'?city=bad&near=-2&year=2025')
    assert 'Invalid link' in page.inner_text('#notice') and page.input_value('#year') == '2025'
    assert page.is_hidden('#map')
    page.click('#key [aria-label$="Madison, WI"]')
    assert page.input_value('#city') == 'Madison, WI'
    check(page)
    page.goto(url)
    for price, count in [('10000','4'), ('5000000','2')]:
        page.fill('#low', price)
        page.fill('#high', price)
        assert page.inner_text('#matches') == count
        page.click('#reset')
    for field, value, message in [('low','','prices'), ('near','2.45','tenths'),
                                  ('near','20','tenths'), ('low','6000000','Minimum price'),
                                  ('high','0','Minimum price'), ('high','10000.50','No matching')]:
        if message == 'No matching':
            page.fill('#low','10000.50')
        page.fill('#'+field,value)
        assert message in page.inner_text('#notice'), (field,value,page.inner_text('#notice'))
        assert page.is_disabled('#share') == (message!='No matching')
        assert page.inner_text('#median') == '—'
        check(page)
        page.locator('#recover').press('Enter')
        assert page.evaluate('document.activeElement.id') == 'city'
        assert page.inner_text('#matches') == '35,371'
    page.route('**/assets/sales.js', lambda r: r.fulfill(content_type='application/javascript',
               body=source+'SALES.rows.forEach(r=>{r[3]=0;r[4]=0;r[7]=0})'), times=1)
    page.goto(url+'?beds=0&near=0&far=0')
    assert page.input_value('#beds') == '0'
    assert page.inner_text('#matches') == '35,371' and page.inner_text('#dom') == '0 days'
    page.fill('#q10 input >> nth=1','0')
    assert '0 miles' in page.inner_text('#q10 .answer')
    check(page)
    print('PASS: unavailable releases, keyboard retry, missing map, link recovery, ranges and zeros')
    browser.close()

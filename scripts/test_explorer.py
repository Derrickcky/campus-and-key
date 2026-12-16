"""Verify interactive dashboard against the original read-only SQLite source."""
import os
import shutil
import sqlite3
import statistics
from pathlib import Path
from urllib.parse import urlsplit, parse_qs
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
url = os.getenv('REPORT_URL', 'http://127.0.0.1:8765/')
db = sqlite3.connect(f'file:{root}/data/college_town_home_sales.sqlite?mode=ro', uri=True)


def expected(extra='1', params=()):
    prices = [p for p, in db.execute(
        'SELECT sale_price FROM home_sales WHERE sale_price BETWEEN 10000 AND 5000000 AND '+extra,
        params)]
    amount = '—'
    if prices:
        mid = statistics.median(prices)
        amount = f'${mid:,.0f}' if mid==int(mid) else f'${mid:,.2f}'
    return [amount, f'{len(prices):,}']


def check(*args):
    actual = [page.inner_text('#median'), page.inner_text('#matches')]
    assert actual == expected(*args), (actual, expected(*args))
    print(args, actual)


def drag(which, start, end):
    rect = page.locator('#'+which).bounding_box()
    def x(fraction):
        return rect['x']+10+(rect['width']-20)*fraction
    y = rect['y']+rect['height']/2
    page.mouse.move(x(start),y)
    page.mouse.down()
    page.mouse.move(x(end),y,steps=6)
    page.mouse.up()


def shot(selector, name):
    if os.getenv('SCREENSHOTS'):
        path = Path(os.environ['SCREENSHOTS'])/(name+'.png')
        page.locator(selector).screenshot(path=path)


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    context = browser.new_context(viewport=dict(width=1360,height=1000), reduced_motion='reduce',
                                  permissions=['clipboard-read','clipboard-write'])
    page = context.new_page()
    errors = []
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('console',lambda m: errors.append(m.text) if m.type=='error' else None)
    page.on('requestfailed',lambda r: errors.append(r.url))
    page.goto(url)
    check()
    fixed = page.locator('.study').all_text_contents()[:6]
    assert page.locator('#map button').count()==18
    assert page.locator('#land').get_attribute('d').startswith('M')
    assert page.locator('#basement option').all_text_contents()==['Any','Yes','No','Unknown']
    for option, where in [('Yes','has_basement=1'),('No','has_basement=0'),
                          ('Unknown','has_basement IS NULL'),('Any','1')]:
        page.select_option('#basement',option)
        check(where)
    page.select_option('#city','Pittsboro, NC')
    check("city='Pittsboro' AND state='NC'")
    page.click('#reset')
    for value in ['10000','5000000']:
        page.fill('#low',value)
        page.fill('#high',value)
        check('sale_price=?',(int(value),))
    page.click('#reset')
    page.locator('#slider').scroll_into_view_if_needed()
    drag('from',0,.2)
    drag('to',1,.8)
    near, far = [float(page.input_value('#'+i)) for i in ('near','far')]
    assert 0<near<far<15.1
    check('miles_to_campus BETWEEN ? AND ?', (near,far))
    for field in ['near','far']:
        page.fill('#'+field,'3.4')
    assert all(page.input_value('#'+i)=='3.4' for i in ('from','to'))
    check('miles_to_campus=3.4')
    page.click('#reset')
    for key, val in dict(year='2025', beds='3', basement='Yes').items():
        page.select_option('#'+key,val)
    for key, val in dict(low='300000',high='550000',near='2',far='5').items():
        page.fill('#'+key,val)
    pin = '#map [aria-label$="Madison, WI"]'
    page.click(pin)
    where = """sale_date LIKE '2025-%' AND beds=3 AND has_basement=1
               AND sale_price BETWEEN 300000 AND 550000 AND miles_to_campus BETWEEN 2 AND 5"""
    check(where+" AND city='Madison' AND state='WI'")
    assert page.input_value('#city')=='Madison, WI'
    page.click('#share')
    shared = page.evaluate('navigator.clipboard.readText()')
    assert len(parse_qs(urlsplit(shared).query))==8
    page.click('#reset')
    page.goto(shared)
    page.reload()
    assert page.get_attribute(pin,'aria-pressed')=='true'
    for key, val in parse_qs(urlsplit(shared).query).items():
        assert page.input_value('#'+key)==val[0]
    check(where+" AND city='Madison' AND state='WI'")
    shot('#explorer','desktop')
    for field, target, city in [('first','left','Ann Arbor, MI'),('second','right','Madison, WI')]:
        page.select_option('#'+field,city)
        assert page.locator('#'+target+' strong').all_text_contents()==expected(
            where+" AND city||', '||state=?",(city,))
    assert page.locator('.study').all_text_contents()[:6]==fixed
    page.fill('#high','10000')
    assert page.is_disabled('#share') and 'Check' in page.inner_text('#notice')
    page.fill('#high','300000')
    page.select_option('#beds','34')
    assert 'No matching' in page.inner_text('#notice')
    page.click('#reset')
    for i in range(5):
        header=page.locator('.table-panel thead th').nth(i)
        for key in ['Enter','Space']:
            header.locator('button').press(key)
            direction=header.get_attribute('aria-sort')
            assert direction==('ascending' if key=='Enter' else 'descending')
            values=page.locator(f'.table-panel tbody td:nth-child({i+1})').all_text_contents()
            if i:
                values=[float(v.strip('$').replace(',','')) for v in values]
            assert values==sorted(values,reverse=key=='Space')
    page.click('#theme')
    page.reload()
    assert page.get_attribute('html','data-theme')=='dark'
    shot('#explorer','dark')
    for width in [1440,1024,768,600,390,320]:
        page.set_viewport_size(dict(width=width,height=900))
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'),width
        for selector in ['table','.table-scroll','.duo','#map','.plot','#filters','.metrics']:
            assert page.locator(selector).evaluate_all(
                'nodes=>nodes.every(n=>n.scrollWidth<=n.clientWidth+1)'), (width,selector)
        if width==390:
            page.click('#key [aria-label$="Davis, CA"]')
            check("city='Davis' AND state='CA'")
            assert page.locator('.table-panel tbody tr').first.evaluate('n=>getComputedStyle(n).display')=='block'
            shot('.pair','comparison')
            page.locator('.table-panel thead th').nth(1).locator('button').press('Enter')
            assert page.locator('.table-panel thead th').nth(1).get_attribute('aria-sort')=='ascending'
            shot('.table-panel','table')
            page.click('#theme')
            shot('#explorer','mobile')
    assert page.locator('.plot').evaluate_all('nodes=>new Set(nodes.map(n=>n.className)).size')>=3
    methods=page.locator('#methodology').text_content()
    for text in ('Q2','Q3','Q9','listing_id','contract','Unknown','Deloitte','$10,000','$5,000,000'):
        assert text.lower() in methods.lower(),text
    assert not errors,errors
    print('PASS: all ten explorer checks')
    browser.close()

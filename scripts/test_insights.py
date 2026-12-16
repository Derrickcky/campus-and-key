"""Compare the rendered Insights section with the original SQLite database."""
import os
from pathlib import Path
import shutil
import sqlite3
import statistics
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
db = sqlite3.connect(f'file:{root}/data/college_town_home_sales.sqlite?mode=ro', uri=True)
city = "city='Athens' AND state='GA'"
peak, = db.execute(f'SELECT MAX(sale_price) FROM home_sales WHERE {city}').fetchone()
limits = ['1', f'NOT ({city} AND sale_price={peak})', 'sale_price BETWEEN 10000 AND 5000000']
expected, means = [], []
for condition in limits:
    ranked = db.execute(f"""
        SELECT city,state,COUNT(*),AVG(sale_price),RANK() OVER (ORDER BY AVG(sale_price) DESC)
        FROM home_sales WHERE {condition} GROUP BY city,state ORDER BY 5
    """).fetchall()
    assert len(ranked)==18
    if len(expected)<2:
        assert [r[0] for r in ranked[8:11]] == (
            ['Athens','Madison','State College'] if not expected else
            ['Madison','State College','Athens'])
    _,_,count,avg,rank = next(r for r in ranked if r[:2]==('Athens','GA'))
    amounts = [v for v, in db.execute(f'SELECT sale_price FROM home_sales WHERE {city} AND ({condition})')]
    med = statistics.median(amounts)
    expected.append([f'{count:,}',f'${avg:,.2f}',f'${med:,.0f}',str(rank)])
    means.append(avg)
assert expected[0][2]==expected[1][2]==expected[2][2]
assert len(amounts)==2805
low,high = db.execute(f'SELECT SUM(sale_price<10000),SUM(sale_price>5000000) FROM home_sales WHERE {city}').fetchone()
print(expected)

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    page = browser.new_page(viewport=dict(width=1360,height=950),reduced_motion='reduce')
    errors = []
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('console',lambda m: errors.append(m.text) if m.type=='error' else None)
    page.goto(os.getenv('REPORT_URL','http://127.0.0.1:8765/'))
    page.click('header a[href="#insights"]')
    assert page.url.endswith('#insights') and page.inner_text('#insights-title')=='Insights'
    for article in ['#p1','#p2']:
        words = page.inner_text(article+' .prose').split()
        print(article,len(words),'words')
        assert 150<=len(words)<=300
    for key, value in dict(peak=f'${peak:,}',cities='18',before='9th',after='11th',
                           effect=f'${means[0]-means[1]:,.2f}',median=expected[0][2],
                           low=str(low),high=str(high)).items():
        assert page.inner_text(f'[data-value="{key}"]')==value
    for i,row in enumerate(page.locator('#athens-rows tr').all()):
        assert row.locator('td').all_text_contents()==expected[i]
    assert page.locator('#athens-rows tr').count()==3
    assert page.locator('#athens-bars b').all_text_contents()==[r[1] for r in expected]
    for i,bar in enumerate(page.locator('.measure').all()):
        ratio = bar.evaluate("e=>parseFloat(e.style.getPropertyValue('--average'))")
        assert abs(ratio-100*means[i]/max(means))<1e-6
    initial = page.text_content('#insights')
    page.select_option('#city','Davis, CA')
    page.click('.table-panel thead th button')
    assert initial==page.text_content('#insights')
    for width in (1360,1024,768,390,320):
        page.set_viewport_size(dict(width=width,height=950))
        for mode in ('light','dark'):
            assert page.get_attribute('html','data-theme')==mode
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth'), width
            assert page.locator('#insights, #insights figure, #insights table, #insights article').evaluate_all(
                'nodes=>nodes.every(n=>n.scrollWidth<=n.clientWidth+1)'),width
            if os.getenv('SCREENSHOTS') and (width,mode) in [(1360,'light'),(390,'dark')]:
                page.locator('#insights').screenshot(path=Path(os.environ['SCREENSHOTS'])/f'insights-{mode}.png')
            page.click('#theme')
    assert not errors,errors
    print('PASS: Insights data, word counts, navigation, filter independence, themes and layout')
    browser.close()

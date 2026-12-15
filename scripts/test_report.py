import pandas as pd, sqlite3
db=sqlite3.connect('file:data/college_town_home_sales.sqlite?mode=ro',uri=True)
x=pd.read_sql("select city||', '||state as place, university, sale_price p, beds, miles_to_campus miles, tax_annual_amount tax, julianday(contract_date)-julianday(list_date) days, sale_date from home_sales",db,parse_dates=['sale_date'])
x['year']=x.sale_date.dt.year
v=x[x.p.between(10000,5000000)]
a=x.groupby('place').p.agg(['mean','median','max'])
a['gap']=100*(a['mean']-a['median'])/a['median']
a['valid']=v.groupby('place').p.mean()
a['before']=a['mean'].rank(method='min',ascending=False)
a['after']=a.valid.rank(method='min',ascending=False)
c=v.groupby(['university','year']).p.median().unstack()
c['change']=100*(c[2025]-c[2024])/c[2024]
c['days']=v.groupby('university').days.median()
t=v[(v.tax>0)&(v.tax*10<v.p)].groupby('university')[['tax','p']].sum()
c['burden']=100*t.tax/t.p

# Run from the repository root with the site served over HTTP.
import os, shutil
from playwright.sync_api import sync_playwright

def marks(q):
    return page.locator(f'#q{q} .mark').evaluate_all(
        "rows=>rows.map(row=>[...row.children].map(s=>s.textContent))")

def check(q, expected):
    actual={name:value for name,_,value in marks(q)}
    assert actual==expected,(q,actual,expected)

def money(n):
    return f'${n:,.0f}' if float(n).is_integer() else f'${n:,.2f}'

def answer(q):
    return page.locator(f'#q{q} .answer').text_content()

def sample(q, frame, key, fmt):
    stats=frame.groupby('place')[key].agg(['median','count']).reindex(a.index)
    check(q,{name:(fmt(row['median']) if row['count'] else '—')+
             f"{int(row['count']):,} sales" if pd.notna(row['count']) else '—0 sales'
             for name,row in stats.iterrows()})
    for name in stats.index[stats['median']==stats['median'].min()]:
        assert name in answer(q)

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'))
    page=browser.new_page()
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    page.goto(os.getenv('REPORT_URL','http://127.0.0.1:8765/'))
    assert page.locator('.study').count()==10,errors
    for i in range(1,11):
        print(i,answer(i))
    check(1,v.groupby('place').p.median().map(money).to_dict())
    check(2,{n:f"{r.gap:.2f}%"+money(r['mean'])+' / '+money(r['median']) for n,r in a.iterrows()})
    check(3,{f'{n} · {r.before:g} → {r.after:g}':(f'{r.before-r.after:+g}' if r.before!=r.after else '0')+
             money(r['mean'])+' → '+money(r.valid) for n,r in a.iterrows()})
    check(4,{n:f'{r.change:.2f}%'+money(r.loc[2024.0])+' → '+money(r.loc[2025.0]) for n,r in c.iterrows()})
    check(5,{n:f'{r.days:g} days{v[v.university==n].days.count():,} sales' for n,r in c.iterrows()})
    check(6,{n:f'{r.burden:.2f}%{int(((v.university==n)&(v.tax>0)&(10*v.tax<v.p)).sum()):,} sales' for n,r in c.iterrows()})
    fixed=page.locator('.study').all_text_contents()[:6]
    for beds in [3,1,34,4]:
        page.select_option('#q7 select',str(beds))
        sample(7,v[v.beds==beds],'p',money)
    bounds=page.locator('#q8 input')
    for lo,hi in [(200000,500000),(10000,10000),(5000000,5000000),(0,90000000),(324567.5,401234)]:
        bounds.nth(0).fill(str(lo))
        bounds.nth(1).fill(str(hi))
        sample(8,v[v.p.between(lo,hi)].dropna(subset=['days']),'days',lambda n:f'{n:g} days')
    bounds.first.fill('600000')
    assert 'must not exceed' in answer(8) and not marks(8)
    bounds.first.fill('')
    assert not marks(8)
    import calendar
    for place,year in [('Athens, GA',2025),('Carrboro, NC',2024),('Davis, CA',2026),('Madison, WI',2023)]:
        page.locator('#q9 select').first.select_option(place)
        page.locator('#q9 select').last.select_option(str(year))
        m=x[(x.place==place)&(x.year==year)].sale_date.dt.month.value_counts()
        check(9,{calendar.month_name[i]:str(m.get(i,0)) for i in range(1,13)})
        assert all(calendar.month_name[i] in answer(9) for i in m[m==m.max()].index)
    for campus,budget,beds in [('Purdue University',400000,3),('University of Florida',10000,3),
                               ('University of Florida',9999,0),('University of Virginia',5000000,6),
                               ('University of Virginia',88888888,6),('University of Georgia',312345,99)]:
        page.select_option('#q10 select',campus)
        page.locator('#q10 input').first.fill(str(budget))
        page.locator('#q10 input').last.fill(str(beds))
        d=v[(v.university==campus)&(v.p<=budget)&(v.beds>=beds)].miles
        assert answer(10).startswith(f'{len(d):,} matching sales.')
        if len(d):
            assert f'{d.median():g} miles' in answer(10)
        counts=d.dropna().astype(int).value_counts()
        check(10,{f'{i}–{i+1}':f'{counts.get(i,0):,}' for i in range(int(d.max())+1)} if len(d) else {})
    page.select_option('#city',label='Champaign, IL')
    assert page.inner_text('#scope')=='Champaign, IL'
    page.locator('.bar-row').first.click()
    assert page.inner_text('#scope')=='Davis, CA'
    page.select_option('#sort','price-asc')
    assert 'Urbana' in page.locator('.bar-row').first.inner_text()
    with page.expect_download() as download:
        page.click('#download')
    assert len(download.value.path().read_text().splitlines())==19
    page.click('#reset')
    assert page.inner_text('#sales')=='35,442'
    assert fixed==page.locator('.study').all_text_contents()[:6]
    page.reload()
    for w in [1280,390,360]:
        page.set_viewport_size(dict(width=w,height=800))
        assert page.evaluate('document.documentElement.scrollWidth')<=w,w
    # Missing distances are absent from this release. Simulate them only in memory.
    def missing(route):
        source = route.fetch().body()
        route.fulfill(body=source+b"\nSALES.rows.forEach(row=>row[7]=null);",
                      content_type="application/javascript")
    page.route("**/assets/sales.js", missing)
    page.reload()
    assert 'Median unavailable' in answer(10) and '3,169 missing distances' in answer(10)
    assert not marks(10)
    assert not errors,errors
    print('PASS')
    browser.close()

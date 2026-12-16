'use strict';
(() => {
  const titles=[
    'Which city has the highest median price?',
    'Where does the mean most exceed the median?',
    'Which cities change rank?',
    'How did campus prices change?',
    'Where do homes go under contract fastest?',
    'How large is the property tax burden?',
    'Where is the median price lowest?',
    'Where do homes sell fastest in your range?',
    'When do sales peak?',
    'How close to campus can you buy?'
  ];
  const jump = document.querySelector('#questions');
  const report = document.querySelector('#report');
  const select = (label, options, initial) => `<label>${label}<select>${options.map(o =>
    `<option ${o===initial?'selected':''}>${o}</option>`).join('')}</select></label>`;
  const input = (label, value, step='any') =>
    `<label>${label}<input type="number" min="0" step="${step}" required value="${value}"></label>`;
  function section(id, note, controls='') {
    const title=titles[id-1];
    jump.insertAdjacentHTML('beforeend', `<a href="#q${id}" title="${title}" aria-label="Q${id} — ${title}">Q${id}</a>`);
    const panel = document.createElement('section');
    panel.id = 'q'+id;
    panel.className = 'panel study';
    panel.innerHTML = `<div><p class="eyebrow"><span class="number">Q${id}</span> ${controls?'INTERACTIVE':'MARKET REPORT'}</p>
      <h2>${title}</h2><p class="method">${note}</p>
      <div class="fields">${controls}</div><p class="answer" aria-live="polite"></p>
      <a href="#questions">↑ All questions</a></div><div class="plot"></div>`;
    report.append(panel);
    return panel;
  }
  if (!document.getElementById('availability').hidden) {
    titles.forEach((_,i)=>{
      const panel=section(i+1,'Results unavailable until the sales data loads.');
      panel.querySelector('.answer').innerHTML='<a href="#availability">Return to retry loading</a>';
      panel.querySelector('.plot').hidden=true;
    });
    return;
  }
  const {campuses, rows} = window.SALES;
  const cities = HOME_DATA.cities.map(c => c.city + ', ' + c.state);
  const sales = rows.map(([city, campus, price, beds, days, date, tax, miles]) =>
    ({city:cities[city], campus:campuses[campus], price, beds, days,
      year:Number(date.slice(0,4)), month:Number(date.slice(5)), tax, miles}));
  const valid = sales.filter(r => r.price >= 10000 && r.price <= 5000000);
  const timed = valid.filter(r => r.days !== null);
  const num = n => n.toLocaleString('en-US', {maximumFractionDigits:3});
  const usd = n => '$' + n.toLocaleString('en-US', {minimumFractionDigits:Number.isInteger(n)?0:2, maximumFractionDigits:2});
  const pct = n => n.toFixed(2) + '%';
  const days = n => num(n) + ' days';
  const sum = (group, key) => group.reduce((s,r) => s + r[key], 0);
  const mean = group => sum(group,'price') / group.length;
  function median(group, key='price') {
    const values = group.map(r => r[key]).filter(Number.isFinite).sort((a,b) => a-b);
    const mid = Math.floor(values.length/2);
    return values.length ? (values[mid] + values[(values.length-1)>>1])/2 : null;
  }
  function groups(source, key, calculate) {
    const names = key === 'city' ? cities : campuses;
    return names.map(name => ({name, ...calculate(source.filter(r => r[key] === name))}));
  }
  const asc = (a,b) => (a.v ?? Infinity) - (b.v ?? Infinity);
  const desc = (a,b) => asc(b,a);
  function extreme(data, fn) {
    const value = fn(...data.map(r => r.v).filter(Number.isFinite));
    return data.filter(r => r.v === value);
  }
  const describe = (items, fmt) => items.map(r => r.name + ' (' + fmt(r.v) + ')').join(', ');
  function draw(panel, answer, data=[], highlights=[], format=num, type='bars') {
    panel.querySelector('.answer').textContent = answer;
    const plot = panel.querySelector('.plot');
    plot.className = 'plot '+type;
    plot.innerHTML = data.map(r => {
      return `<div class="mark ${highlights.includes(r)?'winner':''} ${r.v<0?'negative':''}"><span>${r.label || r.name}</span><span class="rail" aria-hidden="true"><i></i></span>
        <span>${r.v===null?'—':format(r.v)}${r.detail?`<small>${r.detail}</small>`:''}</span></div>`;
    }).join('');
    MarketUI.chart(panel,data,highlights,format);
  }
  function single(panel, data, fn, label, fmt, type) {
    const winners = extreme(data,fn);
    draw(panel, winners.length ? label + ' ' + describe(winners,fmt) + '.' : 'No eligible sales.',
      data.sort(fn===Math.min?asc:desc), winners, fmt, type);
  }
  single(section(1,'Sales from $10,000 through $5,000,000 inclusive. The dashboard selection does not affect Q1–Q6.'),
    groups(valid,'city',g => ({v:median(g)})), Math.max,'Highest median in',usd);

  const gaps = groups(sales,'city',g => {
    const m = median(g), avg = mean(g), peak = Math.max(...g.map(r=>r.price));
    return {v:100*(avg-m)/m, median:m, avg, peak, without:(sum(g,'price')-peak)/(g.length-1),
      detail:usd(avg)+' / '+usd(m)};
  }).sort(desc);
  const largest = extreme(gaps,Math.max);
  draw(section(2,
    'All prices. Each gap is the difference divided by the median. Dollar amounts show mean / median.'),
    largest.map(r => `In ${r.name}, the mean exceeds the ${usd(r.median)} median by ${pct(r.v)}, the largest gap. Without the single ${usd(r.peak)} sale, the mean drops from ${usd(r.avg)} to ${usd(r.without)}. The median depends only on the middle prices.`).join(' '),
    gaps,largest,pct);

  const ranks = gaps.map(r => ({name:r.name, all:r.avg,
    clean:mean(valid.filter(s => s.city===r.name))}));
  const rank = (key,value) => 1+ranks.filter(r => r[key]>value).length;
  for (const r of ranks) {
    r.before = rank('all',r.all);
    r.after = rank('clean',r.clean);
    r.label = r.name+' · '+r.before+' → '+r.after;
    r.v = r.before-r.after;
    r.detail = usd(r.all)+' → '+usd(r.clean);
  }
  ranks.sort((a,b)=>a.before-b.before);
  const moved = ranks.filter(r => r.v);
  const shift = n => n>0?'+'+n:String(n);
  draw(section(3,
    'Mean price and rank before → after the price limit. Rank 1 is highest. Right of center means a rise.'),
    moved.map(r => `${r.name} ${r.before} → ${r.after} (${shift(r.v)})`).join('. ')+'.',
    ranks,moved,shift,'split');

  const changes = groups(valid,'campus',g => {
    const year = y => median(g.filter(r=>r.year===y));
    const a=year(2024), b=year(2025);
    return {v:100*(b-a)/a, detail:usd(a)+' → '+usd(b)};
  }).sort(desc);
  const best = extreme(changes,Math.max);
  draw(section(4,'Median sale prices in 2024 → 2025, grouped by closing year. Left of center indicates a decline.'),
    'Largest increase at '+describe(best,pct)+'. Declines at '+describe(changes.filter(r=>r.v<0),pct)+'.',
    changes,best,pct,'split');

  function both(panel,data,fmt,low,high) {
    const min=extreme(data,Math.min), max=extreme(data,Math.max);
    draw(panel,low+' '+describe(min,fmt)+'. '+high+' '+describe(max,fmt)+'.',
      data.sort(asc),[...min,...max],fmt,'dots');
  }
  both(section(5,
    'Median calendar days from listing to contract. Both dates are required. Same-day contracts count as zero.'),
    groups(timed,'campus',g=>({v:median(g,'days'),detail:num(g.length)+' sales'})),days,'Fastest at','Slowest at');
  both(section(6,
    'Total annual tax divided by total sale price, as a percentage. Both sums use sales with positive tax strictly below 10% of price.'),
    groups(valid.filter(r=>r.tax>0 && 10*r.tax<r.price),'campus',
      g=>({v:100*sum(g,'tax')/sum(g,'price'),detail:num(g.length)+' sales'})),pct,'Lowest at','Highest at');

  function interactive(panel, update) {
    const fields = [...panel.querySelectorAll('select,input')];
    function refresh() {
      if (fields.some(f=>!f.validity.valid)) return draw(panel,'Enter nonnegative amounts and whole bedroom counts.');
      update(panel,...fields.map(f=>f.tagName==='INPUT'?f.valueAsNumber:f.value));
    }
    panel.addEventListener('input',refresh);
    refresh();
  }
  const choices = key => [...new Set(sales.map(r=>r[key]).filter(v=>key==='year' ? v>0 : v!=null))].sort((a,b)=>a-b);
  const sample = key => g => ({v:median(g,key), detail:num(g.length)+' sales'});
  interactive(section(7,'Only sales with exactly the selected bedroom count qualify.',
    select('Exact bedrooms',choices('beds'),3)), (panel,beds) =>
    single(panel,groups(valid.filter(r=>r.beds===+beds),'city',sample('price')),Math.min,'Lowest median in',usd));

  interactive(section(8,
    'Median days to contract with both dates present. Both limits are inclusive within $10,000–$5,000,000.',
    input('Minimum price ($)',200000)+input('Maximum price ($)',500000)),(panel,min,max)=>{
      if (min>max) return draw(panel,'Minimum price must not exceed maximum price.');
      single(panel,groups(timed.filter(r=>r.price>=min && r.price<=max),'city',sample('days')),
        Math.min,'Shortest median in',days);
    });

  const months='January February March April May June July August September October November December'.split(' ');
  interactive(section(9,
    'All prices by closing month. Missing closing dates are excluded. 2023 and 2026 cover partial years.',
    select('City',cities,'Athens, GA')+select('Closing year',choices('year'),2025)),(panel,city,year)=>{
      const counts=months.map(name=>({name,v:0}));
      for (const r of sales) if (r.city===city && r.year===+year) counts[r.month-1].v++;
      const peaks=extreme(counts,Math.max);
      draw(panel,peaks[0].v ? `${city} in ${year} peaked in ${peaks.map(r=>r.name).join(' and ')} with ${num(peaks[0].v)} sales${peaks.length>1?' each':''}.`:'No dated sales.',
        counts,peaks[0].v?peaks:[],num,'columns');
    });

  interactive(section(10,
    'Straight-line distance for qualifying sales at or below budget with at least the selected bedrooms. Bars count sales by mile, including the lower endpoint. Green marks the median interval.',
    select('Campus area',campuses,campuses[0])+input('Maximum budget ($)',400000)+input('Minimum bedrooms',3,1)),
    (panel,campus,budget,beds)=>{
      const matches=valid.filter(r=>r.campus===campus && r.price<=budget && r.beds>=beds);
      const known=matches.filter(r=>Number.isFinite(r.miles));
      if (!matches.length) return draw(panel,'0 matching sales. No median distance.');
      const mid=median(known,'miles');
      const bins=Array.from({length:1+Math.max(-1,...known.map(r=>Math.floor(r.miles)))},
        (_,i)=>({name:i+'–'+(i+1),v:0}));
      known.forEach(r=>bins[Math.floor(r.miles)].v++);
      draw(panel,`${num(matches.length)} matching sales. ${mid===null?'Median unavailable':'Median distance of '+num(mid)+' miles'}. ${num(matches.length-known.length)} missing distances excluded from the median and chart.`,
        bins,bins.filter((r,i)=>mid!==null && i===Math.floor(mid)),num,'histogram');
    });
})();

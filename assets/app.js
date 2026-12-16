'use strict';
(() => {
  const $ = id => document.getElementById(id);
  function theme(dark) {
    document.documentElement.dataset.theme=dark?'dark':'light';
    $('theme').setAttribute('aria-pressed',String(dark));
    $('theme').textContent=dark?'☀ Light mode':'☾ Dark mode';
  }
  try {theme(localStorage.getItem('ck-theme')==='dark');} catch {theme(false);}
  $('theme').onclick=()=>{
    theme(document.documentElement.dataset.theme!=='dark');
    try {localStorage.setItem('ck-theme',document.documentElement.dataset.theme);} catch {}
  };

  // Offset labels only. Dots and state geometry share an equirectangular projection.
  const offsets={
    'Davis':[130,330], 'Middleton':[388,38], 'Madison':[590,38],
    'Iowa City':[355,117], 'Champaign':[355,185], 'Savoy':[355,253],
    'Urbana':[355,321], 'West Lafayette':[355,389], 'Lafayette':[510,480],
    'Newberry':[600,540], 'Gainesville':[862,535], 'Athens':[875,464],
    'Pittsboro':[906,407], 'Chapel Hill':[906,350], 'Carrboro':[906,293],
    'Charlottesville':[906,236], 'State College':[906,179], 'Ann Arbor':[855,95]
  };
  const availability=$('availability');
  availability.classList.remove('loading');
  if (!releaseAvailable(window.HOME_DATA,window.SALES,offsets)) {
    availability.innerHTML=`<h2>Sales data unavailable</h2>
      <p>The local files are missing, incomplete or unreadable. Retry to reload your saved view.</p>
      <button>Retry loading</button> · <a href="#methodology">Data and methods</a>`;
    availability.querySelector('button').onclick=()=>location.reload();
    for (const id of ['market-map','compare','comparison']) {
      $(id).innerHTML='<a href="#availability">Sales data unavailable · Return to retry</a>';
    }
    for(const el of document.querySelectorAll('#explorer .toolbar,.metrics,#filters,#notice,.table-panel,#chart-help')) el.hidden=true;
    return;
  }
  availability.hidden=true;
  const {cities,overall} = HOME_DATA;
  const name = c => c.city+', '+c.state;
  const num = n => n==null?'—':n.toLocaleString('en-US');
  const money = n => n==null?'—':'$'+n.toLocaleString('en-US',{minimumFractionDigits:Number.isInteger(n)?0:2});
  const median = values => {
    if (!values.length) return null;
    values.sort((a,b)=>a-b);
    return (values[Math.floor(values.length/2)]+values[Math.floor((values.length-1)/2)])/2;
  };
  const sales = SALES.rows.filter(r=>r[2]>=10000 && r[2]<=5000000)
    .map(([city,campus,price,beds,days,date,,miles,flag])=>({
      city,campus,price,beds,days,date,year:date.slice(0,4),miles,
      basement:flag===null?'Unknown':flag===1?'Yes':'No'
    }));
  function summary(rows) {
    const timing=rows.map(r=>r.days).filter(Number.isFinite);
    return {sales:rows.length,median:median(rows.map(r=>r.price)),dom:median(timing),count:timing.length};
  }
  const ids=['city','year','beds','basement','low','high','near','far'];
  for (const id of ['first','second','city']) {
    cities.forEach(c=>$(id).add(new Option(name(c),name(c))));
  }
  $('first').value='Champaign, IL';
  $('second').value='Madison, WI';
  for(const id of ['year','beds']) {
    [...new Set(sales.map(r=>r[id]).filter(v=>v!==null && v!==''))].sort((a,b)=>a-b)
      .forEach(v=>$(id).add(new Option(v,v)));
  }
  function restore() {
    $('filters').reset();
    let ignored=false;
    const params=new URLSearchParams(location.search);
    for(const id of ids) {
      const field=$(id), value=params.get(id);
      if (value===null) continue;
      if (field.options && ![...field.options].some(o=>o.value===value)) { ignored=true; continue; }
      field.value=value;
      if (!field.validity.valid) { ignored=true; field.value=field.defaultValue; }
    }
    render();
    if (ignored) $('notice').prepend('Invalid link values were reset to defaults. ');
  }
  function save() {
    const url=new URL(location.href);
    ids.forEach(id=>url.searchParams.set(id,$(id).value));
    if(location.protocol!=='file:' && url.href!==location.href) history.replaceState(null,'',url);
  }
  $('share').onclick=async()=>{
    const link=new URL(location.href);
    ids.forEach(id=>link.searchParams.set(id,$(id).value));
    link.hash='explorer';
    try {
      await navigator.clipboard.writeText(link.href);
      $('shared').textContent='Link copied';
    } catch { window.prompt('Copy your filtered link',link.href); }
  };
  const svg=$('map').querySelector('svg');
  if(typeof window.STATES!=='string' || !/^M[0-9MZL,. \-]+$/i.test(window.STATES)) {
    $('map').hidden=true;
    $('market-map').querySelector('.panel-foot').textContent='Map unavailable. Select a city from the list instead.';
    $('key').classList.add('list-only');
  } else svg.innerHTML='<path id="land" fill-rule="evenodd" d="'+STATES+'"/>';
  function choose(value) {
    $('city').value=value;
    render();
  }
  const pins=cities.map((c,i)=>{
    const [x,y]=offsets[c.city], lon=(c.longitude+126)*16, lat=(51-c.latitude)*21;
    const g=document.createElementNS(svg.namespaceURI,'g');
    g.innerHTML=`<line x1="${lon}" y1="${lat}" x2="${x}" y2="${y}"/><circle cx="${lon}" cy="${lat}" r="6"/>`;
    svg.append(g);
    const pin=document.createElement('button');
    pin.innerHTML=`<b>${i+1}</b> <span>${name(c)}</span>`;
    pin.setAttribute('aria-label',(i+1)+' '+name(c));
    pin.style.left=x/10+'%';
    pin.style.top=y/5.7+'%';
    $('map').append(pin);
    const key=pin.cloneNode(true);
    $('key').append(key);
    const activate=()=>choose($('city').value===name(c)?'all':name(c));
    pin.onclick=key.onclick=g.onclick=activate;
    return {pin,key,g};
  });
  let results=[],order='median',direction=-1;
  const columns=['city','sales','count','median','dom'];
  const headers=[...document.querySelectorAll('.table-panel thead th')];
  const labels=headers.map(h=>h.textContent);
  headers.forEach((h,i)=>{
    h.innerHTML=`<button>${labels[i]} <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6 8 2l4 4M8 2v6"/><path d="M4 10l4 4 4-4M8 14V8"/></svg></button>`;
    h.firstChild.onclick=()=>{
      direction=order===columns[i]?-direction:1;
      order=columns[i];
      table();
    };
  });
  function sorted(key,dir) {
    return [...results].sort((a,b)=>{
      if(key==='city') return dir*name(a).localeCompare(name(b));
      if(a[key]===null || b[key]===null) return (a[key]===null)-(b[key]===null);
      return dir*(a[key]-b[key]);
    });
  }
  function table() {
    headers.forEach((h,i)=>{
      const active=columns[i]===order;
      const next=active && direction>0?'descending':'ascending';
      if(active) h.setAttribute('aria-sort',direction>0?'ascending':'descending');
      else h.removeAttribute('aria-sort');
      h.firstChild.setAttribute('aria-label',labels[i]+', sort '+next);
    });
    const sortText='Sorted by '+labels[columns.indexOf(order)]+' · '+(direction>0?'Ascending':'Descending');
    if ($('sort-state').textContent!==sortText) $('sort-state').textContent=sortText;
    const ordered=sorted(order,direction);
    $('city-table').innerHTML=ordered.map(c=>
      `<tr class="${c.active?'selected':''}"><td><button>${name(c)}</button></td>`+
      [num(c.sales),num(c.count),money(c.median),num(c.dom)].map((v,i)=>
        `<td data-label="${labels[i+1]}">${v}</td>`).join('')+'</tr>').join('');
    $('city-table').querySelectorAll('button').forEach((el,i)=>{
      el.setAttribute('aria-pressed',String(ordered[i].active));
      annotate(el,ordered[i]);
    });
  }
  function annotate(el,c) {
    const detail=c.sales?num(c.sales)+' sales · Median '+money(c.median):'No matching sales';
    el.dataset.tip=name(c)+'\n'+detail+(c.dom==null?'':'\n'+num(c.dom)+' median days to contract');
    if(el.matches('button')) el.setAttribute('aria-description',detail);
  }
  // City selection rebuilds the rows. Restore the triggering control by city name.
  function selectCity(e) {
    const el=e.target.closest('button');
    if (!el) return;
    const scope=e.currentTarget;
    const city=el.querySelector('.bar-label')?.textContent || el.textContent;
    choose(city);
    const replacement=Array.from(scope.querySelectorAll('button')).find(b=>b.getAttribute('aria-pressed')==='true');
    replacement.focus({preventScroll:true});
  }
  $('city-table').onclick=selectCity;
  function chart() {
    const sort=$('sort').value;
    const rows=sorted(sort==='name'?'city':'median',sort==='price-desc'?-1:1);
    const max=Math.max(1,...rows.map(c=>c.median));
    $('chart').innerHTML=rows.map(c=>`<button class="bar-row" aria-pressed="${c.active}">
      <span class="bar-label">${name(c)}</span><span class="track"><span class="bar" style="display:block;width:${100*c.median/max}%"></span></span>
      <span class="bar-value">${money(c.median)}</span></button>`).join('');
    $('chart').querySelectorAll('button').forEach((el,i)=>annotate(el,rows[i]));
  }
  $('chart').onclick=selectCity;
  function compare() {
    for(const [id,target] of [['first','left'],['second','right']]) {
      const c=results.find(c=>name(c)===$(id).value);
      $(target).innerHTML=`<h3>${name(c)}</h3><small>Median price</small><strong>${money(c.median)}</strong>
        <small>Matching sales</small><strong>${num(c.sales)}</strong>${c.sales?'':'No matching sales'}`;
    }
  }
  $('first').onchange=$('second').onchange=compare;
  $('sort').onchange=()=>{
    order=$('sort').value==='name'?'city':'median';
    direction=$('sort').value==='price-desc'?-1:1;
    chart();table();
  };
  $('download').onclick=()=>{
    const rows=[['City','State','Matching sales','Timing count','Median price USD','Median days on market'],
      ...sorted(order,direction).map(c=>[c.city,c.state,c.sales,c.count,c.median,c.dom])];
    const csv=rows.map(row=>row.join(',')).join('\r\n');
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));
    a.download='college-town-city-summary.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
  };

  function render() {
    MarketUI.hide();
    const [city,year,beds,basement,low,high,near,far]=ids.map(id=>$(id).value);
    $('from').value=near;
    $('from').setAttribute('aria-valuetext',near+' miles');
    $('to').setAttribute('aria-valuetext',far+' miles');
    $('to').value=far;
    $('slider').style.setProperty('--start',100*near/15.1+'%');
    $('slider').style.setProperty('--end',100*far/15.1+'%');
    $('from').style.zIndex=+near===15.1?2:1;
    const invalid=!$('filters').matches(':valid') || +low>+high || +near>+far;
    for(const id of ['low','high','near','far']) {
      const field=$(id);
      const reversed=['low','high'].includes(id)? +low>+high : +near>+far;
      field.setAttribute('aria-invalid',String(!field.validity.valid || reversed));
      if(invalid) field.setAttribute('aria-describedby','notice');
      else field.removeAttribute('aria-describedby');
    }
    $('share').disabled=invalid;
    $('shared').textContent='';
    if(!invalid) save();
    const filtered=invalid?[]:sales.filter(r=>
      (year==='all'||r.year===year) && (beds==='all'||r.beds===+beds) &&
      (basement==='Any'||r.basement===basement) && r.price>=+low && r.price<=+high &&
      r.miles!=null && r.miles>=+near && r.miles<=+far);
    const groups=cities.map(()=>[]);
    filtered.forEach(r=>groups[r.city].push(r));
    const rows=city==='all'?filtered:groups[cities.findIndex(c=>name(c)===city)];
    const s=summary(rows);
    results=cities.map((c,i)=>{
      const active=name(c)===city, stats=summary(groups[i]);
      const {pin,key,g}=pins[i];
      for(const b of [pin,key]) {
        b.setAttribute('aria-pressed',String(active));
        annotate(b,{...c,...stats});
      }
      g.dataset.tip=pin.dataset.tip;
      g.classList.toggle('active',active);
      if(active) svg.append(g);
      return {...c,...stats,active};
    });
    const problems=[];
    if (!$('low').validity.valid || !$('high').validity.valid) problems.push('Enter both prices as nonnegative amounts.');
    else if (+low>+high) problems.push('Minimum price must not exceed maximum price.');
    if (!$('near').validity.valid || !$('far').validity.valid) problems.push('Enter both distances from 0 to 15.1 miles in tenths.');
    else if (+near>+far) problems.push('Minimum distance must not exceed maximum distance.');
    $('notice').textContent=invalid?'Check the filters. '+problems.join(' '):
      rows.length?'':filtered.length?'No matching sales in this city. Choose another city or widen your filters.':
      'No matching sales. Try a wider price or distance range, or select any bedroom count.';
    $('recover').hidden=!!rows.length;
    $('download').disabled=invalid;
    $('scope').textContent=city==='all'?'All college towns':city;
    $('matches').textContent=num(s.sales);
    $('sales').textContent=num(overall.sales);
    $('median').textContent=money(s.median);
    $('price-note').textContent='Within $10,000–$5,000,000';
    $('dom').textContent=s.dom===null?'—':num(s.dom)+' days';
    $('dom-note').textContent=num(s.count)+' complete histories';
    $('campuses').textContent=new Set(rows.map(r=>r.campus)).size;
    const cityCount=new Set(rows.map(r=>r.city)).size;
    $('coverage').textContent=cityCount+(cityCount===1?' city':' cities')+' represented';
    $('quality').textContent=num(overall.excluded)+' records outside the valid price range are excluded from this dashboard.';
    const dates=rows.map(r=>r.date).filter(Boolean).sort();
    $('date-range').textContent=dates.length?`Matching closings span ${dates[0]} to ${dates.at(-1)}. ${num(rows.length-dates.length)} sales have no closing date.`:'No dated sales in this view.';
    const ranked=sorted('median',-1).filter(c=>c.sales);
    const leaders=v=>ranked.filter(c=>c.median===v).map(name).join(', ')+' · '+money(v);
    $('findings').textContent=city!=='all'&&s.sales?`${city} has ${num(s.sales)} matching sales with a median of ${money(s.median)}. The median across all matching cities is ${money(summary(filtered).median)}.`:
      ranked.length?'Highest median across cities — '+leaders(ranked[0].median)+'. Lowest — '+leaders(ranked.at(-1).median)+'. The gap is '+money(ranked[0].median-ranked.at(-1).median)+'.':'No matching cities.';
    $('status').textContent=$('scope').textContent+', '+num(s.sales)+' matching sales, median '+money(s.median);
    chart();table();compare();
  }
  $('filters').onsubmit=e=>e.preventDefault();
  $('filters').oninput=({target})=>{
    if(target.id==='from') $('near').value=Math.min(+target.value,+$('far').value);
    if(target.id==='to') $('far').value=Math.max(+target.value,+$('near').value);
    render();
  };
  $('reset').onclick=()=>{
    $('filters').reset();$('sort').value='price-desc';order='median';direction=-1;render();
  };
  $('recover').onclick=()=>{
    $('reset').click();
    $('city').focus();
  };
  window.addEventListener('popstate',restore);
  restore();
})();

'use strict';
// Presentation only. All source values and winner sets come from the report.
const MarketUI = (() => {
  const titles = {
    q1:'Median sale price · USD', q2:'Mean above median · %', q3:'Change in rank · positions',
    q4:'Median price change · %', q5:'Median time to contract · days',
    q6:'Annual tax burden · %', q7:'Median sale price · USD', q8:'Median time to contract · days',
    q9:'Monthly sales · count', q10:'Sales by distance · count per mile'
  };
  const highlights = {q1:'Highest',q2:'Largest gap',q4:'Largest rise',q7:'Lowest',
    q8:'Shortest',q9:'Peak',q10:'Median interval'};

  function scale(id,values) {
    const split = id==='q3'||id==='q4';
    const count = split?2:4;
    const raw = Math.max(0,...values.map(Math.abs))/count;
    const power = 10**Math.floor(Math.log10(raw||1));
    let step = [1,1.25,1.5,2,2.5,3,4,5,6,8,10].find(k=>k*power>=raw)*power;
    if (['q3','q9','q10'].includes(id)) step=Math.ceil(step);
    const max = step*count;
    const tick = n => {
      const value = Math.abs(n).toLocaleString('en-US',{maximumFractionDigits:5});
      const sign = n<0?'−':split && n>0?'+':'';
      if (['q1','q7'].includes(id)) return '$'+value;
      return sign+value+(['q2','q4','q6'].includes(id)?'%':'');
    };
    const ticks=Array.from({length:5},(_,i)=>tick((i-(split?2:0))*step));
    return {max,ticks};
  }

  function badge(id,row,selected) {
    if (id==='q3') return row.v>0?'↑ Up':row.v<0?'↓ Down':'';
    if (!selected.includes(row)) return id==='q4' && row.v<0?'↓ Decline':'';
    const tied=selected.filter(other=>other.v===row.v).length>1;
    const low=row.v===Math.min(...selected.map(r=>r.v));
    const label=id==='q5'?(low?'Fastest':'Slowest'):id==='q6'?(low?'Lowest':'Highest'):highlights[id];
    return (tied?'Tied · ':'')+label;
  }

  function describe(id,r,format,context) {
    if (r.v===null) return 'No eligible sales';
    const value=format(r.v);
    switch(id) {
      case 'q2': return `Gap ${value}\nMean ${r.detail.replace(' / ',' · Median ')}`;
      case 'q3': return `Rank ${r.before} → ${r.after} (${value})\nMean price ${r.detail}`;
      case 'q4': return `Change ${value}\n2024 ${r.detail.replace(' → ',' · 2025 ')}`;
      case 'q7': return `${context[0]} bedrooms · ${r.detail}\nMedian ${value}`;
      case 'q8': return `Median ${value} · ${r.detail}\nRequested range ${context.map(n=>'$'+Number(n).toLocaleString('en-US')).join(' – ')}`;
      case 'q9': return `${context.join(' · ')}\n${value} sales`;
      case 'q10': return `${value} sales · lower bound included\n${context[0]}`;
      default: return `${titles[id].split(' · ')[0]} ${value}${r.detail?' · '+r.detail:''}`;
    }
  }

  function chart(panel,rows,selected,format) {
    const {id}=panel;
    const plot=panel.querySelector('.plot');
    if (active && !active.isConnected) hide();
    delete plot.dataset.limit;
    const values=rows.map(r=>r.v).filter(Number.isFinite);
    const context=Array.from(panel.querySelectorAll('.fields select,.fields input'),el=>el.value);
    const title=titles[id];
    plot.setAttribute('role','group');
    plot.setAttribute('aria-label', title);
    plot.setAttribute('aria-describedby','chart-help');
    if (!rows.length) return;
    const {max,ticks}=scale(id,values);
    plot.dataset.limit=max;
    const hint=id==='q3'?'Down ← 0 → Up':id==='q4'?'Decline ← 0 → Rise':
      id==='q9'?'Closing month':id==='q10'?'Miles to campus':'';
    plot.insertAdjacentHTML('afterbegin',`<div class="plot-head"><strong>${title}</strong><span>${hint}</span></div>`);
    if(values.length) {
      plot.querySelector('.plot-head').insertAdjacentHTML('afterend',
        `<div class="axis" aria-hidden="true"><div>${ticks.map(v=>`<span>${v}</span>`).join('')}</div></div>`);
    }
    plot.querySelectorAll('.mark').forEach((mark,i)=>{
      const row=rows[i], status=badge(id,row,selected);
      const name=row.name+(id==='q10'?' miles':'');
      const details=describe(id,row,format,context);
      const text=[name,status,details].filter(Boolean).join('\n');
      mark.dataset.tip=text;
      mark.tabIndex=i===0?0:-1;
      mark.setAttribute('role','button');
      mark.setAttribute('aria-description',text.replaceAll('\n',', '));
      if (status) mark.firstElementChild.dataset.badge=status;
      mark.style.setProperty('--size',100*Math.abs(row.v)/max+'%');
    });
  }

  const tip=document.createElement('div');
  tip.id='market-tip';
  tip.hidden=true;
  tip.setAttribute('role','tooltip');
  document.body.append(tip);
  let active=null, timer;
  function hide() {
    clearTimeout(timer);
    active?.removeAttribute('data-open');
    active=null;
    tip.hidden=true;
  }
  function show(el) {
    clearTimeout(timer);
    if (active!==el) hide();
    active=el;
    el.dataset.open='';
    tip.textContent=el.dataset.tip;
    tip.hidden=false;
    const rect=el.getBoundingClientRect();
    if (rect.bottom<=0 || rect.top>=innerHeight) return hide();
    const area=el.closest('.columns') && getComputedStyle(el).display==='flex'
      ?el.querySelector('.rail').getBoundingClientRect():rect;
    const left=Math.min(innerWidth-tip.offsetWidth-10,area.left+(area.width-tip.offsetWidth)/2);
    const above=area.top-tip.offsetHeight-8;
    const top=above>=8?above:area.bottom+8;
    tip.style.left=Math.max(10,left)+'px';
    tip.style.top=Math.max(8,Math.min(innerHeight-tip.offsetHeight-8,top))+'px';
  }
  function leave(){timer=setTimeout(hide,160);}
  tip.onpointerenter=()=>clearTimeout(timer);
  tip.onpointerleave=leave;
  const target=e=>e.target.closest('[data-tip]');
  // Scrolling can send pointerover from a stationary mouse after Escape.
  // Only deliberate pointer motion should reopen a dismissed tooltip.
  let dismissed=null;
  document.addEventListener('pointermove',e=>{
    if(e.pointerType==='touch') return;
    const el=target(e);
    if(el!==dismissed) dismissed=null;
    if(el && !dismissed) {
      clearTimeout(timer);
      if(active!==el) show(el);
    }
  });
  document.addEventListener('pointerout',e=>{
    const el=target(e);
    if(el && el===active && !el.contains(e.relatedTarget)) leave();
  });
  document.addEventListener('pointerdown',e=>{
    if(!tip.contains(e.target) && !target(e)) hide();
  });
  document.addEventListener('focusin',e=>{
    if (target(e)) show(target(e)); else hide();
  });
  document.addEventListener('focusout',e=>{if(target(e)===active) hide();});
  document.addEventListener('click',e=>{
    const el=target(e);
    if(el?.isConnected) show(el);
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape') { dismissed=active; hide(); }
    const mark=e.target.closest('.mark');
    if(!mark) return;
    const marks=Array.from(mark.parentElement.querySelectorAll('.mark'));
    const i=marks.indexOf(mark);
    const moves={ArrowUp:i-1,ArrowLeft:i-1,ArrowDown:i+1,ArrowRight:i+1,Home:0,End:marks.length-1};
    if(e.key===' ' || e.key==='Enter') {
      e.preventDefault();
      show(mark);
    } else if(Object.hasOwn(moves,e.key)) {
      e.preventDefault();
      const next=marks[Math.max(0,Math.min(marks.length-1,moves[e.key]))];
      next.focus({preventScroll:true});
      next.scrollIntoView({block:'nearest',behavior:'instant'});
      show(next);
    }
  });
  document.addEventListener('focusin',e=>{
    if(!e.target.matches('.mark')) return;
    e.target.parentElement.querySelectorAll('.mark').forEach(m=>m.tabIndex=m===e.target?0:-1);
  });
  window.addEventListener('resize',hide);
  window.addEventListener('scroll',()=>{
    if(active && active===document.activeElement && active.isConnected) show(active);
    else hide();
  },{passive:true});
  return {chart,hide};
})();

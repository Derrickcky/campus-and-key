'use strict';
(() => {
  if (!document.getElementById('availability').hidden) {
    document.querySelector('#p1 .story').innerHTML='<a href="#availability">Reload sales data to see the Athens analysis.</a>';
    return;
  }
  // Use every listing, independent of the explorer and question controls.
  const prices = HOME_DATA.cities.map(() => []);
  for (const [city, , price] of SALES.rows) prices[city].push(price);
  const index = HOME_DATA.cities.findIndex(c => c.city === 'Athens' && c.state === 'GA');
  const athens = prices[index].sort((a,b) => a-b);
  const min = 10000, max = 5000000;
  const mean = group => group.reduce((total,p) => total+p,0)/group.length;
  const money = value => value.toLocaleString('en-US', {
    style:'currency', currency:'USD', minimumFractionDigits:Number.isInteger(value)?0:2
  });
  function summarize(label, groups) {
    const sample = groups[index]; // Filtering retains the price order in Athens.
    const n = sample.length;
    const avg = mean(sample);
    const rank = 1 + groups.filter(g => g.length && mean(g)>avg).length;
    const median = (sample[Math.floor((n-1)/2)] + sample[Math.floor(n/2)])/2;
    return {label, n, avg, median, rank};
  }
  const samples = [
    summarize('All sales',prices),
    summarize('Largest Athens sale removed',prices.map((g,i) => i===index ? g.slice(0,-1) : g)),
    summarize('Valid prices',prices.map(g => g.filter(p => p>=min && p<=max)))
  ];
  const [all,without,valid] = samples;
  const values = {
    peak:money(athens.at(-1)), cities:prices.length, effect:money(all.avg-without.avg),
    before:all.rank+'th', after:valid.rank+'th', median:money(valid.median),
    low:athens.filter(p=>p<min).length, high:athens.filter(p=>p>max).length
  };
  document.querySelectorAll('#p1 [data-value]').forEach(el => {
    el.textContent = values[el.dataset.value];
  });
  const ceiling = Math.max(...samples.map(s=>s.avg));
  for (const {label,n,avg,median,rank} of samples) {
    const cells = [n.toLocaleString('en-US'),money(avg),money(median),rank];
    const headers = ['Sales','Mean','Median','Rank'];
    document.querySelector('#athens-rows').insertAdjacentHTML('beforeend',
      `<tr><th scope="row">${label}</th>${cells.map((v,i)=>`<td data-label="${headers[i]}">${v}</td>`).join('')}</tr>`);
    document.querySelector('#athens-bars').insertAdjacentHTML('beforeend',
      `<div><span>${label}</span><b>${money(avg)}</b></div>
       <div class="measure" style="--average:${100*avg/ceiling}%;--median:${100*median/ceiling}%"></div>`);
  }
})();

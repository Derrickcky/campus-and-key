'use strict';
// Both generated files describe one release. Never rank a truncated sample.
function releaseAvailable(summary, sales, offsets) {
  const {cities,overall}=summary || {};
  const {rows,campuses}=sales || {};
  const label=s=>typeof s==='string' && s.trim() && !/[<>&"]/.test(s);
  if (!Array.isArray(cities) || cities.length!==Object.keys(offsets).length ||
      !Array.isArray(campuses) || !campuses.length || campuses.length!==overall?.campuses ||
      !campuses.every(label) || new Set(campuses).size!==campuses.length ||
      !Array.isArray(rows) || !rows.length || rows.length!==overall.sales) return false;
  const names=new Set();
  for (const c of cities) {
    if (!c || !label(c.city) || !Object.hasOwn(offsets,c.city) || typeof c.state!=='string' || !/^[A-Z]{2}$/.test(c.state) ||
        !Number.isFinite(c.latitude) || !Number.isFinite(c.longitude)) return false;
    names.add(c.city+', '+c.state);
  }
  if (names.size!==cities.length ||
      !['Athens, GA','Champaign, IL','Madison, WI'].every(n=>names.has(n))) return false;

  const zeros=cities.map(()=>0), counts=cities.map(()=>0), eligible=cities.map(()=>0);
  const coverage=campuses.map(()=>new Set());
  const amount=n=>Number.isFinite(n) && n>=0 && n<=Number.MAX_SAFE_INTEGER;
  let excluded=0;
  for (const row of rows) {
    if (!Array.isArray(row) || row.length!==9) return false;
    const [city,campus,price,beds,days,date,tax,miles,flag]=row;
    if (!Number.isInteger(city) || !cities[city] || !Number.isInteger(campus) || !coverage[campus] ||
        !amount(price) || !Number.isSafeInteger(beds) || beds<0 ||
        (days!==null && !amount(days)) || (tax!==null && !amount(tax)) ||
        (miles!==null && (!amount(miles) || miles>15.1)) || ![0,1,null].includes(flag) ||
        typeof date!=='string' || (date!=='' && !/^\d{4}-(0[1-9]|1[012])$/.test(date))) return false;
    counts[city]++;
    if (price===0) zeros[city]++;
    if (price<10000 || price>5000000) { excluded++; continue; }
    eligible[city]++;
    const group=coverage[campus];
    group.add(date.slice(0,4));
    if (days!==null) group.add('timed');
    if (tax>0 && 10*tax<price) group.add('tax');
  }
  // Fixed comparisons require both years and nonempty denominators.
  return excluded===overall.excluded &&
    cities.every((c,i)=>counts[i]===c.sales && eligible[i]===c.priceCount && eligible[i]>0 && zeros[i]<=counts[i]/2 && counts[i]>1) &&
    coverage.every(group=>['2024','2025','timed','tax'].every(k=>group.has(k)));
}

export function streaks(days) {
  let run = [], best = [];
  for (const day of days) {
    if (!day.count) { run = []; continue; }
    if (run.length && Date.parse(day.date) - Date.parse(run.at(-1)) !== 86400000) run = [];
    run.push(day.date);
    if (run.length > best.length) best = run.slice();
  }
  // Today can still receive contributions, so an active run may end yesterday.
  if (!days.at(-1)?.count) {
    for (let i = days.length-2; i>=0 && days[i].count; i--) run.unshift(days[i].date);
  }
  return {best,current:run};
}

export function percentages(bytes) {
  const list = Object.entries(bytes).filter(([,v]) => v>0).sort((a,b)=>b[1]-a[1]);
  const total = list.reduce((a,[,v])=>a+v,0);
  if (!total) return [];
  if (list.length > 6) list.push(['Other',list.splice(5).reduce((a,[,v])=>a+v,0)]);
  const items = list.map(([name,size])=>{
    const share = 100*size/total;
    return {name, pct:Math.floor(share), rem:share%1};
  });
  const left = 100-items.reduce((a,b)=>a+b.pct,0);
  [...items].sort((a,b)=>b.rem-a.rem).slice(0,left).forEach(i=>i.pct++);
  return items.filter(i=>i.pct);
}

export function sample() {
  const days = Array.from({length:365},(_,i)=>{
    const level = (17*i + Math.floor(i/5))%7%5;
    return {date:new Date(Date.UTC(2025,0,1+i)).toISOString().slice(0,10),level,count:level};
  });
  return {sample:true,days,total:days.reduce((a,d)=>a+d.count,0),commits:362,prs:14,issues:8,stars:25,repos:18,followers:10,
    languages:{TypeScript:39,Python:24,JavaScript:19,HTML:11,'C++':4,CSS:2,Shell:1}};
}

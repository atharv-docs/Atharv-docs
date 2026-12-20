import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import subsetFont from 'subset-font';
import * as icons from 'simple-icons';
import config from './config.json' with {type:'json'};
import portrait from './portrait.json' with {type:'json'};
import {percentages,streaks,sample} from './metrics.mjs';

const root = 'profile/cards/';
await fs.mkdir(root,{recursive:true});
await fs.copyFile("node_modules/@fontsource/jetbrains-mono/LICENSE",root+"FONT-LICENSE.txt");
const data = await fs.readFile('profile/data/github.json','utf8').then(JSON.parse).catch(e=>{
  if (e.code !== 'ENOENT') throw e;
  return sample();
});
if (!data.sample && data.username!==config.username) throw Error('Fetch activity for the configured username');
const font = await fs.readFile('node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-600-normal.woff2');
const themes = {
  light:['#FBF3EC','#EAD3CC','#1E0B0C','#7A5E5A','#F1E2DD','#F7C6BF','#F08A80','#E1141A','#9A0B10'],
  dark:['#140A0B','#2E1A1C','#FBF3EC','#A98F8B','#24100F','#5A0D12','#9A1218','#E1141A','#FF5A5E']
};
let bg,line,ink,muted,empty,low,mid,red,hot,theme;
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const number=n=>n.toLocaleString('en-US');
const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
const rect=(x,y,w,h,c,r=3,stroke='none')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}" stroke="${stroke}" stroke-width="2"/>`;
const text=(x,y,str,size=24,c=ink,anchor='start',max=Infinity)=>`<text x="${x}" y="${y}" text-anchor="${anchor}" font-size="${Math.min(size,Math.floor(max/(String(str).length*.61)))}" fill="${c}">${esc(str)}</text>`;
const animate=(body,delay=0,kind='pop')=>`<g class="${kind}" style="animation-delay:${Math.round(delay)}ms">${body}</g>`;
const pixels=(x,y,s,c)=>`<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${Math.min(3,s/5)}" fill="${c}"/>`;
const logo=(slug,x,y,size,color)=>{
  const icon = icons['si'+slug];
  const fallback = {
    Email:'M2 5h20v14H2zM2 6l10 8 10-8',
    Linkedin:'M4 9v11M4 4v.5M10 20V9m0 5c0-7 10-7 10 0v6',
    Instagram:'M8 2h8q6 0 6 6v8q0 6-6 6H8q-6 0-6-6V8q0-6 6-6M17 7h.5M12 7a5 5 0 1 0 .01 10A5 5 0 0 0 12 7'
  };
  const path=icon ? `<path fill="${color}" d="${icon.path}"/>` : `<path d="${fallback[slug]||'M8 5L1 12l7 7m8-14 7 7-7 7'}" fill="none" stroke="${color}" stroke-linecap="round" stroke-linejoin="round" stroke-width="2.4"/>`;
  return `<g transform="translate(${x} ${y}) scale(${size/24})">${path}</g>`;
};
const css=`text{font-family:JB,monospace}
@keyframes pop{0%,2%,100%{opacity:0;transform:scale(.15)}5%,81%{opacity:1;transform:scale(1)}87%{opacity:0;transform:scale(.15)}}
@keyframes flip{0%,2%,100%{opacity:0;transform:scaleX(0)}6%,81%{opacity:1;transform:scaleX(1)}87%{opacity:0;transform:scaleX(0)}}
@keyframes drop{0%,2%,100%{opacity:0;transform:translateY(-36px)}5%,81%{opacity:1;transform:translateY(0)}87%{opacity:0;transform:translateY(8px)}}
@keyframes draw{0%,100%{transform:scaleY(0)}13%,82%{transform:scaleY(1)}88%{transform:scaleY(0)}}
@keyframes noise{0%,4%,100%{opacity:.75}12%,90%{opacity:0}}
@keyframes glow{0%,15%,23%,100%{opacity:0}19%{opacity:.85}}
@keyframes streak{0%,11%,99%,100%{opacity:0}14%,83%{opacity:1}88%{opacity:0}}
@media(prefers-reduced-motion:no-preference){
.pop,.flip,.drop,.draw,.noise,.glow,.streak{transform-box:fill-box;transform-origin:center;animation:pop 12s ease-in-out infinite both}
.flip{animation-name:flip}.drop{animation-name:drop}.draw{animation-name:draw;transform-origin:top}.noise{animation-name:noise}.glow{animation-name:glow}.streak{animation-name:streak}}
.noise,.glow{opacity:0}`;
const cards=[];
async function card(id,w,h,alt,body,url='') {
  const letters = [...new Set([...body.matchAll(/<text [^>]*>(.*?)<\/text>/g)].map(m=>m[1]).join('').replaceAll('&amp;','&').replaceAll('&gt;','>').replaceAll('&lt;','<'))].sort().join('');
  const bytes=await subsetFont(font,letters,{targetFormat:'woff2'});
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img">
<title>${esc(alt)}</title>
<style>@font-face{font-family:JB;src:url(data:font/woff2;base64,${bytes.toString('base64')}) format('woff2')}${css}</style>
${rect(1,1,w-2,h-2,bg,22,line)}
${body}
</svg>`;
  await fs.writeFile(root+id+'-'+theme+'.svg',svg);
  if(theme==='dark') cards.push({id,alt,url,width:w===1280?100:w===630?49:23});
}
const heading=(title,side='',w=1280)=>repeat(4,i=>pixels(38+i%2*14,36+Math.floor(i/2)*14,11,[red,hot,mid,red][i]))+
  text(82,60,title,32)+text(w-38,58,side,20,muted,'end',w-title.length*20-160);
const label=title=>data.sample?'Sample data':title;
const alphabet={
 A:'0e11111f111111',B:'1e11111e11111e',C:'0f10101010100f',D:'1e11111111111e',E:'1f10101e10101f',F:'1f10101e101010',
 G:'0f10101711110f',H:'1111111f111111',I:'1f04040404041f',J:'0702020212120c',K:'11121418141211',L:'1010101010101f',
 M:'111b1515111111',N:'11191513111111',O:'0e11111111110e',P:'1e11111e101010',Q:'0e11111115120d',R:'1e11111e141211',
 S:'0f10100e01011e',T:'1f040404040404',U:'1111111111110e',V:'11111111110a04',W:'11111115151b11',X:'11110a040a1111',
 Y:'11110a04040404',Z:'1f01020408101f'
};
async function header(){
  if(!/^[a-z]{1,8}$/i.test(config.name)) throw Error('Use 1 to 8 letters in name');
  const shades=theme==='dark' ? [empty,'#520d13','#820f17','#b71219','#e72128','#ff6263','#ff9d93','#ffdbca'] :
    [empty,'#43090c','#74070e','#9a0b10','#cd1519','#ed4e47','#f78b7d','#fac3b3'];
  let body=repeat(40,x=>repeat(40,y=>{
    const i=+portrait[y][x], px=34+x*9, py=31+y*9;
    return pixels(px,py,7.7,empty)+(i?animate(pixels(px,py,7.7,shades[i]),(x+y)*14):'');
  }));
  const name=config.name.toUpperCase(), cols=name.length*6-1;
  const step=Math.min(23,Math.floor(798/cols)), x0=443, y0=176-3.5*step;
  body+=text(x0,66,'@'+config.username,23,hot)+text(1234,66,config.fullName,23,muted,'end');
  body+=repeat(cols,x=>repeat(7,y=>{
    const col=x%6, glyph=alphabet[name[Math.floor(x/6)]];
    const lit=col<5 && (parseInt(glyph.slice(y*2,y*2+2),16)&(16>>col));
    const sq=c=>pixels(x0+x*step,Math.round(y0+y*step),step-3,c);
    const delay=x*1300/cols;
    return sq(empty)+animate(sq([empty,low,mid,empty,red,low,empty][(x*17+y*11+x*y*3+x*x)%7]),delay*.4,'noise')+
      (lit?animate(sq(theme==='dark'?hot:red),delay+200+y*18)+animate(sq(theme==='dark'?'#fff2da':'#ff8578'),delay,'glow'):'');
  }));
  body+=animate(text(x0,316,config.role,31,ink,'start',790)+text(x0,365,config.location+'  /  '+config.focus,22,muted,'start',790),980,'drop');
  await card('header',1280,420,[config.fullName,config.role,config.location,config.focus].join(' · '),body);
}

async function about(){
  const rows=config.about, h=110+rows.length*61;
  let body=heading('About me','git log --graph');
  body+=animate(rect(49,114,4,(rows.length-1)*61,red,1),0,'draw');
  rows.forEach(([msg,date],i)=>{
    const y=122+i*61;
    const hash=createHash('sha1').update(msg).digest('hex').slice(0,7);
    body+=animate(rect(38,y-21,26,26,bg,6,red)+pixels(45,y-14,12,hot)+text(85,y,hash,23,hot)+
      (i?'':text(218,y,'(HEAD -> main)',22,hot))+text(i?218:427,y,msg,24,ink,'start',i?840:650)+text(1240,y,date,22,muted,'end'),i*420,'drop');
  });
  await card('about',1280,h,rows.map(r=>r.join(' · ')).join('. '),body);
}
async function stack(){
  let body=heading('Tech stack','languages / tools');
  config.stack.forEach(([name,slug],i)=>{
    const x=38+(i%8)*152,y=92+Math.floor(i/8)*150;
    body+=animate(rect(x,y,140,138,empty,14,line)+logo(slug,x+44,y+23,52,hot)+text(x+70,y+113,name,20,ink,'middle',130),i*82,'flip');
  });
  await card('stack',1280,114+Math.ceil(config.stack.length/8)*150,config.stack.map(s=>s[0]).join(', '),body);
}
async function stats(){
  const values=[data.commits,data.prs,data.issues,data.stars,data.repos];
  const names=['Commits','PRs','Issues','Stars','Repos'];
  const top=Math.max(1,...values);
  let body=heading('GitHub stats',label(number(data.followers)+' followers'),630);
  values.forEach((v,i)=>{
    const count=Math.ceil(9*Math.log1p(v)/Math.log1p(top)), x=87+114*i;
    body+=repeat(9,j=>repeat(4,k=>{
      const tile=c=>pixels(x-40+k*21,309-j*21,18,c);
      return tile(empty)+(j<count?animate(tile([low,mid,red,hot][Math.floor(3*j/Math.max(1,count-1))]),i*125+j*94+k*21,'drop'):'');
    }));
    body+=animate(text(x,310-count*21,number(v),27,ink,'middle',104),i*125+count*94,'drop')+text(x,360,names[i],21,ink,'middle');
  });
  body+=text(315,407,'Activity (1 yr)  |  Stars & repos (total)',19,muted,'middle',560);
  await card('stats',630,442,label(names.map((n,i)=>n+' '+values[i]).join(', ')+', followers '+data.followers),body);
}
async function languages(){
  const list=percentages(data.languages);
  const colors=theme==='dark'?[hot,'#fbad94','#cb1b27','#ffdfc7','#8e1621','#b5786d']:['#a40c1b','#ef7668','#e1141a','#773c36','#f8b292','#af7166'];
  let body=heading('Languages',label('by source bytes'),630);
  let index=0;
  list.forEach(({name,pct},i)=>{
    const y=118+i*49+(6-list.length)*22;
    body+=animate(pixels(368,y-17,18,colors[i])+text(399,y,name,21,ink,'start',135)+text(595,y,pct+'%',21,muted,'end'),index*13,'flip');
    for(let j=0;j<pct;j++,index++){
      const tile=c=>pixels(38+index%10*30,91+Math.floor(index/10)*30,26,c);
      body+=tile(empty)+animate(tile(colors[i]),index*14);
    }
  });
  if(!list.length) body+=text(315,230,'No language data yet',25,muted,'middle');
  body+=text(315,417,'Public repositories · forks excluded',19,muted,'middle');
  await card('languages',630,442,label('Languages · '+list.map(v=>v.name+' '+v.pct+'%').join(', ')),body);
}
const dateLabel=d=>new Date(d+'T00:00:00Z').toLocaleDateString('en-US',{timeZone:'UTC',month:'short',day:'numeric'});
function range(dates){
  if(!dates.length) return 'No active days';
  return dateLabel(dates[0])+(dates.length>1?' – '+dateLabel(dates.at(-1)):'');
}
async function activity(){
  const {days,total}=data, {best,current}=streaks(days);
  const offset=new Date(days[0].date).getUTCDay(), weeks=Math.ceil((offset+days.length)/7);
  const step=828/weeks, shades=[empty,low,mid,red,hot];
  let body=heading('Contributions',label(days[0].date+'  /  '+days.at(-1).date));
  let previous=-5;
  days.forEach(({date,level},i)=>{
    const week=Math.floor((i+offset)/7), x=Math.round(39+week*step), y=135+((offset+i)%7)*16;
    if((i===0||date.endsWith('-01')) && week-previous>3 && week<weeks-2){
      body+=text(x,114,dateLabel(date).slice(0,3),17,muted);
      previous=week;
    }
    const tile=c=>pixels(x,y,13,c);
    body+=tile(empty)+(level?animate(tile(shades[level]),week*16+i%7*27):'');
    const j=best.indexOf(date);
    if(j>=0) body+=animate(tile(theme==='dark'?'#ffe0ca':'#41080e'),j*1180/best.length,'streak');
  });
  body+=text(39,296,'Less',18,muted)+shades.map((c,i)=>pixels(96+22*i,281,16,c)).join('')+text(215,296,'More',18,muted)+
    pixels(664,281,16,theme==='dark'?'#ffe0ca':'#41080e')+text(692,296,'Longest streak',18,muted)+rect(894,91,2,212,line);
  [['Past year',number(total), ''],['Current',current.length+'d',range(current)],['Longest',best.length+'d',range(best)]].forEach(([name,n,dates],i)=>{
    body+=animate(text(932,122+i*76,name,23)+text(1238,122+i*76,n,31,hot,'end')+(dates?text(932,150+i*76,dates,18,muted):''),i*330,'drop');
  });
  await card('streak',1280,340,label(`${total} contributions. Current streak ${current.length} days (${range(current)}). Longest ${best.length} days (${range(best)}).`),body);
}
async function projects(){
  await card('projects',1280,96,'Selected projects',heading('Selected projects','github.com/'+config.username));
  for (const [i,p] of config.projects.entries()){
    let lines=[''];
    for(const word of p.description.split(' ')){
      if(lines.at(-1).length+word.length>38)lines.push('');
      lines[lines.length-1]=(lines.at(-1)+' '+word).trim();
    }
    const arrow=repeat(5,j=>pixels(547+7*j,35,6,hot)+pixels(575,35+7*j,6,hot)+pixels(547+7*j,63-7*j,6,hot));
    let body=animate(text(34,63,p.repo,30,ink,'start',485)+arrow,i*105,'flip');
    body+=lines.map((s,j)=>animate(text(34,114+j*33,s,23,muted),260+j*120,'drop')).join('');
    let x=35;
    p.tags.forEach((tag,j)=>{
      const w=tag.length*12+24;
      body+=animate(rect(x,213,w,37,empty,7,line)+text(x+w/2,238,tag,19,ink,'middle'),700+j*130);
      x+=w+12;
    });
    body+=pixels(596-p.language.length*13-28,224,15,hot)+text(596,239,p.language,21,ink,'end');
    await card('project-'+(i+1),630,282,p.repo+' · '+p.description,body,`https://github.com/${config.username}/${p.repo}`);
  }
}
async function links(){
  for(const [i,[name,url]] of config.links.entries()){
    const slug=name[0]+name.slice(1).toLowerCase(),x=Math.round((296-58-name.length*15)/2);
    await card('link-'+(i+1),296,99,name,animate(logo(slug,x,31,36,hot)+text(x+56,59,name,25),i*150,'flip'),url);
  }
}
async function footer(){
  let body=text(39,72,'$',28,hot)+text(72,72,'git push origin main',25);
  body+=repeat(24,i=>pixels(417+i*20,54,16,empty)+animate(pixels(417+i*20,54,16,i<18?red:hot),i*64));
  body+=animate(text(1240,72,'Everything up-to-date',24,hot,'end'),1540,'flip');
  await card('footer',1280,126,'git push origin main · Everything up-to-date',body);
}
for(theme of Object.keys(themes)){
  [bg,line,ink,muted,empty,low,mid,red,hot]=themes[theme];
  await header(); await about(); await stack(); await stats(); await languages();
  await activity(); await projects(); await links(); await footer();
}
let readme='<!-- Generated by profile/render.mjs. Change profile/config.json to edit. -->\n\n';
let row=0;
for (const {id,alt,url,width} of cards){
  const img=`<picture><source media="(prefers-color-scheme: dark)" srcset="${root}${id}-dark.svg"><source media="(prefers-color-scheme: light)" srcset="${root}${id}-light.svg"><img width="${width}%" alt="${esc(alt)}" src="${root}${id}-light.svg"></picture>`;
  if(!row)readme+='<p align="center">';
  readme+=(url?`<a href="${esc(url)}">${img}</a>`:img);
  row+=width;
  if(row>=92){readme+='</p>\n\n';row=0;}else readme+=' ';
}
await fs.writeFile('README.md',readme.trimEnd()+'\n');
console.log('Rendered '+cards.length*2+' images.');


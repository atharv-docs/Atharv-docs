import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import sharp from 'sharp';
import {SaxesParser} from 'saxes';
import {percentages,streaks} from './metrics.mjs';
import portrait from './portrait.json' with {type:'json'};

test('largest remainder distributes exactly 100 squares',()=>{
  assert.deepEqual(percentages({a:1,b:1,c:1}).map(x=>x.pct),[34,33,33]);
  assert.equal(percentages({a:15,b:20,c:90,d:1000,e:24,f:18,g:4}).reduce((s,v)=>s+v.pct,0),100);
  assert.deepEqual(percentages({}),[]);
});
test('streak includes yesterday until today ends',()=>{
  const days=[1,1,1,0,1,0].map((count,i)=>({count,date:'2026-01-0'+(i+1)}));
  assert.equal(streaks(days).best.length,3);
  assert.equal(streaks(days).current.length,1);
  assert.equal(streaks([]).current.length,0);
});
test('portrait has 40 rows and columns of seven shades plus background',()=>{
  assert.equal(portrait.length,40);
  portrait.forEach(row=>assert.match(row,/^[0-7]{40}$/));
});
test('all 32 SVGs parse, embed fonts and have accessible README references',async()=>{
  const md=await readFile('README.md','utf8');
  const files=(await readdir('profile/cards')).filter(p=>p.endsWith('.svg'));
  assert.equal(files.length,32);
  assert.equal(md.match(/<a href=/g).length,8);
  assert.equal(md.match(/<img [^>]+alt="[^"]+"/g).length,16);
  for(const f of files){
    assert.ok(md.includes('profile/cards/'+f),f);
    const svg=await readFile('profile/cards/'+f,'utf8');
    new SaxesParser().write(svg).close();
    assert.match(svg,/data:font\/woff2;base64,/);
    assert.match(svg,/prefers-reduced-motion/);
    assert.doesNotMatch(svg.replace(/base64,[A-Za-z0-9+/=]+/g,""),/<script|<foreignObject|undefined|NaN|href=|url\(http/);
    const m=await sharp(Buffer.from(svg)).metadata();
    assert.ok(m.width && m.height);
  }
});

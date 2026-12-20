import http from 'node:http';
import fs from 'node:fs/promises';
const md=await fs.readFile('README.md','utf8');
const panels=['dark','light'].map(theme=>{
  const markup=md.replace(/<picture>.*?(<img [^>]*>)<\/picture>/g,'$1').replaceAll('-light.svg','-'+theme+'.svg');
  return '<section id="'+theme+'"><main>'+markup+'</main></section>';
});
const html='<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Profile preview</title><style>body{margin:0;background:#0d1117;font:15px monospace}nav{position:sticky;top:0;text-align:center;padding:12px;background:#24282e}nav a{color:white;margin:16px}section{padding:20px 12px;scroll-margin-top:40px}#light{background:white}main{max-width:830px;margin:auto}p{margin:0 0 12px}img{vertical-align:middle}</style><nav><a href="#dark">Dark</a><a href="#light">Light</a></nav>'+panels.join('');
if(process.argv.includes('--export')){
  let out=html;
  for(const file of await fs.readdir('profile/cards')){
    if(!file.endsWith('.svg')) continue;
    const bytes=await fs.readFile('profile/cards/'+file);
    out=out.replaceAll('src="profile/cards/'+file+'"','src="data:image/svg+xml;base64,'+bytes.toString('base64')+'"');
  }
  await fs.writeFile('preview.html',out);
  process.exit(0);
}
const server=http.createServer(async(req,res)=>{
  if(req.url==='/'){res.writeHead(200,{'Content-Type':'text/html'});return res.end(html)}
  if(/^\/profile\/cards\/[a-z0-9-]+\.svg$/.test(req.url)){
    const bytes=await fs.readFile(req.url.slice(1)).catch(()=>null);
    if(bytes){res.writeHead(200,{'Content-Type':'image/svg+xml'});return res.end(bytes)}
  }
  res.writeHead(404);res.end();
});
server.listen(4173,'127.0.0.1',()=>console.log('http://127.0.0.1:4173/'));

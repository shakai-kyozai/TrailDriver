const {chromium}=require('playwright');const fs=require('fs'),ROOT=require('path').resolve(__dirname,'..')+'/';
(async()=>{const E=process.env;const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:960,height:560}});
 p.on('pageerror',e=>console.log('ERR',e.stack.slice(0,500)));p.on('console',m=>{if(m.type()==='error')console.log('CONERR',m.text().slice(0,200));else if(m.text().startsWith('LOG'))console.log(m.text())});
 await p.route('https://cdn.jsdelivr.net/**',r=>r.fulfill({path:ROOT+'lib/simplex-noise.js',contentType:'application/javascript'}));
 await p.route('https://cdnjs.cloudflare.com/**',r=>r.fulfill({path:ROOT+'lib/matter.min.js',contentType:'application/javascript'}));
 await p.route('https://fonts.googleapis.com/**',r=>r.fulfill({body:'',contentType:'text/css'}));
 await p.route('http://drv.local/**',r=>{const f=ROOT+decodeURIComponent(new URL(r.request().url()).pathname).slice(1);const ct=f.endsWith('.webp')?'image/webp':f.endsWith('.png')?'image/png':f.endsWith('.json')?'application/json':'text/html; charset=utf-8';fs.existsSync(f)?r.fulfill({path:f,contentType:ct}):r.fulfill({status:404,body:''})});
 await p.goto('http://drv.local/index.html?all=1&stage='+E.ST+(E.X?'&x='+E.X:'')+(E.R?'&route='+E.R:'')+'&auto=1');await p.waitForTimeout(1500);
 await p.click('#bStart');await p.waitForTimeout(300);
 await p.evaluate(([j,c,bd,ra])=>{if(j)PICK.job=STAGE.jobs.find(x=>x.id===j);if(c)PICK.car=STAGE.cars.find(x=>x.id===c);if(bd)PICK.bed=BEDS.find(x=>x.id===bd);openBoard();if(ra){const [id,k]=ra.split(':');PICK.radio=STAGE.radio.filter(x=>x.id===id)[+(k||0)]}},[E.JOB||'',E.CAR||'',E.BED||'',E.RADIO||'']);
 await p.click('#bdNext');if(E.N)await p.evaluate(n=>{const r=document.getElementById('ldN');r.value=n;r.oninput()},E.N);
 await p.click('#ldGo');await p.waitForTimeout(400);
 if(E.EV)await p.evaluate(E.EV);
 const shots=(E.SHOTS||'').split(',').filter(Boolean).map(Number);const t0=Date.now(),secs=+(E.SECS||20);let k=0;
 while(Date.now()-t0<secs*1000){await p.waitForTimeout(500);const st=await p.evaluate(()=>G?{mode,x:+(G.car.ch.position.x/100).toFixed(1),vx:+(G.car.ch.velocity.x/100*60).toFixed(1),t:+G.t.toFixed(1),dmg:+G.dmg.toFixed(2),cargo:cargoOn(),route:G.routeId,len:G.T.len|0,lz:+G.lz.toFixed(2),said:Object.keys(G.said).join(',')}:null);
  if(E.VERB||k%4===0)console.log(JSON.stringify(st));k++;
  if(st&&st.mode==='talk'){await p.click('#tkBtns button')}
  while(shots.length&&st&&st.t>=shots[0]){const t=shots.shift();await p.screenshot({path:`/tmp/g_${t}.png`})}
  if(st&&st.mode==='result'){await p.screenshot({path:'/tmp/g_end.png'});break}}
 await p.screenshot({path:'/tmp/g_last.png'});await b.close()})();

/* ================= しかけ（第2弾） =================
 先生が変える数値（GIM）。コースに置く場所は、各ステージの course・rivers・radio に書く。
 ferry：渡し船。deck＝船の甲板の長さ（m）、wait＝こちらの岸で待つ秒数、cross＝川をわたる秒数、far＝向こう岸で待つ秒数
 rail：踏切。warn＝警報が鳴ってから列車が来るまでの秒数、train＝列車が通りすぎる秒数 [最小,最大]、near＝踏切の何 m 手前まで来たら警報が鳴りはじめるか
 works：片側交互通行。go＝こちらが進める（青）の秒数、stop＝止まる（赤）の秒数、every＝赤のあいだに向かってくる車の間かく（秒）
 rise：増える川の水（雨の日）。base＝出発したときの水面の高さ、per＝1秒あたりに水面が上がる高さ、max＝上がる高さの上限（どれも m。ふだんの水面から測る。0.7 でふつうの大雨の日と同じ深さ）
 slide：地すべり。near＝何 m 手前でくずれるか、h＝土砂の山の高さ（m）、clear＝重機が片づけ終わるまでの秒数
 market：市場の日。shop＝店1つの長さ（m）、people＝1 m あたりの人の数
 narrow：1車線の崖道。bay＝待避所の間かく（m）、bayLen＝待避所の長さ（m）
 slosh：タンクの中の液体のゆれ。T＝ゆれの周期（秒）、damp＝ゆれのおさまりやすさ、max＝液体が片寄る大きさ（m）、k＝車をおす力の強さ
 goat：荷台のヤギ。hop＝ひとりでにはねる回数（1秒あたり）、bump＝車がはねたときにヤギがはねる強さ
 crane：港のクレーン。tol＝クレーンの真下に止めるときの、ずれてよい長さ（m）
 dusk：夕方に出発する日。from・to＝道の何割の所で暗くなりはじめ、何割の所で夜になるか
 tunnel：高さ制限のあるトンネル。gauge＝トンネルの何 m 手前に高さの見本の棒を立てるか、by＝迂回路（bypass があるトンネルだけ）に入れる区間の長さ（m。見本の棒の手前）
 fresh：鮮度。この数字は仕事ごとの spoil（1分あたりに落ちる割合）で決める */
const GIM={ferry:{deck:14,wait:16,cross:14,far:6},rail:{warn:5,train:[10,14],near:42},works:{go:10,stop:16,every:4},rise:{base:.1,per:.008,max:.7},
  slide:{near:34,h:2.6,clear:26},market:{shop:5,people:.22},narrow:{bay:60,bayLen:16},slosh:{T:1.7,damp:1.1,max:.9,k:1},goat:{hop:.35,bump:1},
  crane:{tol:.6},dusk:{from:.2,to:.8},tunnel:{gauge:12,by:45}};
const GIMT=['rail','works','market','narrow','slide','collect'];
/* 道を行き来する物（しかけで出す物） */
Object.assign(LTYPE,{
  works:{len:1,h:1.3,v:0,solid:1,name:'工事中の囲い',side:'工事中の囲いがあり、レーンを移れません。'},
  stalls:{len:1,h:1.2,v:0,solid:1,name:'市場の店',side:'市場の店が道ばたに出ていて、レーンを移れません。'},
  shopper:{len:.7,h:1.6,v:0,cross:1,soft:1,name:'買い物をする人'},
  holycow:{len:2.3,h:1.5,v:0,cross:1,soft:1,name:'道を歩く牛'},
  parapet:{len:1,h:.7,v:0,solid:1,name:'崖のふちの石がき',side:'ここは崖のふちで、手前のレーンはありません。待避所（道がはば広くなった所）でだけ、手前によけられます。'},
  narrowBus:{len:9.5,h:3.2,v:-3,car:1,solid:1,img:['npbus'],name:'山道の乗り合いバス'}});

const gimKey=f=>f.type+':'+Math.round(f.x0);
const gimS=f=>{G.gs=G.gs||{};const k=gimKey(f);return G.gs[k]||(G.gs[k]={})};
const gimList=(T,ty)=>(T.gim||[]).filter(f=>f.type===ty);
const loadVirt=()=>!!(PICK.job.pack==='liquid'||PICK.job.pack==='container');
/* 運んでいる荷物の数（液体・コンテナは物理の荷物を作らない） */
function cargoOn(){return loadVirt()?(G.unloaded?0:PICK.n):G.cargo.filter(c=>!c.lost).length}
function cargoLeft(){return loadVirt()?Array(G.unloaded&&!G.craneDone?0:PICK.n).fill({dmg:G.vdmg||0}):G.cargo.filter(c=>!c.lost)}

/* コースを作るとき：しかけの場所を決め、地面の形を整える */
function gimShape(fine,places,featGim,featAnc){for(const f of featGim){const c=(f.x0+f.x1)/2;
  if(f.type==='rail'){/* 踏切の前後を平らにする */let s=0,n=0;for(const q of fine)if(Math.abs(q.x-c)<6){s+=q.y;n++}const Y=n?s/n:0;for(const q of fine){const d=Math.abs(q.x-c);if(d<16){const w=d<8?1:1-(d-8)/8;q.y=q.y*(1-w)+Y*w;if(d<5)q.surf='asphalt'}}f.y=Y}
  if(f.type==='slide'){featAnc.push(f.x1+7)}
  if(f.type==='collect'){let s=0,n=0;for(const q of fine)if(Math.abs(q.x-c)<5){s+=q.y;n++}const Y=n?s/n:0;for(const q of fine){const d=Math.abs(q.x-c);if(d<12){const w=d<6?1:1-(d-6)/6;q.y=q.y*(1-w)+Y*w}}}}}

/* 物理の物（渡し船の甲板・トンネルの天井・高さの見本の棒）。道を作りなおすたびに作りなおす */
function gimBodies(T){if(G.GB)for(const b of G.GB)Composite.remove(ENG.world,b);G.GB=[];G.FY=[];
  for(const rv of T.rivers){if(!rv.ferry)continue;const L=GIM.ferry.deck,f={rv,L,a0:rv.x0,a1:rv.x1-L,top:rv.ft,key:'ferry:'+Math.round(rv.c)};f.body=Bodies.rectangle(0,0,L*M,.5*M,{isStatic:true,friction:1,frictionStatic:1.5,label:'ferry'});G.GB.push(f.body);G.FY.push(f);ferryPlace(f)}
  for(const t of T.tunnels||[]){if(!t.limit)continue;const gx=t.x0-GIM.tunnel.gauge,gy=Math.max(heightAt(T,gx-.5).y,heightAt(T,gx+.5).y)+t.limit;
    const bar=Bodies.rectangle(gx*M,-(gy+.12)*M,.3*M,.24*M,{isStatic:true,friction:.3,label:'gauge',collisionFilter:{category:4,mask:8,group:0}});/* 荷物だけに当たる */G.GB.push(bar);
    for(let x=t.x0-1;x<t.x1+1;x+=2){const y=Math.max(heightAt(T,x-1).y,heightAt(T,x+1).y)+t.limit+.2;G.GB.push(Bodies.rectangle(x*M,-(y+.25)*M,2.1*M,.5*M,{isStatic:true,friction:.3,label:'ceil',collisionFilter:{category:4,mask:8,group:0}}))}}
  Composite.add(ENG.world,G.GB)}

/* ---------- A1 渡し船 ---------- */
function ferryState(f){const S=G.gs[f.key]||(G.gs[f.key]={st:'near',t:GIM.ferry.wait*(.35+Math.random()*.5),x:f.a0});return S}
function ferryPlace(f){const S=ferryState(f);Body.setPosition(f.body,{x:(S.x+f.L/2)*M,y:-(f.top-.25)*M})}
function ferryStep(f,dt,x,vx){const S=ferryState(f),F=GIM.ferry,C=G.car,[b0,b1]=carEnds(),onDeck=b0>S.x-.2&&b1<S.x+f.L+.2,touching=b1>S.x-.3&&b0<S.x+f.L+.3,straddle=touching&&!onDeck;
  const x0=S.x;S.t-=dt;
  if(S.st==='near'){S.x=f.a0;if(S.t<=0){if(straddle){S.t=.5;S.hold=1}else{S.hold=0;S.st='go';S.T=0;if(onDeck&&Math.abs(vx)<1.5){G.ride=f;say('渡し船','船が出ます','車ごと船に乗って、川をわたります。わたっているあいだは運転できません。',6)}}}}
  else if(S.st==='go'||S.st==='back'){S.T+=dt;const u=Math.min(1,S.T/F.cross),e=u*u*(3-2*u);S.x=S.st==='go'?f.a0+(f.a1-f.a0)*e:f.a1+(f.a0-f.a1)*e;if(u>=1){if(S.st==='go'){S.st='far';S.t=F.far;if(G.ride===f){G.ride=null;say('渡し船','向こう岸に着きました','アクセルをふんで、船から下ります。',5)}}else{S.st='near';S.t=F.wait}}}
  else if(S.st==='far'){S.x=f.a1;if(S.t<=0){if(touching){S.t=.5}else{S.st='back';S.T=0}}}
  const dx=S.x-x0;ferryPlace(f);
  if(G.ride===f&&dx){const sh=dx*M;[C.ch,...C.wheels,...G.cargo.filter(c=>!c.lost)].forEach(b=>{Body.translate(b,{x:sh,y:0});Body.setVelocity(b,{x:0,y:b.velocity.y})});C.wheels.forEach(w=>Body.setAngularVelocity(w,0))}
  /* 川に落ちた：岸にもどす */
  const cy=-C.ch.position.y/M;if(x>f.rv.x0+.5&&x<f.rv.x1-.5&&cy<f.top-1.3&&G.ride!==f){G.sinkT=(G.sinkT||0)+dt;if(G.sinkT>1.4){G.sinkT=0;gimPlaceCar(f.rv.x0-12);hurt(.12);hurtE(.12);say('渡し船','川に落ちました','川は深く、車ではわたれません。船が岸に着いているときに、ゆっくり船に乗ります。',8)}}else if(G.ride!==f)G.sinkT=0;
  if(!G.said.ferry&&x>f.rv.x0-60&&x<f.rv.x0){G.said.ferry=1;say('渡し船',f.rv.name+'には橋がありません','川はばが広く、橋がないので、渡し船で車ごとわたります。船が岸に着いているあいだに、ゆっくり船に乗って止まります。乗りおくれたら、次の船を待ちます。',10)}}
function gimPlaceCar(x){const C=G.car,ch=C.ch,y=heightAt(G.T,x).y+2.2,dx=x*M-ch.position.x,dy=-y*M-ch.position.y;const mv=b=>{Body.setPosition(b,{x:b.position.x+dx,y:b.position.y+dy});Body.setVelocity(b,{x:0,y:0});Body.setAngularVelocity(b,0)};Body.setAngle(ch,0);mv(ch);
  const m=C.m;C.wheels.forEach((w,i)=>{Body.setPosition(w,{x:ch.position.x+(m.wheels[i].x-C.ccx)*M,y:ch.position.y-(m.wheels[i].y-C.ccy)*M});Body.setVelocity(w,{x:0,y:0})});for(const c of G.cargo){if(c.lost)continue;Body.setAngle(c,0);mv(c)}ensureGround(true)}

/* ---------- 毎こまの動き ---------- */
function gimStep(dt,x,vx,gas){const T=G.T,px=x;if(G.h0===undefined&&G.t>1){const sl=Math.abs(heightAt(T,x).slope||0);if(sl<.03)G.h0=-G.car.ch.position.y/M-heightAt(T,x).y}
  for(const f of G.FY||[])ferryStep(f,dt,x,vx);
  /* A3 踏切 */
  for(const f of gimList(T,'rail')){const S=gimS(f),c=(f.x0+f.x1)/2,R=GIM.rail;if(!S.st)S.st='idle';
    if(S.st==='idle'&&x>c-R.near&&x<c-6){S.st='warn';S.t=R.warn+Math.random()*2;if(!G.said.rail){G.said.rail=1;say('踏切','踏切の警報が鳴っています','長い貨物列車が来ます。遮断機が下りたら、踏切の手前で止まって待ちます。線路の上で止まると、列車にぶつかります。',9)}}
    if(S.st==='warn'){S.t-=dt;if(S.t<=0){S.st='pass';S.t=R.train[0]+Math.random()*(R.train[1]-R.train[0]);S.T=S.t}}
    else if(S.st==='pass'){S.t-=dt;const [b0,b1]=carEnds();if(b1>c-2.2&&b0<c+2.2&&!S.hit){S.hit=1;hurt(.3,{x:b1,y:-G.car.ch.position.y/M+.5});hurtE(.2);G.shake=1;gimPlaceCar(c-14);say('踏切','列車にぶつかりました','警報が鳴ったら、遮断機の手前で止まります。車が大きくこわれました。',8)}if(S.t<=0){S.st='done';S.t=0}}
    S.gate=S.st==='warn'?Math.min(1,(S.gate||0)+dt/1.5):S.st==='pass'?1:Math.max(0,(S.gate||0)-dt/1.5);
    /* 遮断機：下りているあいだは、車が通れない（見えないかべ） */const want=S.gate>.7;if(want&&!S.body){const gx=c-4.2,gy=heightAt(T,gx).y;S.body=Bodies.rectangle(gx*M,-(gy+1.6)*M,.25*M,2.6*M,{isStatic:true,label:'gate'});Composite.add(ENG.world,S.body)}if(!want&&S.body){Composite.remove(ENG.world,S.body);S.body=null}
    if((S.st==='warn'||S.st==='pass')&&Math.abs(c-x)<90)gimBell()}
  /* A4 片側交互通行 */
  for(const f of gimList(T,'works')){const S=gimS(f),W2=GIM.works,c=(f.x0+f.x1)/2,len=f.x1-f.x0;if(!S.ph){S.ph='go';S.t=W2.go}
    if(x>f.x0-200&&x<f.x1&&!G.lo.some(o=>o.gk===gimKey(f))){G.lo.push({t:'works',x:c,lane:0,lz:0,v:0,dir:1,len,img:null,seed:3,crossT:999,hit:0,gk:gimKey(f)})}
    const [b0,b1]=carEnds(),inZone=b1>f.x0-1&&b0<f.x1+1;S.t-=dt;
    if(S.t<=0){if(S.ph==='go'){if(!inZone){S.ph='stop';S.t=W2.stop;S.nx=.5}else S.t=.5}else if(G.lo.some(o=>o.wk&&o.x+o.len/2>f.x0-3)){S.t=.3}/* 向かってくる車が工事の所をぬけるまで、青にしない */else{S.ph='go';S.t=W2.go}}
    if(S.ph==='stop'&&S.t>(len+20)/6+1.5){S.nx-=dt;if(S.nx<=0&&x>f.x0-120&&x<f.x1&&!(inZone&&G.lz>.5)){S.nx=W2.every*(.8+Math.random()*.5);const tp=STAGE.oncoming||'oncoming',L0=LTYPE[tp],img=L0.img?L0.img[(Math.random()*L0.img.length)|0]:null;G.lo.push({t:tp,x:f.x1+8,lane:1,lz:1,v:-6,dir:-1,len:img&&NPCSPR[img]?NPCSPR[img].len:L0.len,img,seed:(Math.random()*997)|0,crossT:99,hit:0,wk:1})}}
    if(!G.said.works&&x>f.x0-60&&x<f.x0){G.said.works=1;say('片側交互通行','工事中で、道のはんぶんが通れません','旗をふる人の合図を見ます。赤い旗のあいだは、向かってくる車が通るので止まって待ちます。白い旗（進め）になったら、手前のレーンに出て工事の横を通ります。',10)}
    if(S.ph==='stop'&&inZone&&G.lz>.5&&!S.warned){S.warned=1;say('片側交互通行','赤い旗のときに進みました','向かってくる車とぶつかるおそれがあります。合図を守ります。',6)}if(S.ph==='go')S.warned=0}
  /* B3 市場の日 */
  for(const f of gimList(T,'market')){const S=gimS(f);if(!S.made&&x>f.x0-190){S.made=1;const sh=GIM.market.shop;for(let u=f.x0+sh/2;u<f.x1;u+=sh+.6)G.lo.push({t:'stalls',x:u,lane:1,lz:1,v:0,dir:1,len:sh,img:null,seed:(u*7|0)%997,crossT:999,hit:0,mk:1});
      const n=Math.round((f.x1-f.x0)*GIM.market.people);for(let i=0;i<n;i++){const u=f.x0+3+Math.random()*(f.x1-f.x0-6),cow=Math.random()<.18&&STAGE.id==='as-india',ln=Math.random()<.55?1:0;G.lo.push({t:cow?'holycow':'shopper',x:u,lane:ln,lz:ln,v:0,dir:Math.random()<.5?1:-1,len:cow?2.3:.7,img:null,seed:(Math.random()*997)|0,crossT:3+Math.random()*12,hit:0,mk:1,zx0:f.x0,zx1:f.x1,wv:(Math.random()<.5?-1:1)*(.25+Math.random()*.35)})}}
    if(!G.said.market&&x>f.x0-50&&x<f.x1){G.said.market=1;say('市場の日','今日は市場の日です','道ばたに店が出て、手前のレーンがふさがっています。人や牛が道を横切るので、ゆっくり進みます。',9)}}
  {const [b0,b1]=carEnds();for(const o of G.lo){if(!o.mk||o.t==='stalls')continue;/* 車が近づくと、人はよける（牛はなかなかよけない） */if(G.lz<.5&&o.lz<.5&&o.x-b1>-1&&o.x-b1<5){o.pend=(o.pend||0)+dt;if(o.pend>(o.t==='holycow'?6:1.3)){o.lane=1;o.pend=0;o.crossT=6+Math.random()*6}}else o.pend=0;if(o.t==='shopper'&&Math.abs(o.lane-o.lz)>.01)o.lz+=Math.sign(o.lane-o.lz)*Math.min(Math.abs(o.lane-o.lz),dt*.8)}}
  for(const o of G.lo){if(!o.mk||o.t==='stalls')continue;o.wt=(o.wt||0)-dt;if(o.wt<=0){o.wt=2+Math.random()*4;o.v=Math.random()<.45?0:o.wv*(Math.random()<.5?1:-1)}if(o.x<o.zx0+1&&o.v<0||o.x>o.zx1-1&&o.v>0)o.v=-o.v;if(o.v)o.dir=o.v>0?1:-1}
  for(const o of G.lo){if(o.hit===99&&!o.v&&LTYPE[o.t].car){o.stopT=(o.stopT||0)+dt;if(o.stopT>6){o.v=LTYPE[o.t].v||(o.dir||1)*4;o.hit=0;o.stopT=0;o.shout=null}}}/* ぶつかって止まった車も、しばらくすると走り出す */
  /* A2 1車線の崖道 */
  for(const f of gimList(T,'narrow')){const S=gimS(f),N=GIM.narrow;if(!f.bays){f.bays=[];for(let u=f.x0+N.bay*.6;u<f.x1-N.bayLen;u+=N.bay)f.bays.push([u,u+N.bayLen])}
    if(!S.made&&x>f.x0-190){S.made=1;let u=f.x0;const segs=[];for(const [a,b] of f.bays){segs.push([u,a]);u=b}segs.push([u,f.x1]);for(const [a,b] of segs)for(let v=a;v<b-.1;v+=6){const e=Math.min(b,v+6);G.lo.push({t:'parapet',x:(v+e)/2,lane:1,lz:1,v:0,dir:1,len:e-v,img:null,seed:(v*13|0)%997,crossT:999,hit:0})}}
    for(const o of G.lo)if(o.nb&&!o.v){o.stopT=(o.stopT||0)+dt;if(o.stopT>4){o.v=LTYPE.narrowBus.v;o.stopT=0;o.hit=0}}/* ぶつかって止まったバスも、しばらくすると動き出す */
    if(!S.bus&&f.bays.length&&x>f.bays[0][1]+4&&x<f.x1-30){S.bus=1;G.lo.push({t:'narrowBus',x:Math.min(f.x1-6,x+58),lane:0,lz:0,v:LTYPE.narrowBus.v,dir:-1,len:9.5,img:'npbus',seed:41,crossT:999,hit:0,nb:1});}
    if(!G.said.narrow&&x>f.x0-40&&x<f.x1){G.said.narrow=1;say('1車線の崖道','この先は車1台分のはばしかありません','向かってくる車と出会ったら、待避所（道がはば広くなった所）までもどって、手前のレーンによけます。大きなバスは、崖の道でバックできません。',10)}}
  /* B2 地すべり */
  for(const f of gimList(T,'slide')){const S=gimS(f),SL=GIM.slide,c=(f.x0+f.x1)/2,hw=(f.x1-f.x0)/2;
    if(!S.st&&x>f.x0-SL.near&&x<f.x0){S.st='fall';S.t=0;G.shake=Math.max(G.shake,.8);say('地すべり','前の山の斜面がくずれました',`土砂が道をふさいでいます。重機が来て片づけるのを待つか、土砂の上の支柱にウィンチ（${TOUCH?'ウィンチ':'C'}）をかけて、乗りこえます。`,11)}
    if(!S.st)continue;S.t+=dt;const k=S.st==='fall'?Math.min(1,S.t/2):Math.max(0,1-(S.t-4)/SL.clear);if(S.st==='fall'&&S.t>=2){S.st='clear';S.t=0}
    if(S.st==='fall'&&Math.random()<dt*30&&G.fx.length<(TOUCH?110:180))G.fx.push({k:'dust',x:c+(Math.random()-.5)*hw*2,y:heightAt(T,c).y+2+Math.random()*4,vx:-1,vy:-2,t:1.6,T:1.6,r:.5+Math.random()*.6,s:Math.random(),a:0});
    if(Math.abs((S.k??-1)-k)>.02||k===0&&S.k!==0){S.k=k;for(const q of T.pts){if(q.x<f.x0||q.x>f.x1)continue;if(q.ys===undefined){q.ys=q.y;q.ss=q.surf}const d=Math.abs(q.x-c)/hw;q.y=q.ys+SL.h*k*(1-d*d)*(.85+.15*Math.sin(q.x*3.7));q.surf=k>.05&&d<.95?'scree':q.ss}if(Math.abs(c-x)<120)ensureGround(true)}
    if(S.st==='clear'&&k<=0&&!S.said){S.said=1;S.st='done';say('地すべり','土砂が片づきました','重機が道を通れるようにしました。',5)}}
  /* B4 天気が変わる */
  const ch=PICK.radio.change;if(ch&&!G.wxDone&&x>T.len*ch.at){G.wxDone=1;gimWeather(ch.to,x);say(ch.head||'天気',ch.title,ch.text,10)}
  /* D2 夕方から夜へ */
  if(G.dusk){const D=GIM.dusk,p=Math.max(0,Math.min(1,(x/T.len-D.from)/(D.to-D.from)));G.nk=p*p*(3-2*p);G.night=G.nk>.55;if(G.nk>.3&&!G.said.dusk){G.said.dusk=1;say('夕方','日がしずんで、暗くなってきました',`ライト（${TOUCH?'ライトボタン':'H キー'}）をつけます。暗くなると、前の道や向かってくる車が見えにくくなります。`,9)}}
  /* D3 高さ制限 */
  for(const t of T.tunnels||[]){if(!t.limit)continue;const gx=t.x0-GIM.tunnel.gauge;if(x>gx-70&&x<gx&&!G.said['lim'+Math.round(gx)]){G.said['lim'+Math.round(gx)]=1;const top=loadHeight();say('高さ制限',`この先のトンネルは、高さ ${t.limit} m までです`,top>t.limit?`いまの車と荷物の高さは約 ${top.toFixed(1)} m です。高く積んだ荷物は、高さの見本の棒に当たって落ちます。荷物を低く積むか、別の道を選びます。`:`いまの車と荷物の高さは約 ${top.toFixed(1)} m なので、通れます。`,9)}
    if(t.bypass){/* 迂回路：背の高い車は、トンネルの手前で奥の迂回路へ。迂回路では天井と見本の棒に当たらない */const [b0,b1]=carEnds(),tall=loadHeight()>t.limit,on=G.lz<-.3;
      if(tall&&!on&&b1>gx-GIM.tunnel.by&&b1<gx&&!G.said['by'+Math.round(gx)]){G.said['by'+Math.round(gx)]=1;say('迂回路',`トンネルを通れません。奥の「${t.bypass}」へ入ります`,`車と荷物の高さが ${t.limit} m をこえています。${TOUCH?'「奥」のボタン':'↑キー'}を押して、点滅している奥の迂回路へ入ります。見本の棒より先では入れません。`,10)}
      if(x>gx-GIM.tunnel.by-10&&x<t.x1+8)for(const b of G.GB)if(b.label==='ceil'||b.label==='gauge')b.collisionFilter.mask=on?0:8;
      if(G.lane===-1&&b0>t.x1+4){G.lane=0;G.byIn=0}/* トンネルをすぎたら、もとの道にもどる */
      if(on)continue}
    if(PICK.job.pack==='container'&&!G.unloaded){const [b0,b1]=carEnds(),top=loadHeight();if(top>t.limit&&b1>gx-.3&&b0<gx){const ch=G.car.ch,sh=(gx-.3-b1)*M;[ch,...G.car.wheels].forEach(b=>{Body.translate(b,{x:sh,y:0});Body.setVelocity(b,{x:Math.min(0,b.velocity.x),y:b.velocity.y})});if(!G.said.contTall){G.said.contTall=1;G.shake=.5;say('高さ制限','コンテナがトンネルに入りません',t.bypass?`コンテナを積んだトラックは背が高く、このトンネルを通れません。少し下がって、${TOUCH?'「奥」のボタン':'↑キー'}で奥の「${t.bypass}」へ入ります。`:'コンテナを積んだトラックは背が高く、このトンネルを通れません。分かれ道までもどれないので、ここでは別の道を選ぶ必要がありました。（もう一度走るときは、山をこえる道を選びます）',10)}}}}
  /* C2 集荷 */
  if(PICK.job.collect)for(const f of gimList(T,'collect')){const S=gimS(f),c=(f.x0+f.x1)/2;if(S.n===undefined)S.n=f.n||3;const C=G.car,b=C.C.bed,bx=(b.x0+b.x1)/2,ch=C.ch,ca=Math.cos(ch.angle),sa=Math.sin(ch.angle),bedX=ch.position.x/M+((bx-C.ccx)*ca);
    if(S.n>0&&Math.abs(bedX-c)<4.5&&Math.abs(vx)<.8){S.wt=(S.wt||0)+dt;if(S.wt>.8){S.wt=0;const room=PICK.n-G.cargo.filter(q=>!q.lost).length;if(room<=0){if(!S.full){S.full=1;say('集荷','荷台がいっぱいです',`これ以上は積めません。${PICK.job.to}へ運びます。`,6)}}else{gimLoadOne(f);S.n--;if(!G.said.collect){G.said.collect=1;say('集荷',PICK.job.name+'を積んでいます','止まっているあいだ、集荷台から1つずつ積みます。積むほど重くなり、坂や泥で進みにくくなります。',8)}if(G.spoilOn===undefined)G.spoilOn=1}}}else S.wt=0;
    if(!G.said['cn'+gimKey(f)]&&S.n>0&&x>c-40&&x<c-8){G.said['cn'+gimKey(f)]=1;say('集荷',`この先の集荷台に${PICK.job.name}が ${S.n} 個あります`,'集荷台の横で止まると、荷台に積みます。',6)}}
  /* C3 液体のゆれ */
  if(PICK.job.pack==='liquid'&&!G.unloaded){const SL=GIM.slosh,sl=G.sl||(G.sl={x:0,v:0,pv:vx}),a=(vx-sl.pv)/dt;sl.pv=vx;const K=(2*Math.PI/SL.T)**2,ang=G.car.ch.angle;let acc=-K*sl.x-SL.damp*sl.v-Math.max(-12,Math.min(12,a))-9.8*Math.sin(ang);sl.v+=acc*dt;sl.x+=sl.v*dt;if(Math.abs(sl.x)>SL.max){sl.x=Math.sign(sl.x)*SL.max;sl.v*=-.3}
    const ml=PICK.n*PICK.job.kg/100,ch=G.car.ch,F=ml*K*sl.x/9.8*.001*SL.k;Body.applyForce(ch,ch.position,{x:F*Math.cos(ang),y:F*Math.sin(ang)});ch.torque+=ml*.001*sl.x*M*SL.k;
    if(Math.abs(sl.x)>.55&&!G.said.slosh){G.said.slosh=1;say('タンク','タンクの中の油が大きくゆれています','急に止まったり急に走り出したりすると、液体がタンクの前後にかたよって、車がおされます。アクセルとブレーキは、ゆっくり使います。',9)}}
  /* C3 ヤギ */
  if(PICK.job.pack==='goat'&&!['wagon','npjeep'].includes(G.car.C.id)){/* ワゴンとジープは車の中に乗せるので、ヤギは飛び出さない */const ch=G.car.ch,jv=(ch.velocity.y-(G.pvy??ch.velocity.y))/M*60;G.pvy=ch.velocity.y;for(const c of G.cargo){if(c.lost)continue;c.ht=(c.ht||Math.random()*3)-dt;let up=0;if(c.ht<=0){c.ht=1/GIM.goat.hop*(.5+Math.random());up=1.6+Math.random()*1.2}if(jv<-2.2)up=Math.max(up,(-jv-1.5)*1.25*GIM.goat.bump*(.6+Math.random()*.6));if(up){Body.setVelocity(c,{x:c.velocity.x+(Math.random()-.5)*1.6*M/60,y:ch.velocity.y-up*M/60});c.face=Math.random()<.5?-1:1}}
    if(!G.said.goat&&G.cargo.some(c=>!c.lost&&c.velocity.y<-3*M/60)){G.said.goat=1;say('ヤギ','荷台のヤギがはねています','車が大きくはねると、ヤギもいっしょにはねて、荷台から飛び出すことがあります。でこぼこ道ではゆっくり走ります。',8)}}
  /* C4 港のクレーン */
  if(PICK.job.pack==='container'&&!G.unloaded){const cx=craneX(),cc=contCenter(),off=cx-cc;G.craneOff=off;if(x>T.len-40&&!G.said.crane){G.said.crane=1;say('港のクレーン','コンテナをクレーンの真下に止めます',`荷台のコンテナの真ん中を、クレーンの真下（黄色の線）に合わせて止まります。ずれが ${GIM.crane.tol} m 以内なら、クレーンがコンテナをつり上げます。行きすぎたら、バックしてもどります。`,10)}
    if(Math.abs(off)<GIM.crane.tol&&Math.abs(vx)<.25){G.crW=(G.crW||0)+dt;if(G.crW>1){G.unloaded=1;G.lift={t:0,x:cc,top:contTopAbs()};const ch=G.car.ch;Body.setMass(ch,(PICK.car.kg+(PICK.bed?PICK.bed.kg:0))/100);say('港のクレーン','クレーンがコンテナをつり上げます','ぴったり止められました。',5)}}else G.crW=0}
  if(G.lift){G.lift.t+=dt;if(G.lift.t>4.2&&!G.done){G.done=true;G.craneDone=1;finish()}}
  /* 増える水の知らせ */
  if(G.rain&&G.W.some(w=>w.rv.rise)&&!G.said.rise){const w=G.W.find(w=>w.rv.rise&&Math.abs(w.rv.c-x)<90);if(w){G.said.rise=1;say('増える川',w.rv.name+'の水かさが増えています','雨がふり続いているので、時間がたつほど川が深くなります。エンジンまで水につかる前に、早くわたります。',9)}}}

/* 車輪がどこまで高いか（荷物をふくむ車のいちばん上の高さ、m） */
/* 車と荷物の高さ（道から、m）。車体の向きで測るので、坂でも変わらない */
function loadHeight(){const C=G.car,ch=C.ch,a=ch.angle,ca=Math.cos(a),sa=Math.sin(a);let top=C.m.oy-C.ccy;for(const c of G.cargo){if(c.lost)continue;const dx=c.position.x-ch.position.x,dy=c.position.y-ch.position.y,ly=-dx*sa+dy*ca;top=Math.max(top,-ly/M+c.h/2)}if(PICK.job.pack==='container'&&!G.unloaded)top=Math.max(top,C.C.bed.y+.05+CONT.h-C.ccy);return (G.h0||1.2)+top}
function contTopAbs(){const C=G.car;return -C.ch.position.y/M+(C.C.bed.y+.05+CONT.h-C.ccy)}
function loadTop(){const C=G.car;let top=-C.ch.bounds.min.y/M;for(const c of G.cargo)if(!c.lost)top=Math.max(top,-c.bounds.min.y/M);if(PICK.job.pack==='container'&&!G.unloaded){const b=C.C.bed;top=Math.max(top,-C.ch.position.y/M+(b.y-C.ccy)+CONT.h+.1)}return top}
const CONT={h:2.6};
function craneX(){return G.T.len+12}
function contSpan(){const C=G.car,b=C.C.bed,m=C.m,rear=Math.min(b.x0,-m.ox+.15)-BEDFIT.over*.6,front=b.x1;return [rear,front]}
function contCenter(){const C=G.car,[r,f]=contSpan(),lx=(r+f)/2-C.ccx,ch=C.ch;return ch.position.x/M+lx*Math.cos(ch.angle)}

/* 集荷台から荷物を1つ積む（荷台の上から落とす） */
function gimLoadOne(f){const C=G.car,ch=C.ch,b=C.C.bed,J=PICK.job,CP=CARGO[J.pack||'box']||CARGO.box,i=G.cargo.length,perRow=Math.max(1,Math.floor((b.x1-b.x0-.2)/(CP.w+.04))),col=i%perRow,lx=b.x0+.15+CP.w/2+col*(CP.w+.04),ly=b.y+CP.h/2+1.1+Math.floor(i/perRow)*.2;
  const ca=Math.cos(ch.angle),sa=Math.sin(ch.angle),dx=(lx-C.ccx)*M,dy=-(ly-C.ccy)*M,wx=ch.position.x+dx*ca-dy*sa,wy=ch.position.y+dx*sa+dy*ca;
  const bx=Bodies.rectangle(wx,wy,CP.w*M,CP.h*M,{collisionFilter:{category:8,mask:0xFFFFFFFF,group:0},friction:CP.fr,frictionStatic:CP.frs,restitution:CP.rest,density:.001,frictionAir:.001,chamfer:CP.round>.02?{radius:CP.round*M}:undefined,label:'cargo'});Body.setMass(bx,J.kg/100);Body.setVelocity(bx,{x:ch.velocity.x,y:ch.velocity.y});bx.w=CP.w;bx.h=CP.h;bx.dmg=0;bx.cp=CP;bx.sd=i;G.cargo.push(bx);Composite.add(ENG.world,bx);G.loaded=(G.loaded||0)+1}

/* B4 天気が変わる：雨（土の道に泥沼ができる）・雪（高い所の道が雪になる） */
function gimWeather(to,x){const T=G.T;
  if(to==='rain'){G.rain=true;G.squall=false;let nx=x+45,sd=31;const rr=()=>(sd=(sd*16807)%2147483647)/2147483647;for(const p of T.pts){if(p.x<nx||p.x>T.len-30)continue;if(!['dirt','rough'].includes(p.surf)||p.river||p.step){continue}
      if(T.rivers.some(r=>p.x>r.x0-14&&p.x<r.x1+14)||T.mud.some(m=>p.x>m.x0-20&&p.x<m.x1+20)||T.places.some(q=>Math.abs(q.x-p.x)<14)||(T.gim||[]).some(f=>p.x>f.x0-10&&p.x<f.x1+10)){nx=p.x+4;continue}
      const L=MUD.len[0]+rr()*(MUD.len[1]-MUD.len[0]),x0=p.x,x1=p.x+L;if(Math.abs(heightAt(T,x1).y-p.y)/L>.09){nx=p.x+6;continue}
      for(const q of T.pts){if(q.x>x0-2&&q.x<x1+2){const t=Math.min(1,(q.x-(x0-2))/MUD.edge,((x1+2)-q.x)/MUD.edge);if(q.y0===undefined)q.y0=q.y;q.y-=MUD.depth*t*t*(3-2*t);q.mud=1}}
      const m={x0,x1};m.s=T.pts.filter(q=>q.x>=x0-4&&q.x<=x1+4).map(q=>[q.x,q.y0===undefined?q.y:q.y0]);T.mud.push(m);T.anchors.push({x:x1+MUD.edge+5+rr()*5,kind:rr()<.5?'pole':'rock'});nx=x1+MUD.every*(.7+rr()*.8)}
    T.mud.sort((a,b)=>a.x0-b.x0);T.anchors.sort((a,b)=>a.x-b.x)}
  if(to==='snow'){G.snowfall=true;const sl=(STAGE.snowLine||3000)-600;for(let i=1;i<T.pts.length;i++){const q=T.pts[i];if(q.x<x+25)continue;if(q.elev>sl&&['gravel','dirt','rough'].includes(q.surf)&&!q.river&&!q.step){const sp=(q.y-T.pts[i-1].y)/((q.x-T.pts[i-1].x)||1);q.surf=sp<-.06?'ice':'snow'}}}
  ensureGround(true)}

/* 道を行き来する物を止めておく（しかけの所で待つ）。true を返すと、その物は動かない */
function gimLaneHold(o){const h=gimLaneHold0(o);if(h&&!o.nb&&!o.mk&&Math.abs(o.x-G.car.ch.position.x/M)>45)o.gone=1;/* 待っている車が見えない所にたまらないようにする */return h}
function gimLaneHold0(o){const T=G.T,d=o.dir||(o.v<0?-1:1),front=o.x+d*o.len/2,[b0,b1]=carEnds(),px=G.car.ch.position.x/M;
  if(o.nb){/* 1車線の崖道のバス：前に自分の車がいると止まる */if(G.lz<.5&&o.x>px&&o.x-o.len/2-b1<7){o.wt=(o.wt||0)+1/60;if(o.wt>1.5&&!o.shout){o.shout={text:'下がって！',t:3};o.wt=0;if(!G.said.nbBack){G.said.nbBack=1;say('すれちがい','バスが進めません','バスは崖の道でバックできません。うしろの待避所までバックして（←）、手前のレーン（↓）によけます。',9)}}return true}return false}
  if(o.mk)return false;
  for(const f of T.gim||[]){
    if(f.type==='rail'){const S=gimS(f),c=(f.x0+f.x1)/2;if(S.st==='warn'||S.st==='pass'){if(d>0&&front<c-3&&front>c-7)return true;if(d<0&&front>c+3&&front<c+7)return true}}
    if(f.type==='works'){if(o.t==='works')continue;const S=gimS(f);if(d>0&&o.wl&&o.x-o.len/2>f.x1+2){o.lane=0;o.wl=0}if(o.lz<.5&&d>0&&front<f.x0&&front>f.x0-5){if(S.ph==='go'&&!G.lo.some(q=>q!==o&&q.lz>=.5&&q.x>o.x-o.len&&q.x<f.x1+10&&(q.dir||1)<0)){o.lane=1;o.wl=1;return false}return true}if(o.wl&&Math.abs(o.lane-o.lz)>.01)o.lz+=Math.sign(o.lane-o.lz)*Math.min(Math.abs(o.lane-o.lz),1/60*.8);if(o.lz>=.5&&d<0&&!o.wk&&S.ph!=='stop'&&front>f.x1&&front<f.x1+6)return true}
    if(f.type==='market'){if(o.lz>=.5&&d<0&&front>f.x1&&front<f.x1+6)return true}
    if(f.type==='narrow'){if(d<0&&front>f.x1&&front<f.x1+6)return true}
    if(f.type==='slide'){const S=gimS(f);if(S.st&&S.st!=='done'){if(d>0&&front<f.x0&&front>f.x0-6)return true;if(d<0&&front>f.x1&&front<f.x1+6)return true}}}
  for(const r of T.rivers)if(r.ferry){if(d>0&&front<r.x0+1&&front>r.x0-30){o.gone=1;return true}/* 船着き場へ向かう車は、手前の道へ曲がっていく（船にはプレイヤーの車だけが乗る） */if(d<0&&front>r.x1&&front<r.x1+6)return true}
  return false}
/* しかけの所には、ふつうの車や人を出さない */
function gimSpawnOK(x,len){const T=G.T;for(const r of T.rivers)if(r.ferry&&x+len>r.x0-60&&x-len<r.x1+15)return false;for(const f of T.gim||[])if(['works','market','narrow','slide','rail'].includes(f.type)&&x+len>f.x0-12&&x-len<f.x1+12)return false;return true}
/* 手前のレーンに移れない所（1車線の崖道の待避所以外は、石がきが置いてあるので、ここでは特別にしない） */

/* 踏切の警報の音 */
let gimBellT=0;function gimBell(){if(!AC||mode!=='drive')return;const t=AC.currentTime;if(t<gimBellT)return;gimBellT=t+.45;try{const o=AC.createOscillator(),gn=AC.createGain();o.type='triangle';o.frequency.value=gimBellT%0.9<.45?880:740;gn.gain.setValueAtTime(.0001,t);gn.gain.exponentialRampToValueAtTime(.05,t+.01);gn.gain.exponentialRampToValueAtTime(.0001,t+.3);o.connect(gn);gn.connect(AC.destination);o.start(t);o.stop(t+.32)}catch(e){}}

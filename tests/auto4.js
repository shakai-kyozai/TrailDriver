(()=>{let gT=0,stuckT=0,wOn=0;window.__log=[];setInterval(()=>{if(!G||mode!=='drive')return;const x=G.car.ch.position.x/100,vx=G.car.ch.velocity.x/100*60;
 if(!G.awd)toggle('awd');if(!G.lock)toggle('lock');
 let need=false;for(let d=0;d<=14;d+=2){const h=heightAt(G.T,x+d);if((h.slope||0)>.09||['snow','ice','scree','rock','rough'].includes(h.surf)||mudAt(G.T,x+d)||h.river)need=true}
 gT-=.15;if(gT<=0){if(need&&G.gear!=='low'){toggle('gear');gT=2}else if(!need&&G.gear==='low'&&vx>2){toggle('gear');gT=2}}
 let sc=false;for(let d=-6;d<=22;d+=1)if(["scree","ice"].includes(heightAt(G.T,x+d).surf))sc=true;
 if(Math.abs(vx)<.4)stuckT+=.15;else stuckT=Math.max(0,stuckT-.3);
 if((sc||stuckT>5)&&!G.winch){winchToggle();if(G.winch&&G.winch.a.x<x+2){winchToggle()}else if(G.winch){keys.KeyX=true;wOn=1;stuckT=0}}
 if(G.winch&&!sc&&heightAt(G.T,x).surf!=='scree'&&stuckT<1&&vx>1.5){winchToggle();keys.KeyX=false;wOn=0}
 if(G.winch)keys.KeyX=true;
 },150)})();
;(()=>{setInterval(()=>{if(!G||mode!=='drive'||window.__ovr)return;const [b0,b1]=carEnds(),my=G.lz<.5?0:1,L_=o=>o.lz<.5?0:1,hard=o=>LTYPE[o.t].h>0&&!LTYPE[o.t].soft;
 const onc=G.lo.some(o=>L_(o)===1&&o.v<0&&o.x>b0-5&&o.x-b1<60),busy=l=>G.lo.some(o=>L_(o)===l&&hard(o)&&o.v>=0&&Math.abs(o.x-(b0+b1)/2)<o.len/2+6);
 const vx=G.car.ch.velocity.x/100*60,ahead=G.lo.find(o=>L_(o)===my&&LTYPE[o.t].h>0&&o.v>=0&&o.x-o.len/2>b1-1&&o.x-o.len/2<b1+8+vx*1.6&&o.v<vx);const near=ahead&&ahead.x-ahead.len/2-b1<4+(vx-ahead.v)*1.4;
 let brake=false;if(my===1){if(!busy(0))laneTo(0);else if(onc)brake=true}else if(ahead){if(!onc&&!busy(1))laneTo(1);else if(near)brake=true}keys.ArrowLeft=brake&&G.car.ch.velocity.x>20;keys.ArrowRight=!brake},120)})();

;(()=>{window.__nst='go';setInterval(()=>{if(!G||mode!=='drive')return;const [b0,b1]=carEnds(),vx=G.car.ch.velocity.x/100*60;window.__ovr=false;
 const f=G.FY&&G.FY.find(f=>b1>f.rv.x0-40&&b0<f.rv.x1+2);
 if(f){const S=ferryState(f);window.__ovr=true;keys.ArrowLeft=false;
  if(G.ride){keys.ArrowRight=false;return}
  if(b0>f.rv.x1-1){keys.ArrowRight=true;return}
  if(b1<f.rv.x0+1){if(S.st==='near'&&S.t>4){keys.ArrowRight=true}else{const gap=f.rv.x0-1-b1;keys.ArrowRight=gap>3;keys.ArrowLeft=gap<2&&vx>.3}return}
  if(S.st==='near'||S.st==='go'){keys.ArrowRight=b1<f.a0+f.L-2.5;keys.ArrowLeft=vx>.6&&b1>f.a0+f.L-4;return}
  keys.ArrowRight=true;return}
 const nf=G.T.gim&&G.T.gim.find(q=>q.type==='narrow'&&b1>q.x0-5&&b0<q.x1+5),bus=G.lo.find(o=>o.nb);
 if(nf&&bus&&bus.x>b0-12){window.__ovr=true;const st=window.__nst;
  if(st==='go'){keys.ArrowRight=true;keys.ArrowLeft=false;if(bus.x>b1&&bus.x-bus.len/2-b1<16&&G.lz<.5)window.__nst='back'}
  else if(st==='back'){const bay=[...(nf.bays||[])].reverse().find(([a,b])=>a<b1);keys.ArrowRight=false;if(!bay){if(b1<nf.x0-1&&Math.abs(vx)<.3){laneTo(1);window.__nst='wait'}else keys.ArrowLeft=true;return}if(b1>bay[1]-.5||vx>.3)keys.ArrowLeft=true;else{keys.ArrowLeft=false;if(Math.abs(vx)<.3){laneTo(1);window.__nst='wait'}}}
  else if(st==='wait'){keys.ArrowLeft=false;keys.ArrowRight=false;if(G.lane===0)window.__nst='back';if(bus.x+bus.len/2<b0-1){laneTo(0);window.__nst='go'}}
  return}
 window.__nst='go';
 const wf=G.T.gim&&G.T.gim.find(q=>q.type==='works'&&b1>q.x0-25&&b1<q.x0+1);if(wf){const S=gimS(wf);if(S.ph==='stop'){window.__ovr=true;const gap=wf.x0-1.5-b1;keys.ArrowRight=gap>2&&vx<4;keys.ArrowLeft=gap<5&&vx>.5;return}}
 const wz=G.T.gim&&G.T.gim.find(q=>q.type==='works'&&b1>q.x0-3&&b0<q.x1+1);if(wz){window.__ovr=true;keys.ArrowLeft=false;keys.ArrowRight=true;if(b1<wz.x1)laneTo(1);else laneTo(0);return}
 if(PICK.job.pack==='container'&&!G.unloaded&&b1>G.T.len-30){window.__ovr=true;const o=G.craneOff||0;keys.ArrowRight=o>.25;keys.ArrowLeft=o<-.25||(o<1&&vx>1);return}
},60)})();

/* トンネルの迂回路：背の高い車は、入口の区間で奥の迂回路へ入る */
setInterval(()=>{if(typeof G!=="undefined"&&G&&G.car&&mode==="drive"&&typeof byZone==="function"&&byZone()&&G.lane===0)laneUp()},200);
const __laneTo=laneTo;laneTo=k=>{if(G&&G.lane===-1)return;__laneTo(k)};/* 迂回路にいるあいだは、追いこしのレーン変更をしない */

keys.ArrowRight=true;setInterval(()=>{const C=G.car,b=C.C.bed,bedX=C.ch.position.x/100+((b.x0+b.x1)/2-C.ccx),vx=C.ch.velocity.x/100*60;
 const f=(G.T.gim||[]).filter(f=>f.type==='collect').find(f=>{const S=G.gs[gimKey(f)];const n=S&&S.n!==undefined?S.n:(f.n||3);const c=(f.x0+f.x1)/2;return n>0&&c>bedX-3&&c-bedX<35&&G.cargo.filter(q=>!q.lost).length<PICK.n});
 if(!f){keys.ArrowRight=true;keys.ArrowLeft=false;return}const c=(f.x0+f.x1)/2,d=c-bedX;keys.ArrowRight=d>2.5||(d>.8&&vx<.5);keys.ArrowLeft=(d<1.5&&vx>.3)||d<-2},50)

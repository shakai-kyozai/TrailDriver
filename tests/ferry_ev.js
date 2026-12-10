keys.ArrowRight=true;setInterval(()=>{const f=G.FY&&G.FY[0];if(!f)return;const S=ferryState(f),[b0,b1]=carEnds(),vx=G.car.ch.velocity.x/100*60;
 if(G.ride){keys.ArrowRight=false;keys.ArrowLeft=false;return}
 if(b1<f.rv.x0+1){ if(S.st==='near'&&S.t>3){keys.ArrowRight=true;keys.ArrowLeft=false}else{const gap=f.rv.x0-1-b1;keys.ArrowRight=gap>3;keys.ArrowLeft=gap<2&&vx>.3} return}
 if(b0<f.rv.x0+f.L){ if(b1<f.a0+f.L-.6&&S.st==='near'){keys.ArrowRight=b1<f.a0+f.L-2.5;keys.ArrowLeft=vx>.6&&b1>f.a0+f.L-4;return} }
 keys.ArrowRight=true;keys.ArrowLeft=false},50)

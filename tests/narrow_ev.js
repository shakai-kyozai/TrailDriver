toggle('awd');toggle('lock');keys.ArrowRight=true;window.__st='go';setInterval(()=>{const f=G.T.gim.find(f=>f.type==='narrow');const [b0,b1]=carEnds(),vx=G.car.ch.velocity.x/100*60,bus=G.lo.find(o=>o.nb);
 if(window.__st==='go'){keys.ArrowRight=true;keys.ArrowLeft=false;if(bus&&bus.x>b1&&bus.x-bus.len/2-b1<16&&G.lz<.5){window.__st='back'}}
 else if(window.__st==='back'){const bay=[...(f.bays||[])].reverse().find(([a,b])=>a<b1);if(!bay){keys.ArrowLeft=true;return}const [a,b]=bay;keys.ArrowRight=false;if(b1>b-.5||vx>.3){keys.ArrowLeft=true}else{keys.ArrowLeft=false;if(Math.abs(vx)<.3){laneTo(1);window.__st='wait'}}}
 else if(window.__st==='wait'){keys.ArrowLeft=false;keys.ArrowRight=false;if(G.lane===0&&bus&&bus.x+bus.len/2>b0-1){const bay=[...(f.bays||[])].reverse().find(([a,b])=>a<b1);if(bay&&b1>bay[1]-.3)keys.ArrowLeft=true;else laneTo(1)}if(!bus||bus.x+bus.len/2<b0-1){laneTo(0);window.__st='go2'}}
 else{keys.ArrowRight=true;keys.ArrowLeft=false}
 console.log('LOG '+window.__st+' x '+((b0+b1)/2).toFixed(1)+' bus '+(bus?bus.x.toFixed(1):'-')+' lz '+G.lz.toFixed(2))},300)

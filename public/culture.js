// Country pages: an interactive hero scene, a "local" section, heading icons and a light cursor trail.
// Loaded by boot.js only on /dubai, /singapore, /malaysia and /thailand.
(()=>{
const R=(a,b)=>a+Math.random()*(b-a),cl=(v,a,b)=>Math.max(a,Math.min(b,v)),TAU=Math.PI*2;
const mix=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t));
const rgb=(c,a=1)=>`rgba(${c[0]},${c[1]},${c[2]},${a})`;
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;

// one glow sprite reused by fireflies, lanterns and sparks
function glow(col,size=64){const c=document.createElement('canvas');c.width=c.height=size;const x=c.getContext('2d'),g=x.createRadialGradient(size/2,size/2,0,size/2,size/2,size/2);
 g.addColorStop(0,rgb(col,1));g.addColorStop(.25,rgb(col,.55));g.addColorStop(1,rgb(col,0));x.fillStyle=g;x.fillRect(0,0,size,size);return c}

// windows for a block of towers (kept between frames so they don't flicker)
function windows(n){return Array.from({length:n},()=>Math.random())}

/* ---------- shared stage ---------- */
function stage(hero,S){
 const c=document.createElement('canvas');c.className='scene';c.setAttribute('aria-hidden','true');hero.prepend(c);
 const x=c.getContext('2d');S.cv=c;const st={W:0,H:0,t:0,px:-999,py:-999,on:0,mx:.5,tx:.5,down:0};let dpr=1,last=performance.now(),until=0,vis=true;
 const size=()=>{dpr=Math.min(devicePixelRatio||1,2);st.W=hero.clientWidth;st.H=hero.clientHeight;c.width=st.W*dpr;c.height=st.H*dpr;x.setTransform(dpr,0,0,dpr,0,0);S.init&&S.init(st);st.dpr=dpr};
 size();addEventListener('resize',()=>{clearTimeout(st.rz);st.rz=setTimeout(size,150)});
 const pos=e=>{const r=c.getBoundingClientRect();st.px=e.clientX-r.left;st.py=e.clientY-r.top;st.tx=st.px/st.W;st.on=1;until=performance.now()+4000};
 hero.addEventListener('pointermove',e=>{pos(e);if(st.down&&S.drag)S.drag(st)});
 hero.addEventListener('pointerleave',()=>{st.on=0;st.down=0});
 hero.addEventListener('pointerdown',e=>{if(e.target.closest('a,button'))return;pos(e);st.down=1;S.tap&&S.tap(st);S.drag&&S.drag(st);hint()});
 addEventListener('pointerup',()=>st.down=0);
 new IntersectionObserver(es=>{vis=es[0].isIntersecting}).observe(hero);
 const h=hero.querySelector('.ctl');let hinted=0;function hint(){if(h&&!hinted){hinted=1;h.classList.add('used')}}
 (function f(now){requestAnimationFrame(f);const dt=Math.min(.05,(now-last)/1000);last=now;
  if(vis&&(!reduce||now<until||!st.t)){st.t+=dt;st.mx+=(st.tx-st.mx)*.04;x.clearRect(0,0,st.W,st.H);try{S.draw(x,st,dt)}catch(e){if(!st.err){st.err=1;console.error(e)}}}})(last);
 return {c,x,st};
}

// mirror what is above the waterline into the water, with a gentle wave
function reflect(x,c,st,hz,alpha,tint){const d=st.dpr,W=st.W,h=st.H-hz,sh=Math.min(hz,h*1.15),k=.5;
 const o=reflect.o||(reflect.o=document.createElement('canvas')),ox=o.getContext('2d');const ow=Math.ceil(W*k),oh=Math.ceil(sh*k);if(o.width!==ow||o.height!==oh){o.width=ow;o.height=oh}
 ox.setTransform(1,0,0,-1,0,oh);ox.drawImage(c,0,(hz-sh)*d,W*d,sh*d,0,0,ow,oh);
 x.save();x.globalAlpha=alpha;for(let y=0;y<h;y+=6){const off=Math.sin(st.t*2+y*.08)*(1+y*.04);x.drawImage(o,0,(y/1.15)*k,ow,6/1.15*k,off,hz+y,W,6)}
 x.restore();x.fillStyle=tint;x.fillRect(0,hz,W,h)}

/* ---------- DUBAI: desert at golden hour. Drag to move the sun ---------- */
const dubai={
 init(st){const {W,H}=st;this.hz=H*(W<700?.5:.62);this.s=Math.min(W/1400,H/820)*1.05+.25;this.sunT=this.sunT??.42;
  this.sand=Array.from({length:W<700?70:150},()=>({x:R(0,W),y:R(this.hz,H),v:R(20,60),a:R(.2,.7),r:R(.6,1.8)}));
  this.stars=Array.from({length:120},()=>({x:R(0,W),y:R(0,this.hz*.9),r:R(.4,1.4),p:R(0,TAU)}));
  this.towers=[];const s=this.s;let px=W*(W<700?.25:.5);while(px<W*1.02){const w=R(22,46)*s,h=R(60,190)*s;this.towers.push({x:px,w,h,win:windows(40)});px+=w+R(4,14)*s}
  this.camels=[0,1,2].map(i=>({x:W*(W<700?.5:.62)-i*60*s,ph:i*1.3}))},
 drag(st){this.sunT=cl((st.px/st.W-.12)/.76,0,1)},
 dune(i,xx,st){const {W,H}=st,hz=this.hz,base=[hz+12,hz+(H-hz)*.38,hz+(H-hz)*.7][i],amp=[16,28,34][i],par=(st.mx-.5)*[10,24,46][i];
  return base+Math.sin((xx+par)*[.004,.0032,.0026][i]+i*2)*amp+Math.sin((xx+par)*[.011,.008,.006][i]+i)*amp*.35},
 draw(x,st,dt){const {W,H}=st,hz=this.hz,s=this.s,t=this.sunT;
  const night=cl((t-.62)/.3,0,1),gold=1-Math.abs(t-.6)/.35;
  const top=t<.6?mix([96,150,200],[58,70,118],t/.6):mix([58,70,118],[8,12,32],(t-.6)/.4);
  const low=t<.6?mix([236,214,180],[248,168,96],t/.6):mix([248,168,96],[44,36,66],(t-.6)/.4);
  let g=x.createLinearGradient(0,0,0,hz);g.addColorStop(0,rgb(top));g.addColorStop(1,rgb(low));x.fillStyle=g;x.fillRect(0,0,W,hz+40);
  if(night>0)for(const p of this.stars){x.fillStyle=`rgba(255,246,225,${night*(.5+.5*Math.sin(st.t*1.5+p.p))})`;x.fillRect(p.x,p.y,p.r,p.r)}
  // sun / moon on an arc
  const sx=W*(.12+.76*t),sy=hz-(hz*.78)*Math.sin(Math.PI*cl(1-t*.92,0,1)*.55+.15)+night*hz*.5,sr=46*s;
  x.drawImage(this.sg||(this.sg=glow([255,214,150],256)),sx-sr*4,sy-sr*4,sr*8,sr*8);
  x.fillStyle=rgb(mix([255,246,220],[255,196,120],cl(gold,0,1)));x.beginPath();x.arc(sx,sy,sr,0,TAU);x.fill();
  if(st.on&&!this.drug){x.strokeStyle='rgba(255,255,255,.5)';x.setLineDash([4,6]);x.beginPath();x.arc(sx,sy,sr+12+Math.sin(st.t*3)*3,0,TAU);x.stroke();x.setLineDash([])}
  // skyline: towers, Burj Khalifa, Burj Al Arab, Museum of the Future
  const sil=rgb(mix(mix([150,130,130],[96,70,80],cl(t/.6,0,1)),[18,18,38],night));x.fillStyle=sil;
  for(const b of this.towers){x.fillRect(b.x,hz-b.h,b.w,b.h+20);
   if(night>.05){x.fillStyle=`rgba(255,214,140,${night*.85})`;let k=0;for(let yy=hz-b.h+8*s;yy<hz-6;yy+=11*s)for(let xx=b.x+5*s;xx<b.x+b.w-6*s;xx+=9*s){if(b.win[k++%40]>.55)x.fillRect(xx,yy,3*s,4*s)}x.fillStyle=sil}}
  const bk=W*(W<700?.55:.7),bh=Math.min(hz*.86,560*s);x.beginPath();x.moveTo(bk-46*s,hz+20);
  [[-46,.0],[-40,.22],[-32,.22],[-30,.42],[-22,.42],[-20,.6],[-13,.6],[-11,.75],[-6,.75],[-4,.88],[-1.5,.88],[0,1]].forEach(([dx,f])=>x.lineTo(bk+dx*s,hz-bh*f));
  [[1.5,.88],[4,.88],[6,.78],[11,.78],[13,.64],[20,.64],[22,.48],[30,.48],[32,.3],[40,.3],[46,.0]].forEach(([dx,f])=>x.lineTo(bk+dx*s,hz-bh*f));x.lineTo(bk+46*s,hz+20);x.fill();
  if(night>.05){x.fillStyle=`rgba(255,240,210,${night})`;for(let f=.05;f<.86;f+=.035)x.fillRect(bk-2*s,hz-bh*f,4*s,1.6*s);
   x.fillStyle=`rgba(255,80,80,${(Math.sin(st.t*4)>.2)*night})`;x.beginPath();x.arc(bk,hz-bh-2,2.5,0,TAU);x.fill();x.fillStyle=sil}
  const ba=W*.88;x.beginPath();x.moveTo(ba-30*s,hz+10);x.lineTo(ba-30*s,hz-210*s);x.quadraticCurveTo(ba+40*s,hz-150*s,ba+44*s,hz+10);x.fill();
  x.fillRect(ba-36*s,hz-232*s,4*s,240*s);
  const mf=W*(W<700?.32:.56);x.save();x.translate(mf,hz-44*s);x.scale(1,.8);x.beginPath();x.ellipse(0,0,46*s,40*s,0,0,TAU);x.ellipse(-4*s,0,26*s,20*s,0,0,TAU,true);x.fill('evenodd');x.restore();
  // dunes
  const dc=[[0,[226,186,128]],[1,[208,150,92]],[2,[178,112,70]]];
  dc.forEach(([i,col],k)=>{const c=mix(mix(col,mix(col,[255,150,80],.25),cl(gold,0,1)),[34+k*4,28,46],night*.9);
   x.fillStyle=rgb(c);x.beginPath();x.moveTo(0,H);for(let xx=0;xx<=W+10;xx+=10)x.lineTo(xx,this.dune(i,xx,st));x.lineTo(W,H);x.fill();
   // camels walk along the middle ridge
   if(i===1){for(const m of this.camels){m.x+=dt*14*s;if(m.x>W+80*s)m.x=-80*s;this.camel(x,m.x,this.dune(1,m.x,st),s*.9,st.t+m.ph,rgb(mix([70,44,36],[14,12,26],night)))}}
  });
  // blowing sand; the pointer pushes it away
  x.fillStyle=`rgba(255,236,200,1)`;for(const p of this.sand){p.x+=p.v*dt;if(p.x>W)p.x=0;
   if(st.on){const dx=p.x-st.px,dy=p.y-st.py,d=dx*dx+dy*dy;if(d<9000){p.x+=dx*.06;p.y+=dy*.06}}
   p.y+=Math.sin(st.t*2+p.x*.02)*.2;if(p.y<hz-20||p.y>H)p.y=R(hz,H);
   x.globalAlpha=p.a*(1-night*.6);x.fillRect(p.x,p.y,p.r*2,p.r)}x.globalAlpha=1},
 camel(x,cx,cy,s,t,col){x.save();x.translate(cx,cy-30*s);x.fillStyle=col;x.strokeStyle=col;x.lineWidth=3.2*s;x.lineCap='round';
  const sw=Math.sin(t*5)*5*s;[[-12,sw],[-6,-sw],[10,-sw],[15,sw]].forEach(([lx,o])=>{x.beginPath();x.moveTo(lx*s,4*s);x.lineTo(lx*s+o,30*s);x.stroke()});
  x.beginPath();x.ellipse(0,0,20*s,9*s,0,0,TAU);x.fill();x.beginPath();x.ellipse(-2*s,-8*s,10*s,8*s,0,Math.PI,TAU);x.fill();
  x.lineWidth=4.5*s;x.beginPath();x.moveTo(17*s,-2*s);x.quadraticCurveTo(26*s,-4*s,27*s,-18*s);x.stroke();
  x.beginPath();x.ellipse(31*s,-19*s,6*s,3.4*s,.2,0,TAU);x.fill();x.restore()}
};

/* ---------- SINGAPORE: Marina Bay at night. Tap for the light show ---------- */
const singapore={
 init(st){const {W,H}=st;this.hz=H*(W<700?.46:.7);this.s=Math.min(W/1400,H/820)*1.05+.2;const s=this.s;
  this.cbd=[];let px=-10;while(px<W*.5){const w=R(26,58)*s,h=R(90,300)*s*(1-px/W*.6);this.cbd.push({x:px,w,h,win:windows(60),sl:Math.random()<.3});px+=w+R(2,8)*s}
  this.stars=Array.from({length:90},()=>({x:R(0,W),y:R(0,this.hz*.7),r:R(.4,1.3),p:R(0,TAU)}));
  this.fw=this.fw||[];this.show=this.show??2.5;this.trees=[.5,.535,.565,.6,.52].map((f,i)=>({x:W*(W<700?f-.08:f),h:[120,165,135,105,90][i]*s,hue:i*70}))},
 tap(st){this.show=st.t+6;this.burst(st.px,Math.min(st.py,this.hz-40))},
 burst(bx,by){const cols=[[255,90,100],[255,255,255],[255,200,120],[120,200,255]],c=cols[Math.random()*4|0];
  for(let i=0;i<70;i++){const a=R(0,TAU),v=R(40,180);this.fw.push({x:bx,y:by,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:1,c})}},
 draw(x,st,dt){const {W,H}=st,hz=this.hz,s=this.s;
  let g=x.createLinearGradient(0,0,0,hz);g.addColorStop(0,'#070b1d');g.addColorStop(.7,'#1a1d3e');g.addColorStop(1,'#46305a');x.fillStyle=g;x.fillRect(0,0,W,hz);
  for(const p of this.stars){x.fillStyle=`rgba(255,255,255,${.25+.35*Math.sin(st.t+p.p)})`;x.fillRect(p.x,p.y,p.r,p.r)}
  const on=st.t<this.show;
  // lasers from the top of Marina Bay Sands
  const mb=W*(W<700?.7:.66),top=hz-250*s;
  if(on){x.save();x.globalCompositeOperation='lighter';for(let i=0;i<6;i++){const a=-Math.PI/2+Math.sin(st.t*1.3+i)*1.1,col=[[60,255,160],[90,170,255],[255,90,140]][i%3];
    x.strokeStyle=rgb(col,.35);x.lineWidth=2;x.beginPath();x.moveTo(mb-60*s+i*24*s,top-14*s);x.lineTo(mb-60*s+i*24*s+Math.cos(a)*W,top+Math.sin(a)*W);x.stroke()}x.restore()}
  // CBD towers with lit windows
  for(const b of this.cbd){x.fillStyle='#141831';x.beginPath();x.moveTo(b.x,hz);x.lineTo(b.x,hz-b.h+(b.sl?14*s:0));x.lineTo(b.x+b.w,hz-b.h);x.lineTo(b.x+b.w,hz);x.fill();
   let k=0;for(let yy=hz-b.h+16*s;yy<hz-6;yy+=9*s)for(let xx=b.x+4*s;xx<b.x+b.w-5*s;xx+=7*s){const v=b.win[k++%60];if(v>.45){x.fillStyle=v>.9?'rgba(255,120,130,.9)':`rgba(255,${210+v*40|0},${150+v*80|0},${.35+v*.5})`;x.fillRect(xx,yy,3*s,3.5*s)}}}
  // Marina Bay Sands: three towers and the SkyPark
  x.fillStyle='#1b2142';for(let i=0;i<3;i++){const bx=mb-90*s+i*70*s;x.beginPath();x.moveTo(bx,hz);x.lineTo(bx+8*s,top);x.lineTo(bx+34*s,top);x.lineTo(bx+40*s,hz);x.fill();
   x.fillStyle='rgba(255,226,170,.55)';for(let yy=top+10*s;yy<hz-6;yy+=8*s)x.fillRect(bx+12*s,yy,18*s,1.2*s);x.fillStyle='#1b2142'}
  x.beginPath();x.moveTo(mb-104*s,top-8*s);x.lineTo(mb+96*s,top-8*s);x.quadraticCurveTo(mb+124*s,top-6*s,mb+130*s,top-14*s);x.lineTo(mb+120*s,top+2*s);x.lineTo(mb-104*s,top+2*s);x.fill();
  // Singapore Flyer
  const fx=W*(W<700?.12:.86),fy=hz-140*s,fr=112*s;x.strokeStyle='#5a6aa0';x.lineWidth=2*s;x.beginPath();x.arc(fx,fy,fr,0,TAU);x.stroke();
  x.lineWidth=1;for(let i=0;i<28;i++){const a=i/28*TAU+st.t*.06;x.beginPath();x.moveTo(fx,fy);x.lineTo(fx+Math.cos(a)*fr,fy+Math.sin(a)*fr);x.stroke();
   x.fillStyle=`hsl(${(i*13+st.t*40)%360},80%,72%)`;x.beginPath();x.arc(fx+Math.cos(a)*fr,fy+Math.sin(a)*fr,3.2*s,0,TAU);x.fill()}
  x.lineWidth=4*s;x.beginPath();x.moveTo(fx-40*s,hz);x.lineTo(fx,fy);x.lineTo(fx+40*s,hz);x.stroke();
  // Supertrees glow; brighter near the pointer
  for(const tr of this.trees){const near=st.on?cl(1-Math.abs(st.px-tr.x)/160,0,1):0,hu=(tr.hue+st.t*30)%360;
   x.fillStyle='#232a50';x.beginPath();x.moveTo(tr.x-5*s,hz);x.lineTo(tr.x-3*s,hz-tr.h*.6);x.lineTo(tr.x-26*s,hz-tr.h);x.lineTo(tr.x+26*s,hz-tr.h);x.lineTo(tr.x+3*s,hz-tr.h*.6);x.lineTo(tr.x+5*s,hz);x.fill();
   x.save();x.globalCompositeOperation='lighter';x.strokeStyle=`hsla(${hu},90%,65%,${.55+near*.45})`;x.lineWidth=2;
   for(let k=0;k<7;k++){const ox=(k-3)*8*s;x.beginPath();x.moveTo(tr.x+ox*.2,hz-tr.h*.62);x.lineTo(tr.x+ox,hz-tr.h);x.stroke()}
   x.fillStyle=`hsla(${hu},90%,70%,${.5+near*.5})`;x.beginPath();x.ellipse(tr.x,hz-tr.h,27*s,5*s,0,0,TAU);x.fill();
   if(near>0)x.drawImage(this.gl||(this.gl=glow([255,140,220],128)),tr.x-60*s,hz-tr.h-60*s,120*s,120*s);x.restore()}
  // fireworks
  if(on&&Math.random()<dt*.9)this.burst(R(W*.1,W*.9),R(hz*.15,hz*.5));
  x.save();x.globalCompositeOperation='lighter';this.fw=this.fw.filter(p=>{p.vy+=50*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.985;p.vy*=.985;p.l-=dt*.6;
   if(p.l<=0)return false;x.fillStyle=rgb(p.c,p.l);x.fillRect(p.x,p.y,2.2,2.2);return true});x.restore();
  reflect(x,this.cv,st,hz,.42,'rgba(8,12,34,.45)');
  x.strokeStyle='rgba(255,220,180,.25)';for(let i=0;i<14;i++){const yy=hz+10+i*(H-hz)/14,ww=R(20,90);x.beginPath();x.moveTo(mb-ww+Math.sin(st.t+i)*20,yy);x.lineTo(mb+ww+Math.sin(st.t+i)*20,yy);x.stroke()}}
};

/* ---------- MALAYSIA: KL skyline from the rainforest. Fireflies follow you, tap to bloom a bunga raya ---------- */
const malaysia={
 init(st){const {W,H}=st;this.hz=H*(W<700?.52:.72);this.s=Math.min(W/1400,H/820)*1.05+.2;
  this.ff=Array.from({length:W<700?70:140},()=>({x:R(0,W),y:R(H*.2,H),vx:0,vy:0,p:R(0,TAU)}));this.bl=this.bl||[];
  this.hills=[0,1,2].map(i=>Array.from({length:40},()=>R(.6,1)))},
 tap(st){this.bl.push({x:st.px,y:st.py,t:0,r:R(0,TAU)});for(const f of this.ff){const dx=f.x-st.px,dy=f.y-st.py,d=Math.hypot(dx,dy)+1;if(d<200){f.vx+=dx/d*120;f.vy+=dy/d*120}}},
 draw(x,st,dt){const {W,H}=st,hz=this.hz,s=this.s;
  let g=x.createLinearGradient(0,0,0,hz);g.addColorStop(0,'#061a1e');g.addColorStop(.6,'#0f3a3a');g.addColorStop(1,'#d08a4e');x.fillStyle=g;x.fillRect(0,0,W,hz+5);
  // crescent moon
  const mx=W*(W<700?.88:.7),my=H*.13;x.fillStyle='#f6ead0';x.beginPath();x.arc(mx,my,30*s,0,TAU);x.fill();x.fillStyle='#0a2629';x.beginPath();x.arc(mx+12*s,my-6*s,27*s,0,TAU);x.fill();
  // KL Tower
  const kt=W*(W<700?.86:.92),kb=hz;x.fillStyle='#19323a';x.fillRect(kt-6*s,kb-300*s,12*s,300*s);x.beginPath();x.ellipse(kt,kb-300*s,30*s,18*s,0,0,TAU);x.fill();
  x.fillRect(kt-1.5*s,kb-390*s,3*s,90*s);x.fillStyle='rgba(255,220,150,.8)';x.fillRect(kt-28*s,kb-302*s,56*s,3*s);
  x.fillStyle=`rgba(255,70,70,${Math.sin(st.t*3)>0?1:.2})`;x.beginPath();x.arc(kt,kb-392*s,3,0,TAU);x.fill();
  // Petronas Twin Towers
  const pt=W*(W<700?.6:.8);for(const side of[-1,1]){const cx=pt+side*58*s;this.petronas(x,cx,hz,s,st)}
  x.fillStyle='#b9c8d4';x.fillRect(pt-46*s,hz-235*s,92*s,7*s);x.strokeStyle='#9fb1bf';x.lineWidth=2*s;x.beginPath();x.moveTo(pt-20*s,hz-200*s);x.lineTo(pt,hz-232*s);x.lineTo(pt+20*s,hz-200*s);x.stroke();
  // rainforest hills
  ['#123c33','#0c2e27','#071f1a'].forEach((c,i)=>{x.fillStyle=c;x.beginPath();x.moveTo(0,H);const par=(st.mx-.5)*(i+1)*14,b=hz+i*(H-hz)*.28;
   for(let k=0;k<=40;k++){const xx=k/40*W;x.lineTo(xx,b-this.hills[i][k%40]*30*s-Math.sin(k*.9+i+par*.02)*10*s)}x.lineTo(W,H);x.fill()});
  // big leaves at the edges, swaying
  this.leaf(x,-20,H*.92,s*2.2,-.9+Math.sin(st.t*.8)*.05);this.leaf(x,40*s,H+10,s*1.8,-.5+Math.sin(st.t*.7+1)*.05);
  this.leaf(x,W+20,H*.9,s*2.1,Math.PI+.85+Math.sin(st.t*.9)*.05);this.leaf(x,W-60*s,H+20,s*1.6,Math.PI+.45+Math.sin(st.t*.6+2)*.05);
  // wau bulan kite drifting
  const kx=W*(.13+.05*Math.sin(st.t*.15))+(st.mx-.5)*60,ky=H*(W<700?.16:.3)+Math.sin(st.t*.7)*12;this.wau(x,kx,ky,s*1.1,Math.sin(st.t*.9)*.12);
  x.strokeStyle='rgba(255,240,210,.35)';x.lineWidth=1;x.beginPath();x.moveTo(kx,ky+40*s);x.quadraticCurveTo(kx+40,H*.6,kx+120,H);x.stroke();
  // fireflies
  const sp=this.sp||(this.sp=glow([220,255,140],48));x.save();x.globalCompositeOperation='lighter';
  for(const f of this.ff){f.p+=dt;f.vx+=Math.cos(f.p*1.3+f.y*.01)*14*dt;f.vy+=Math.sin(f.p*1.1+f.x*.01)*14*dt;
   if(st.on){const dx=st.px-f.x,dy=st.py-f.y,d=Math.hypot(dx,dy)+1;if(d<260){f.vx+=dx/d*60*dt*(1-d/260)*4;f.vy+=dy/d*60*dt*(1-d/260)*4}}
   f.vx*=.97;f.vy*=.97;f.x+=f.vx*dt;f.y+=f.vy*dt;if(f.x<-20)f.x=W+20;if(f.x>W+20)f.x=-20;if(f.y<H*.1)f.vy+=4;if(f.y>H)f.vy-=6;
   const a=.4+.6*Math.max(0,Math.sin(f.p*2.4));x.globalAlpha=a;x.drawImage(sp,f.x-12,f.y-12,24,24)}x.restore();
  // hibiscus (bunga raya) blooms where you tap
  this.bl=this.bl.filter(b=>{b.t+=dt;if(b.t>3.2)return false;const k=Math.min(1,b.t/.6),a=b.t>2.2?1-(b.t-2.2):1;x.save();x.globalAlpha=a;x.translate(b.x,b.y);x.rotate(b.r+b.t*.2);
   for(let i=0;i<5;i++){x.rotate(TAU/5);x.fillStyle='#d4202f';x.beginPath();x.ellipse(0,-20*k,13*k,21*k,0,0,TAU);x.fill();x.strokeStyle='rgba(120,0,20,.5)';x.beginPath();x.moveTo(0,0);x.lineTo(0,-34*k);x.stroke()}
   x.fillStyle='#ffd34d';x.beginPath();x.arc(0,0,4*k,0,TAU);x.fill();x.strokeStyle='#ffd34d';x.lineWidth=2;x.beginPath();x.moveTo(0,0);x.lineTo(14*k,-22*k);x.stroke();x.restore();return true})},
 petronas(x,cx,hz,s,st){const tiers=[[30,0],[27,.35],[23,.55],[19,.68],[15,.78],[10,.86],[6,.92]],H=330*s;
  const gr=x.createLinearGradient(cx-30*s,0,cx+30*s,0);gr.addColorStop(0,'#5c7180');gr.addColorStop(.5,'#c9d6df');gr.addColorStop(1,'#4a5d6b');x.fillStyle=gr;
  tiers.forEach(([w,f],i)=>{const nf=tiers[i+1]?tiers[i+1][1]:.95;x.fillRect(cx-w*s,hz-H*nf,w*2*s,H*(nf-f)+1)});
  x.fillRect(cx-1.2*s,hz-H*1.18,2.4*s,H*.24);
  x.fillStyle='rgba(255,236,190,.6)';for(let f=.05;f<.9;f+=.03){const w=f<.35?26:f<.55?23:f<.68?19:f<.78?15:10;x.fillRect(cx-w*s,hz-H*f,w*2*s,1.1*s)}},
 leaf(x,bx,by,s,rot){x.save();x.translate(bx,by);x.rotate(rot);x.fillStyle='#04140f';x.beginPath();x.moveTo(0,0);x.quadraticCurveTo(60*s,-60*s,170*s,-10*s);x.quadraticCurveTo(70*s,30*s,0,0);x.fill();
  x.strokeStyle='#0b2a20';x.lineWidth=1.5;x.beginPath();x.moveTo(0,0);x.quadraticCurveTo(80*s,-20*s,168*s,-10*s);x.stroke();x.restore()},
 wau(x,cx,cy,s,r){x.save();x.translate(cx,cy);x.rotate(r);x.fillStyle='#e8b23a';x.strokeStyle='#7a1d1d';x.lineWidth=1.5;
  x.beginPath();x.moveTo(0,-34*s);x.quadraticCurveTo(10*s,-22*s,4*s,-12*s);x.quadraticCurveTo(48*s,-14*s,52*s,4*s);x.quadraticCurveTo(26*s,0,6*s,8*s);x.lineTo(4*s,20*s);
  x.quadraticCurveTo(30*s,22*s,34*s,40*s);x.quadraticCurveTo(14*s,30*s,0,32*s);x.quadraticCurveTo(-14*s,30*s,-34*s,40*s);x.quadraticCurveTo(-30*s,22*s,-4*s,20*s);x.lineTo(-6*s,8*s);
  x.quadraticCurveTo(-26*s,0,-52*s,4*s);x.quadraticCurveTo(-48*s,-14*s,-4*s,-12*s);x.quadraticCurveTo(-10*s,-22*s,0,-34*s);x.fill();x.stroke();
  x.fillStyle='#b8282e';x.beginPath();x.arc(0,-2*s,5*s,0,TAU);x.fill();x.restore()}
};

/* ---------- THAILAND: Yi Peng lanterns over the temple river. Tap to release a lantern ---------- */
const thailand={
 init(st){const {W,H}=st;this.hz=H*(W<700?.48:.7);this.s=Math.min(W/1400,H/820)*1.05+.2;
  this.ln=this.ln||Array.from({length:W<700?10:18},()=>this.lantern(R(0,W),R(H*.05,this.hz),R(.35,.9)));
  this.kr=Array.from({length:5},(_,i)=>({x:R(0,W),y:this.hz+R(.25,.85)*(H-this.hz),v:R(6,14)}));
  this.stars=Array.from({length:100},()=>({x:R(0,W),y:R(0,this.hz*.8),r:R(.4,1.3),p:R(0,TAU)}));this.next=0},
 lantern(x,y,z){return {x,y,z,p:R(0,TAU),v:R(14,30)}},
 tap(st){for(let i=0;i<3;i++)this.ln.push(this.lantern(st.px+R(-30,30),st.py+R(-10,20),R(.8,1.1)))},
 draw(x,st,dt){const {W,H}=st,hz=this.hz,s=this.s;
  let g=x.createLinearGradient(0,0,0,hz);g.addColorStop(0,'#0e0a26');g.addColorStop(.6,'#3d1638');g.addColorStop(1,'#b0563a');x.fillStyle=g;x.fillRect(0,0,W,hz+4);
  for(const p of this.stars){x.fillStyle=`rgba(255,240,220,${.3+.3*Math.sin(st.t*1.2+p.p)})`;x.fillRect(p.x,p.y,p.r,p.r)}
  x.drawImage(this.mg||(this.mg=glow([255,230,190],200)),W*.2-90*s,H*.18-90*s,180*s,180*s);x.fillStyle='#fff1d8';x.beginPath();x.arc(W*.2,H*.18,26*s,0,TAU);x.fill();
  // temple: Wat Arun style prangs plus a tiered roof
  const tc=W*(W<700?.62:.68),sil='#1e0d1e',rim='rgba(240,180,90,.55)';
  const prang=(cx,h,w)=>{x.beginPath();x.moveTo(cx-w,hz);const steps=9;for(let i=0;i<=steps;i++){const f=i/steps,ww=w*(1-f*.82)*(1+.06*Math.sin(i*1.7)),yy=hz-h*f*.86;x.lineTo(cx-ww,yy);x.lineTo(cx-ww*.9,yy-h*.04)}
   x.quadraticCurveTo(cx-w*.14,hz-h*.98,cx,hz-h);x.quadraticCurveTo(cx+w*.14,hz-h*.98,cx+w*.18,hz-h*.9);
   for(let i=steps;i>=0;i--){const f=i/steps,ww=w*(1-f*.82)*(1+.06*Math.sin(i*1.7)),yy=hz-h*f*.86;x.lineTo(cx+ww*.9,yy-h*.04);x.lineTo(cx+ww,yy)}x.closePath();
   x.fillStyle=sil;x.fill();x.strokeStyle=rim;x.lineWidth=1.2;x.stroke();x.fillRect(cx-1*s,hz-h*1.12,2*s,h*.14)};
  prang(tc-150*s,190*s,34*s);prang(tc+150*s,190*s,34*s);prang(tc,330*s,62*s);
  const rx=W*(W<700?.16:.3),rw=120*s;x.fillStyle=sil;for(let i=0;i<3;i++){const y=hz-40*s-i*34*s,w=rw-i*30*s;x.beginPath();x.moveTo(rx-w,y+30*s);x.lineTo(rx,y-24*s);x.lineTo(rx+w,y+30*s);x.fill();
   x.strokeStyle=rim;x.lineWidth=1.5;x.beginPath();x.moveTo(rx+w,y+30*s);x.quadraticCurveTo(rx+w+10*s,y+28*s,rx+w+12*s,y+14*s);x.moveTo(rx-w,y+30*s);x.quadraticCurveTo(rx-w-10*s,y+28*s,rx-w-12*s,y+14*s);x.stroke()}
  x.fillRect(rx-rw*.8,hz-40*s,rw*1.6,44*s);x.fillRect(rx-1,hz-150*s,2,50*s);
  x.fillStyle='#160a17';x.fillRect(0,hz-6,W,10);
  reflect(x,this.cv,st,hz,.4,'rgba(30,10,30,.4)');
  // krathongs on the river
  for(const k of this.kr){k.x+=k.v*dt;if(k.x>W+40)k.x=-40;const yy=k.y+Math.sin(st.t*2+k.x*.03)*2;x.drawImage(this.lg||(this.lg=glow([255,190,90],128)),k.x-40,yy-48,80,80);
   x.fillStyle='#2f6b3a';x.beginPath();x.ellipse(k.x,yy,20,6,0,0,TAU);x.fill();x.fillStyle='#e3a3b8';for(let i=-2;i<=2;i++){x.beginPath();x.ellipse(k.x+i*6,yy-5,4,7,i*.3,0,TAU);x.fill()}
   x.fillStyle='#fff3c0';x.fillRect(k.x-1,yy-16,2,8);x.fillStyle='#ffb347';x.beginPath();x.ellipse(k.x,yy-19+Math.sin(st.t*12+k.x)*.6,2,3.5,0,0,TAU);x.fill()}
  // lanterns rise
  this.next-=dt;if(this.next<0){this.next=R(.9,1.8);this.ln.push(this.lantern(R(0,W),H+20,R(.35,.9)))}
  const gl=this.lg;this.ln=this.ln.filter(l=>{l.p+=dt;l.y-=l.v*dt*l.z;l.x+=Math.sin(l.p*.8)*8*dt+4*dt;if(l.y<-40)return false;
   const z=l.z*s*1.1,fl=.85+.15*Math.sin(l.p*9),a=cl(l.y/(H*.25),0,1);x.globalAlpha=a;x.drawImage(gl,l.x-34*z,l.y-30*z,68*z,68*z);
   const lg=x.createLinearGradient(0,l.y-16*z,0,l.y+14*z);lg.addColorStop(0,`rgba(255,${200*fl|0},120,1)`);lg.addColorStop(1,'rgba(230,90,40,1)');x.fillStyle=lg;
   x.beginPath();x.moveTo(l.x-11*z,l.y-16*z);x.quadraticCurveTo(l.x,l.y-20*z,l.x+11*z,l.y-16*z);x.lineTo(l.x+8*z,l.y+12*z);x.lineTo(l.x-8*z,l.y+12*z);x.closePath();x.fill();
   x.fillStyle='#fff6c8';x.beginPath();x.arc(l.x,l.y+10*z,2.2*z,0,TAU);x.fill();x.globalAlpha=1;return true});
  if(this.ln.length>90)this.ln.splice(0,this.ln.length-90)}
};

const SCENES={dubai,singapore,malaysia,thailand};
const LOCAL={
 dubai:{greet:'Marhaba',script:'مرحبا',hint:'Drag across the sky to move the sun',zone:'Asia/Dubai',city:'Dubai',title:'Hello, Dubai',lead:'A few things about me and the UAE.',
  words:[['Marhaba','Hello'],['Shukran','Thank you'],['Yalla','Let\'s go'],['Inshallah','Hopefully, God willing']],
  ties:['I already work with a US company on a pest control software product, with work trips to Madrid (2025) and the UK (2026).','I\'m used to teams from many countries, and I explain tech in plain English (C1).','I don\'t speak Arabic yet, and I\'m happy to learn the basics.']},
 singapore:{greet:'Hello, Singapore',script:'',hint:'Tap the sky for a light show',zone:'Asia/Singapore',city:'Singapore',title:'Hello, Singapore',lead:'Singapore isn\'t new to me.',
  words:[['Can lah','Sure, no problem'],['Shiok','Really good'],['Makan','Let\'s eat'],['Chope','Save a seat']],
  ties:['Six months at Republic Polytechnic with the Temasek Foundation SCALE programme (2018 to 2019).','The SUTD STEP Aviation Forum (2019) and the SMU Youth Ecosperity Dialogue (2021).','The holding company I work for, Aequitas Holdings, is a Singapore company.']},
 malaysia:{greet:'Selamat datang',script:'',hint:'Move to call the fireflies, tap to bloom a bunga raya',zone:'Asia/Kuala_Lumpur',city:'Kuala Lumpur',title:'Hello, Malaysia',lead:'I\'ve just come back from Malaysia.',
  words:[['Selamat pagi','Good morning'],['Terima kasih','Thank you'],['Jom','Let\'s go'],['Boleh','Can do']],
  ties:['I just spent over two weeks travelling across Malaysia on holiday, and I\'ve been a few times before.','Malaysia shares Singapore\'s time zone, where the holding company I work for is based.','I\'d love to learn more Malay, starting with "boleh".']},
 thailand:{greet:'Sawasdee krub',script:'สวัสดีครับ',hint:'Tap anywhere to release a lantern',zone:'Asia/Bangkok',city:'Bangkok',title:'Sawasdee, Thailand',lead:'Thailand is my second home.',
  words:[['Sawasdee krub','Hello'],['Khop khun krub','Thank you'],['Mai pen rai','No worries'],['Sabai sabai','Easy and relaxed']],
  ties:['I\'ve been here many times. In 2026 alone I came for visits, business and work trips, and holidays.','The AI CEOs Workshop in Bangkok (November 2026).','Earlier: the ASEAN Youth Network Assembly at Thammasat University (2018) and the PTTOR ASEAN Camp (2019).']}
};
const FOOD={"dubai": {"t": "Today's menu: Dubai", "d": [["Starter", "Karak chai", "كرك", "Strong, sweet, served in seconds. Half of Dubai runs on it.", "First-level support", "Fast, strong and ready before you've finished asking. Like karak, I'm best served early."], ["Main", "Shawarma", "شاورما", "Thinly sliced, tightly wrapped, never falls apart.", "Office networks", "Cabling, switches, Wi-Fi and security, layered and wrapped so nothing spills when someone takes a big bite of bandwidth."], ["Main", "Machboos", "مجبوس", "Slow-cooked rice that's worth the wait.", "Project delivery", "Our office move took seven months of slow cooking. Served on time, on budget, nothing burnt."], ["Dessert", "Luqaimat", "لقيمات", "Crispy outside, soft inside, drizzled with date syrup.", "Closing tickets", "The sweetest moment of my day: when someone says \"oh, it works now\"."]]}, "singapore": {"t": "Today's menu: Singapore", "d": [["Main", "Hainanese chicken rice", "海南鸡饭", "Looks simple. Takes years to get right.", "First-level support", "Simple on the plate, hard to perfect. I serve it to 150+ people a day, no queue number needed."], ["Main", "Chilli crab", "辣椒螃蟹", "Messy, loud, and everyone wants seconds.", "The office move", "Three floors, 12+ vendors and some sauce on the shirt. Absolutely worth it."], ["Breakfast", "Kaya toast and kopi", "咖椰吐司", "Two slices, one coffee, zero meetings.", "Morning checks", "Coffee first, then devices, backups and the ticket queue, before anyone notices something broke."], ["Main", "Laksa", "叻沙", "Spicy, creamy, a bit of everything.", "My job description", "IT support, marketing and a smart office, all in one bowl. Somehow it works."]]}, "malaysia": {"t": "Today's menu: Malaysia", "d": [["Main", "Nasi lemak", "Malaysia's favourite", "Breakfast, lunch or dinner. Nobody's judging.", "The help desk", "Windows, macOS, printers, Microsoft 365 and Wi-Fi on one plate, with extra sambal for the urgent ones."], ["Snack", "Roti canai", "Mamak classic", "Stretched thin, flipped high, never torn.", "Wearing many hats", "IT, marketing and creative work, stretched across one role and still in one piece."], ["Drink", "Teh tarik", "The pulled tea", "Poured from cup to cup until it's smooth.", "Troubleshooting", "I pull logs from system to system until the answer comes out smooth, with a little froth on top."], ["Street food", "Satay", "Night market star", "Small sticks. Big queues.", "Quick fixes", "Lots of small fixes, served fast, keep 150+ people happy. Peanut sauce sold separately."]]}, "thailand": {"t": "Today's menu: Thailand", "d": [["Soup", "Tom yum", "ต้มยำ", "Hot, sour, and wakes you right up.", "Monday outages", "Things heat up fast. I stay calm, find the cause and turn the heat back down."], ["Main", "Pad thai", "ผัดไทย", "The crowd-pleaser everyone orders.", "The tools I built", "Ticketing, assets and staff learning, made so people actually want to use them."], ["Salad", "Som tam", "ส้มตำ", "Pounded together until the flavours get along.", "Microsoft 365, Intune and Defender", "Different ingredients, one mortar, everything working together. Spice level: secure."], ["Dessert", "Mango sticky rice", "ข้าวเหนียวมะม่วง", "The sweet ending you always save room for.", "A closed ticket", "Best enjoyed with a happy user, at the end of a long day."]]}};
const ICON={dubai:'<path d="M12 1l3 5.6 5.8-2.4-2.4 5.8L24 13l-5.6 3 2.4 5.8-5.8-2.4L12 25l-3-5.6-5.8 2.4 2.4-5.8L0 13l5.6-3-2.4-5.8L9 6.6z" transform="translate(0 -1)"/>',
 singapore:'<g><ellipse cx="12" cy="5.5" rx="3.6" ry="5.2"/><ellipse cx="12" cy="18.5" rx="3.6" ry="5.2"/><ellipse cx="5.5" cy="12" rx="5.2" ry="3.6"/><ellipse cx="18.5" cy="12" rx="5.2" ry="3.6"/></g><circle cx="12" cy="12" r="2.6" fill="#fff"/>',
 malaysia:'<g>'+[0,72,144,216,288].map(a=>`<ellipse cx="12" cy="6" rx="4.4" ry="6" transform="rotate(${a} 12 12)"/>`).join('')+'</g><circle cx="12" cy="12" r="2" fill="#ffd34d"/>',
 thailand:'<path d="M12 2c3 4 3 9 0 14-3-5-3-10 0-14zM12 16c-4-1-8-4-9-9 4 0 8 3 9 9zm0 0c4-1 8-4 9-9-4 0-8 3-9 9zM2 18h20c-2 3-6 4-10 4S4 21 2 18z"/>'};

window.startCulture=function(key){const S=SCENES[key];if(!S)return;const P=window.PLACE||{},ls=a=>Array.isArray(a)?a.map(s=>String(s).trim()).filter(Boolean):null;
 const L={...LOCAL[key]};if(P.cGreet!=null)L.greet=P.cGreet;if(P.cScript!=null)L.script=P.cScript;if(P.cHint)L.hint=P.cHint;if(P.cTitle)L.title=P.cTitle;if(P.cLead)L.lead=P.cLead;
 if(ls(P.cTies)&&ls(P.cTies).length)L.ties=ls(P.cTies);if(ls(P.cWords)&&ls(P.cWords).length)L.words=ls(P.cWords).map(w=>{const i=w.indexOf('=');return i<0?[w,'']:[w.slice(0,i).trim(),w.slice(i+1).trim()]});
 const FD={...FOOD[key]};if(P.cFoodTitle)FD.t=P.cFoodTitle;if(ls(P.cFood)&&ls(P.cFood).length)FD.d=ls(P.cFood).map(x=>{const p=x.split('|').map(s=>s.trim());return p.length>=6?p:['',p[1]||p[0]||'','',p[2]||'','',p[3]||'']});const hero=document.querySelector('.hero');document.documentElement.classList.add('culture');
 // hero: greeting above the name, and a hint chip
 const cp=hero.querySelector('.copy');const gr=document.createElement('div');gr.className='greet';gr.innerHTML=(L.script?`<span lang="${key==='thailand'?'th':'ar'}">${L.script}</span>`:'')+`<b>${L.greet}</b>`;cp.prepend(gr);
 const ctl=document.createElement('div');ctl.className='ctl';ctl.innerHTML=`<i></i>${L.hint}`;hero.append(ctl);
 const sc=document.createElement('div');sc.className='scrim';hero.prepend(sc);
 const sg=stage(hero,S);S.cv=sg.c;
 // a big, faint country motif drifting behind each section
 const svg=`<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='%23000'>${ICON[key].replace(/"/g,"'").replace(/#/g,'%23')}</svg>`;document.documentElement.style.setProperty('--motif',`url("data:image/svg+xml,${svg}")`);
 // icons before each section heading
 document.querySelectorAll('section.band h2').forEach(h=>{if(h.querySelector('.mi'))return;h.insertAdjacentHTML('afterbegin',`<svg class="mi" viewBox="0 0 24 24" aria-hidden="true">${ICON[key]}</svg>`)});
 // local section after the facts band
 const f=document.querySelector('.facts');if(f&&!document.getElementById('local')){const s=document.createElement('section');s.className='band day local';s.id='local';
  s.innerHTML=`<div class="in"><h2><svg class="mi" viewBox="0 0 24 24" aria-hidden="true">${ICON[key]}</svg>${L.title}</h2><p class="lead">${L.lead}</p><div class="lgrid">
  <div class="lc clock"><small>Time in ${L.city} now</small><b id="lt">--:--</b><span id="lg"></span><div class="dial"><i id="lh"></i><i id="lm"></i><i id="ls"></i></div></div>
  <button type="button" class="lc words"><small>Say it like a local · tap</small><b id="lw"></b><span id="lwm"></span><em id="lwd"></em></button>
  <div class="lc ties"><small>My link to ${key==='dubai'?'the UAE':key[0].toUpperCase()+key.slice(1)}</small><ul>${L.ties.map(t=>`<li>${t}</li>`).join('')}</ul></div></div></div>`;
  f.after(s);
  const F=FD,fs=document.createElement('section');fs.className='band food';fs.id='food';
  fs.innerHTML=`<div class="in"><h2><svg class="mi" viewBox="0 0 24 24" aria-hidden="true">${ICON[key]}</svg>${F.t}</h2><p class="lead">Local favourites, paired with what I do at work. Tap a dish for the chef's note.</p><div class="fgrid">${F.d.map(([c,n,loc,d,pair,w],i)=>`<button type="button" class="dish" style="--i:${i}" aria-pressed="false"><span class="fr"><span class="fh"><small class="crs">${c||'Dish'}</small><i class="no">0${i+1}</i></span><svg class="cloche" viewBox="0 0 64 40" aria-hidden="true"><path d="M6 34h52M10 34a22 22 0 0 1 44 0M32 8v4M28 8h8"/></svg><b>${n}</b>${loc?`<span class="loc">${loc}</span>`:''}<small class="ds">${d}</small><em>Pairs with <u>${pair}</u> <span class="ar">→</span></em></span><span class="bk"><small class="crs">Chef's note</small><b>${pair||n}</b><small class="ds">${w}</small><em>${n}, at work</em></span></button>`).join('')}</div></div>`;
  s.after(fs);fs.querySelectorAll('.dish').forEach(b=>{b.onclick=()=>b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true');
   b.onpointermove=e=>{if(e.pointerType!=='mouse')return;const r=b.getBoundingClientRect();b.style.setProperty('--rx',((e.clientY-r.top)/r.height-.5)*-10+'deg');b.style.setProperty('--ry',((e.clientX-r.left)/r.width-.5)*12+'deg')};b.onpointerleave=()=>{b.style.removeProperty('--rx');b.style.removeProperty('--ry')}});
  let wi=0;const W=()=>{const [a,b]=L.words[wi];s.querySelector('#lw').textContent=a;s.querySelector('#lwm').textContent=b;s.querySelector('#lwd').innerHTML=L.words.map((_,i)=>`<i class="${i===wi?'on':''}"></i>`).join('')};W();
  s.querySelector('.words').onclick=e=>{wi=(wi+1)%L.words.length;const b=e.currentTarget;b.classList.remove('pop');void b.offsetWidth;b.classList.add('pop');W()};
  const tick=()=>{const d=new Date(),o={timeZone:L.zone};const tm=d.toLocaleTimeString('en-GB',{...o,hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:true});const hh=+d.toLocaleString('en-GB',{...o,hour:'numeric',hour12:false}),mm=d.getUTCMinutes(),ss=d.getUTCSeconds();
   s.querySelector('#lt').textContent=tm;s.querySelector('#lg').textContent=hh<12?`Good morning, ${L.city}`:hh<18?`Good afternoon, ${L.city}`:`Good evening, ${L.city}`;
   s.querySelector('#lh').style.transform=`rotate(${(hh%12+mm/60)*30}deg)`;s.querySelector('#lm').style.transform=`rotate(${(mm+ss/60)*6}deg)`;s.querySelector('#ls').style.transform=`rotate(${ss*6}deg)`};tick();setInterval(tick,1000)}
 // headings rise in when scrolled to
 const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in-view');io.unobserve(e.target)}}),{threshold:.3});
 document.querySelectorAll('section.band h2,.local .lc,.food .dish').forEach(e=>io.observe(e));
 // light cursor trail in the country's style (mouse only)
 if(matchMedia('(pointer:fine)').matches&&!reduce){const col={dubai:'#f2c27a',singapore:'#ff5a6e',malaysia:'#d8ff8a',thailand:'#ffb347'}[key];let lt=0;
  addEventListener('pointermove',e=>{const n=performance.now();if(n-lt<40||e.target.closest('.hero'))return;lt=n;const d=document.createElement('i');d.className='trail';d.style.cssText=`left:${e.clientX}px;top:${e.clientY}px;background:${col}`;document.body.append(d);setTimeout(()=>d.remove(),900)})}
};
})();

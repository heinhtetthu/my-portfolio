{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],NS='http://www.w3.org/2000/svg';
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const mk=(p,t,a)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);p.append(e);return e};
let seed=7;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;

// hero: stars, tower windows
for(let i=0;i<70;i++)mk($('#stars'),'circle',{cx:rnd()*1600,cy:rnd()*330,r:.8+rnd()*1.5,fill:'#fff1e2',opacity:.3+rnd()*.6});
$$('.tower').forEach((g,n)=>{
  const [x,y,w,h,sx,sy]=g.dataset.c.split(' ').map(Number),b=g.querySelector('.body'),c=mk(g,'clipPath',{id:'c'+n});
  c.append(b.cloneNode());c.firstChild.removeAttribute('class');c.firstChild.setAttribute('clip-rule',b.getAttribute('fill-rule')==='evenodd'?'evenodd':'nonzero');
  const q=mk(g,'g',{'clip-path':`url(#c${n})`});
  for(let r=0;r<h/(sy+9);r++)for(let k=0;k<w/(sx+7);k++)if(rnd()>.22)mk(q,'rect',{class:'w',x:x+5+k*(sx+7),y:y+8+r*(sy+9),width:sx-3,height:sy-4,fill:rnd()>.8?'#7be3d3':'#f7e2b5',style:`--d:${Math.round((h-r*24)*1.1+rnd()*160)}`});
  g.setAttribute('tabindex',0);g.setAttribute('role','button');g.setAttribute('aria-label',g.dataset.t);g.setAttribute('aria-pressed',false);
  const flip=()=>{const on=g.classList.toggle('lit');g.setAttribute('aria-pressed',on);const left=$$('.tower:not(.lit)').length;
    $('#hint').textContent=!on?g.dataset.t+' is off':left?g.dataset.t+' is on. '+left+' to go':'The whole city is on. Thanks for the help!'};
  g.onclick=flip;g.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();flip()}};
});
setTimeout(()=>$$('.tower')[2].classList.add('lit'),500);$$('.tower')[2].setAttribute('aria-pressed',true);

// scroll: parallax, nightfall, progress
const lay=$$('[data-p]');let mx=0,tick=0;
const paint=()=>{tick=0;const y=scrollY,H=$('.hero').offsetHeight,max=document.documentElement.scrollHeight-innerHeight;
  $('#bar').style.transform=`scaleX(${max?y/max:0})`;$('#nav').classList.toggle('solid',y>60);
  if(y<H&&!calm){const f=y/H;$('#night').style.opacity=Math.min(1,f*1.5);
    lay.forEach(g=>{const p=+g.dataset.p;g.setAttribute('transform',`translate(${(-mx*p*70).toFixed(1)} ${(g.id==='sunG'?y*.45:y*(.4-p)*.5).toFixed(1)})`)})}};
const ask=()=>{if(!tick)tick=requestAnimationFrame(paint)};
addEventListener('scroll',ask,{passive:true});addEventListener('resize',ask);
$('.hero').addEventListener('pointermove',e=>{mx=e.clientX/innerWidth-.5;ask()});paint();

// carousels: scroll-snap track, tabs, arrows and dots
const carousel=(track,tabs,dots,prev,next,names)=>{
  const sl=[...track.children];
  tabs.innerHTML=names.map((n,i)=>`<button type="button" role="tab" aria-selected="${i===0}">${n}</button>`).join('');
  dots.innerHTML=sl.map((_,i)=>`<button type="button" aria-label="Go to ${names[i]}"></button>`).join('');
  const tb=[...tabs.children],db=[...dots.children];let cur=0;
  const go=i=>{i=(i+sl.length)%sl.length;track.scrollTo({left:sl[i].offsetLeft-track.offsetLeft,behavior:calm?'auto':'smooth'})};
  const mark=i=>{cur=i;tb.forEach((b,k)=>b.setAttribute('aria-selected',k===i));db.forEach((b,k)=>b.classList.toggle('on',k===i));sl.forEach((s,k)=>s.classList.toggle('cur',k===i));
    const t=tb[i];if(tabs.scrollWidth>tabs.clientWidth)tabs.scrollTo({left:t.offsetLeft-tabs.offsetLeft-20,behavior:calm?'auto':'smooth'})};
  tb.forEach((b,i)=>b.onclick=()=>go(i));db.forEach((b,i)=>b.onclick=()=>go(i));
  prev.onclick=()=>go(cur-1);next.onclick=()=>go(cur+1);
  let tk=0;track.addEventListener('scroll',()=>{cancelAnimationFrame(tk);tk=requestAnimationFrame(()=>{const i=Math.round(track.scrollLeft/track.clientWidth);if(i!==cur&&sl[i])mark(i)})},{passive:true});
  track.addEventListener('keydown',e=>{if(e.key==='ArrowRight'){e.preventDefault();go(cur+1)}if(e.key==='ArrowLeft'){e.preventDefault();go(cur-1)}});
  mark(0);return go};


carousel($('#prTrack'),$('#prT'),$('#prD'),$('#prP'),$('#prN'),['Support tools','Office move','Cloud ERP','Websites and design','Automations']);

// tickets
const T=[['Outlook won\'t open and I have a meeting in 10 minutes!',['Reinstall Windows','Get them into Outlook on the web, then fix the app','Ask them to wait for a vendor'],1,'Right. Get the person working first, then start Outlook in safe mode and check the add-ins.'],
['New colleague starts Monday and needs a laptop.',['Share an old account for now','Hand over the laptop with no setup','Create the account, enrol the laptop in Intune, test the sign-in'],2,'Right. A correct account and an enrolled device mean a calm first day.'],
['I clicked a link in a strange email and typed my password.',['Reset the password, sign out all sessions, check Defender','Tell them to delete the email','Close the ticket'],0,'Right. Secure the account first, then look for signs of misuse and let the user know what happened.']];
let ti=0;const show=()=>{const b=$('#tk');$('#tp').style.width=ti/T.length*100+'%';
  if(ti===T.length){b.innerHTML='<h4 style="font-size:34px">Queue clear. Nice work!</h4><p>You think like a support person. I do this every day, and I\'d enjoy doing it with your team.</p><div class="row" style="margin-top:20px"><button type="button" id="again" style="background:var(--plum);color:var(--cream)">Play again</button></div>';$('#again').onclick=()=>{ti=0;show()};return}
  const [q,o,a,w]=T[ti];b.innerHTML=`<div class="top"><span>Ticket ${ti+1} of ${T.length}</span><span>Open</span></div><h4>${q}</h4><div class="op">${o.map(x=>`<button type="button">${x}</button>`).join('')}</div><div class="fb"></div>`;
  const bs=[...b.querySelectorAll('.op button')];bs.forEach((x,i)=>x.onclick=()=>{const f=b.querySelector('.fb');if(i!==a){x.classList.add('no');x.disabled=true;f.textContent='Not the best first step. Try another.';return}
    x.classList.add('yes');bs.forEach(z=>z.disabled=true);b.querySelector('.top').lastChild.textContent='Solved';f.innerHTML=w+'<br><button type="button" style="background:var(--teal);color:#fff;margin-top:10px">'+(ti<T.length-1?'Next ticket':'Finish')+'</button>';$('#tp').style.width=(ti+1)/T.length*100+'%';f.querySelector('button').onclick=()=>{ti++;show()}})};show();

// office layers
const D=[[270,142],[450,142],[110,272],[270,272],[490,272],[270,402],[450,402]];
$('#desks').innerHTML=D.map(([x,y])=>`<path d="M${x} ${y-34}h70v6h-6v28h-6v-28h-46v28h-6v-28h-6z" fill="#5a1a3e"/><path d="M${x+20} ${y-62}h32v22h-13v6h-6v-6h-13z" fill="#34102f"/><path d="M${x+23} ${y-59}h26v16h-26z" fill="#e9bd9b"/>`).join('');
$('#wifi').innerHTML=[[360,60],[360,190],[360,310]].map(([x,y],i)=>`<g class="wave" style="animation-delay:${i*.5}s"><path d="M${x-54} ${y-4}a76 76 0 0 1 108 0M${x-34} ${y+14}a48 48 0 0 1 68 0" fill="none" stroke="#b3261e" stroke-width="7" stroke-linecap="round"/></g><circle cx="${x}" cy="${y+30}" r="8" fill="#b3261e"/>`).join('');
$('#cctv').innerHTML=[[586,34],[586,162],[586,292]].map(([x,y])=>`<path class="sweep" d="M${x-14} ${y+12}l-112 46 34 42z" fill="#cf7f78" opacity=".55"/><path d="M${x-20} ${y}h32v16h-32z" fill="#34102f"/><circle cx="${x-16}" cy="${y+8}" r="4" fill="#cf7f78"/>`).join('');
$('#door').innerHTML=[[176,142],[376,272],[176,402]].map(([x,y])=>`<path d="M${x} ${y}v-74h36v74z" fill="#0f8f86"/><rect x="${x-20}" y="${y-50}" width="14" height="20" rx="4" fill="#34102f"/><circle cx="${x-13}" cy="${y-40}" r="4" fill="#7be3d3"/>`).join('');
$('#lay').innerHTML=$$('#office .ly').map((g,i)=>{g.classList.toggle('on',i<2);return `<button type="button" aria-pressed="${i<2}">${g.dataset.l}</button>`}).join('');
$$('#lay button').forEach((b,i)=>b.onclick=()=>b.setAttribute('aria-pressed',$$('#office .ly')[i].classList.toggle('on')));

// erp
const N=20;for(let i=0;i<N;i++){const g=mk($('#us'),'g',{class:'u'});mk(g,'circle',{cx:0,cy:-9,r:7,fill:'#fff1e2'});mk(g,'path',{d:'M-11 13a11 11 0 0 1 22 0z',fill:'#fff1e2'});g.style.transitionDelay=i%5*40+'ms'}
const go=()=>{const v=$('#mv').value/100;$$('#us .u').forEach((g,i)=>{const t=Math.max(0,Math.min(1,(v*(N+2)-i)/3)),c=i%5,r=Math.floor(i/5),ax=78+c*21,ay=100+r*38,bx=458+c*26,by=136+r*23;
  g.style.transform=`translate(${ax+(bx-ax)*t}px,${ay+(by-ay)*t-Math.sin(t*Math.PI)*40}px) scale(${1-t*.15})`;g.querySelectorAll('*').forEach(e=>e.setAttribute('fill',t>.6?'#34102f':'#fff1e2'))})};$('#mv').oninput=go;go();

// website restyle
const cv_=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();const P=[['This site',cv_('--cream')||'#fff1e2',cv_('--plum')||'#34102f',cv_('--coral')||'#cf7f78'],['Marina','#063b4a','#e4fbf7','#7be3d3'],['Desert','#f2c078','#4a2311','#b3261e'],['Ink','#ffffff','#111111','#111111']];
const dress=i=>{const s=$('#site').style;s.setProperty('--b',P[i][1]);s.setProperty('--f',P[i][2]);s.setProperty('--a',P[i][3]);$$('#pal button').slice(0,4).forEach((b,k)=>b.setAttribute('aria-pressed',k===i))};
$('#pal').innerHTML=P.map(p=>`<button type="button">${p[0]}</button>`).join('')+'<button type="button">Flip layout</button>';
$$('#pal button').forEach((b,i)=>b.onclick=()=>i<4?dress(i):$('#pg').classList.toggle('flip'));dress(0);

// automations: pick a workflow, run it, watch each step finish
{
const W=[['Messages',['A customer sends a message','The workflow reads the question','A helpful reply goes out','New leads are passed to the team'],'Customer answered, lead passed on.'],
['Comments',['Someone comments on a post','The workflow checks what they need','A reply goes up under the post','New leads are passed to the team'],'Comment answered, nobody left waiting.'],
['Content',['A topic goes in','A draft post is created','The post gets a date and time','It goes out on schedule'],'Post scheduled.'],
['Network alert',['The office network is checked','A device stops answering','An alert is sent straight away','I start fixing it'],'Alert sent. Time to fix it.']];
let w=0,tm=[];const F=$('#auF'),S=$('#auS'),R=$('#auR');
const pickW=i=>{w=i;tm.forEach(clearTimeout);R.disabled=false;R.textContent='Run it';S.textContent='';$$('#auT button').forEach((b,k)=>b.setAttribute('aria-pressed',k===i));F.innerHTML=W[i][1].map(x=>`<li>${x}</li>`).join('')};
$('#auT').innerHTML=W.map(x=>`<button type="button">${x[0]}</button>`).join('');
$$('#auT button').forEach((b,i)=>b.onclick=()=>pickW(i));
R.onclick=()=>{const li=[...F.children],end=()=>{S.textContent=W[w][2];R.disabled=false;R.textContent='Run it again'};li.forEach(x=>x.classList.remove('ok'));S.textContent='';
  if(calm){li.forEach(x=>x.classList.add('ok'));end();return}
  R.disabled=true;R.textContent='Running';tm=li.map((x,i)=>setTimeout(()=>{x.classList.add('ok');if(i===li.length-1)end()},350+i*700))};
pickW(0);
}

// certificates: filter by topic, year or skill; tap a card to flip it
const CT=[['all','All'],['it','IT and systems'],['ops','DevOps'],['data','Data and code'],['web','Design and web'],['more','Growth']];
const CC={it:'#7be3d3',ops:'#0f8f86',data:'#f2dfd0',web:'#cf7f78',more:'#e9bd9b'};
const V='https://coursera.org/verify/';
const C=SITE.certificates.list.map(c=>[c.name,c.issuer,c.date||'',c.topic,c.tags,c.note,c.link||'']);
const MO=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const when=d=>!d?'On file':d.length>4?MO[+d.slice(5)-1]+' '+d.slice(0,4):d;
const esc=t=>t.replace(/&/g,'&amp;').replace(/</g,'&lt;');
const GS=SITE.certificates.steps.map(g=>[g.name,g.date,g.code]);
$('#gsteps').innerHTML=GS.map((g,i)=>`<button type="button" role="tab" aria-selected="${i===0}" aria-label="${g[0]}"><b>${i+1}</b></button>`).join('');
const gb=$$('#gsteps button'),gpick=i=>{gb.forEach((b,k)=>{b.setAttribute('aria-selected',k===i);b.classList.toggle('done',k<=i)});$('#gnow').innerHTML=`<span>Course ${i+1} of 6</span><b>${GS[i][0]}</b><a href="${V+GS[i][2]}" target="_blank" rel="noopener">Passed ${GS[i][1]}. Check it</a>`};
gb.forEach((b,i)=>{b.onclick=()=>gpick(i);b.onpointerenter=e=>{if(e.pointerType==='mouse')gpick(i)}});gpick(0);
if(!calm){let gi=0;const gt=setInterval(()=>{gi=(gi+1)%6;gpick(gi)},2600);$('#gcert').addEventListener('pointerdown',()=>clearInterval(gt),{once:true});$('#gcert').addEventListener('pointerenter',()=>clearInterval(gt),{once:true})}
const yrs=[...new Set(C.map(c=>c[2].slice(0,4)).filter(Boolean))].sort();
const ylo=+yrs[0],yhi=+yrs[yrs.length-1],YR=[];for(let y=ylo;y<=yhi;y++)YR.push(''+y);
$('#cstat').innerHTML=`<p><b>${C.length}</b>certificates</p><p><b>${C.filter(c=>c[2].startsWith(yhi)).length}</b>in ${yhi}</p><p><b>${yhi-ylo}</b>years of learning</p>`;
$('#cchips').innerHTML=CT.map(([k,n],i)=>`<button type="button" data-k="${k}" aria-pressed="${i===0}" style="--c:${CC[k]||'#fff1e2'}">${n} <i>${k==='all'?C.length:C.filter(c=>c[3]===k).length}</i></button>`).join('');
const cmx=Math.max(...YR.map(y=>C.filter(c=>c[2].startsWith(y)).length));
$('#cyears').innerHTML=YR.map(y=>`<button type="button" data-y="${y}" aria-pressed="false" aria-label="${y}"><span><i></i></span><em>'${y.slice(2)}</em></button>`).join('');
$('#cdeck').innerHTML=C.map((c,i)=>`<div class="cc" data-i="${i}" style="--c:${CC[c[3]]}" tabindex="0" role="button" aria-pressed="false" aria-label="${esc(c[0])}, ${esc(c[1])}. Tap for details"><div class="cin"><div class="cfr"><span class="ctag">${CT.find(t=>t[0]===c[3])[1]}</span><b>${esc(c[0])}</b><span>${esc(c[1])}</span><em>${when(c[2])}</em></div><div class="cbk"><p>${esc(c[5])}</p><div>${c[4].split(', ').map(t=>`<small>${t}</small>`).join('')}</div>${c[6]?`<a href="${c[6]}" target="_blank" rel="noopener">Verify it</a>`:'<span class="small">Copy available on request</span>'}</div></div></div>`).join('');
const cards=$$('.cc'),deck=$('#cdeck');let ck='all',cy='',cq='';
const cfilter=()=>{const q=cq.toLowerCase().trim();let n=0;
  cards.forEach(el=>{const c=C[+el.dataset.i],ok=(ck==='all'||c[3]===ck)&&(!cy||c[2].startsWith(cy))&&(!q||(c[0]+' '+c[1]+' '+c[4]+' '+c[5]).toLowerCase().includes(q));el.hidden=!ok;if(ok)n++});
  $$('#cyears button').forEach(b=>{const y=b.dataset.y,t=C.filter(c=>c[2].startsWith(y)),m=t.filter(c=>(ck==='all'||c[3]===ck)&&(!q||(c[0]+' '+c[1]+' '+c[4]).toLowerCase().includes(q))).length;
    b.querySelector('span').style.height=(14+t.length/cmx*46)+'px';b.querySelector('i').style.height=(t.length?m/t.length*100:0)+'%';b.disabled=!t.length;b.title=t.length?`${y}: ${t.length} certificate${t.length>1?'s':''}`:`${y}: none`});
  $('#cinfo').textContent=n?`Showing ${n} of ${C.length}${cy?' from '+cy:''}. Tap a card to flip it.`:'';
  let e=$('#cempty');if(!n){if(!e){e=document.createElement('p');e.id='cempty';e.className='cempty';deck.append(e)}e.textContent=q?`No certificate for "${cq.trim()}" yet. Ask me about it in the chat above and I'll tell you honestly.`:'Nothing here for that mix. Try another year or topic.'}else if(e)e.remove();
  deck.scrollTo({left:0,behavior:'auto'})};
$$('#cchips button').forEach(b=>b.onclick=()=>{ck=b.dataset.k;$$('#cchips button').forEach(x=>x.setAttribute('aria-pressed',x===b));cfilter()});
$$('#cyears button').forEach(b=>b.onclick=()=>{cy=cy===b.dataset.y?'':b.dataset.y;$$('#cyears button').forEach(x=>x.setAttribute('aria-pressed',x.dataset.y===cy));cfilter()});
$('#cq').oninput=e=>{cq=e.target.value;cfilter()};
cards.forEach(el=>{const flip=()=>{const on=el.classList.toggle('open');el.setAttribute('aria-pressed',on)};
  el.onclick=e=>{if(e.target.closest('a'))return;flip()};el.onkeydown=e=>{if(e.target===el&&(e.key==='Enter'||e.key===' ')){e.preventDefault();flip()}}});
const cstep=d=>deck.scrollBy({left:d*Math.max(240,deck.clientWidth*.8),behavior:calm?'auto':'smooth'});
$('#cP').onclick=()=>cstep(-1);$('#cN').onclick=()=>cstep(1);
const carr=()=>{$('#cP').disabled=deck.scrollLeft<4;$('#cN').disabled=deck.scrollLeft+deck.clientWidth>=deck.scrollWidth-4};
deck.addEventListener('scroll',carr,{passive:true});addEventListener('resize',carr);
cfilter();carr();new ResizeObserver(carr).observe(deck);

// contact: lights, copy, fireworks
for(let i=0;i<110;i++){const x=rnd()*1600;mk($('#lights'),'rect',{x,y:238+rnd()*54,width:6,height:8,class:rnd()>.8?'blink':'',style:`animation-delay:${-rnd()*3}s`})}
const cv=$('#fx'),cx=cv.getContext('2d');let bits=[],run=0;
const boom=(x,y)=>{if(calm)return;const col=['#f2dfd0','#cf7f78','#7be3d3','#fff1e2'][Math.floor(Math.random()*4)];for(let i=0;i<54;i++){const a=i/54*6.283,v=2+Math.random()*3.4;bits.push({x,y,u:Math.cos(a)*v,v:Math.sin(a)*v,l:1,c:col})}if(!run)run=requestAnimationFrame(step)};
const step=()=>{cx.clearRect(0,0,cv.width,cv.height);bits=bits.filter(b=>b.l>0);for(const b of bits){b.x+=b.u;b.y+=b.v;b.v+=.04;b.u*=.985;b.l-=.013;cx.globalAlpha=Math.max(0,b.l);cx.fillStyle=b.c;cx.beginPath();cx.arc(b.x,b.y,2.6,0,7);cx.fill()}cx.globalAlpha=1;run=bits.length?requestAnimationFrame(step):0};
const fit=()=>{cv.width=cv.clientWidth;cv.height=cv.clientHeight};fit();addEventListener('resize',fit);
const party=()=>{for(let i=0;i<5;i++)setTimeout(()=>boom(cv.width*(.12+Math.random()*.76),cv.height*(.12+Math.random()*.4)),i*260)};
$$('[data-copy]').forEach(b=>{const t=b.textContent;b.onclick=async()=>{try{await navigator.clipboard.writeText(b.dataset.copy);b.textContent='Copied';party()}catch{b.textContent='Select the text above to copy'}setTimeout(()=>b.textContent=t,2200)}});


// resume and cover letter: read here, download where the host allows it
const DN={resume:['Resume','Hein_Htet_Thu_Resume.pdf'],'cover-letter':['Cover letter','Hein_Htet_Thu_Cover_Letter.pdf']},dl=$('#dl');let cur,saver=null;
$$('[data-doc]').forEach(a=>a.onclick=e=>{e.preventDefault();cur=a.dataset.doc;$('#dt').textContent=DN[cur][0];const P=window.PLACE||{};$('#df').src='/'+cur+'.html'+(P.slug?'?for='+P.slug:'');dl.href='/'+cur+(P.slug?'-'+P.slug:'')+'.pdf';dl.download=DN[cur][1];$('#doc').showModal()});
$('#dx').onclick=()=>$('#doc').close();$('#doc').onclick=e=>{if(e.target.id==='doc')e.target.close()};
if(window.claude&&claude.use)claude.use('downloads').then(d=>{saver=d;dl.hidden=!d}).catch(()=>{});else dl.hidden=false;
dl.onclick=async e=>{if(!saver)return;e.preventDefault();try{const b=await(await fetch(dl.href)).blob();await saver.save({filename:DN[cur][1],data:b})}catch{dl.textContent='Not saved, try again';setTimeout(()=>dl.textContent='Download PDF',2500)}};


// apps carousel
{
const A=SITE.apps.map(a=>[a.name,a.tagline,a.icon,a.style||'',a.bullets||[],a.tech||[],a.linkUrl?[a.linkLabel||'Open',a.linkUrl]:null,a.note||'',(a.rows||[]).map(r=>[r.label,r.value,r.tone])]);
const vis=a=>{
  if(a[3]==='photo')return `<div class="pics"><img src="${a[2]}" alt="Okulus Offices lobby" loading="lazy"><img src="img/okulus-desks.webp" alt="Hot desks at Okulus Offices" loading="lazy"><img src="img/okulus-board.webp" alt="Okulus Offices boardroom" loading="lazy"></div>`;
  const rows=a[8].map(([l,v,t])=>`<li><span>${l}</span><em class="${t}">${v}</em></li>`).join('');
  const body=a[3]==='wave'?`<div class="wave">${Array.from({length:28},(_,i)=>`<i style="--h:${20+Math.round(Math.abs(Math.sin(i*1.7))*70)}%;--d:${i*45}ms"></i>`).join('')}</div><p class="say">မင်္ဂလာပါ</p>`:`<ul class="rows">${rows}</ul>`;
  return `<div class="mock"><div class="mh"><img src="${a[2]}" alt="${a[0]} icon"><b>${a[0]}</b></div>${body}</div>`};
const html=A.map(a=>`<article class="app slide"><div class="vis">${vis(a)}</div><div><span class="kick">${a[1]}</span><h3>${a[0]}</h3><ul>${a[4].map(x=>`<li>${x}</li>`).join('')}</ul><p class="tags">${a[5].map(x=>`<span>${x}</span>`).join('')}</p><p class="small">${a[7]}</p>${a[6]?`<p><a class="btn alt" href="${a[6][1]}" target="_blank" rel="noopener">${a[6][0]}</a></p>`:''}</div></article>`).join('');
const tr=$('#apTrack');tr.innerHTML=tr.innerHTML.replace('<!--APPS-->',html);
$('#scanb').onclick=()=>{const s=$('#scan');s.classList.remove('go','ok');void s.offsetWidth;s.classList.add('go');setTimeout(()=>{$('#hud').textContent='Text copied';s.classList.add('ok')},calm?0:1300);setTimeout(()=>s.classList.remove('go','ok'),4200)};
carousel(tr,$('#apT'),$('#apD'),$('#apP'),$('#apN'),[...A.map(a=>a[0]),'ScreenOCR','Business card']);
}

// more than the job title
{
const F=SITE.more.cards.map(f=>[f.title,f.text]);
$('#flips').innerHTML=F.map(([t,p],i)=>`<button type="button" class="flip" aria-pressed="false"><span class="fa"><em>${String(i+1).padStart(2,'0')}</em><b>${t}</b><small>Tap to read</small></span><span class="fb">${p}</span></button>`).join('');
$$('.flip').forEach(b=>b.onclick=()=>b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true'));
}

// entrances and counters
const seen=new IntersectionObserver(es=>es.forEach(e=>{if(!e.isIntersecting)return;seen.unobserve(e.target);const el=e.target;
  if(el.dataset.n&&!calm){const n=+el.dataset.n,t0=performance.now(),f=t=>{const k=Math.min(1,(t-t0)/1100);el.textContent=Math.round(n*(1-(1-k)**3));if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)}
  else if(el.id==='contact')party();else el.classList.add('on')}),{threshold:.15});
$$('.rise,[data-n],#contact').forEach(e=>seen.observe(e));
}

// Fixed right-side dot menu: one dot per section, the current one stretches, hover or focus shows its name.
(()=>{const N={top:'Intro',numbers:'In numbers',local:'Hello',food:'On the menu',skills:'Skills',ask:'Ask me',projects:'Projects',apps:'Apps',career:'Career',certificates:'Certificates',contact:'Contact'};
const nav=document.createElement('div');nav.className='dotnav';nav.setAttribute('role','navigation');nav.setAttribute('aria-label','Sections');document.body.appendChild(nav);
let io,cur='',tip;
function label(s){return N[s.id]||(s.querySelector('h2')||{}).textContent||s.id}
function build(){const f=document.querySelector('.facts');if(f&&!f.id)f.id='numbers';
 const secs=[...document.querySelectorAll('header.hero[id],main section[id],body>section[id]')].filter((s,i,a)=>a.indexOf(s)===i&&s.offsetHeight>0);
 nav.innerHTML=secs.map(s=>`<a href="#${s.id}" data-id="${s.id}"><span>${label(s)}</span><i></i></a>`).join('');
 nav.querySelectorAll('a').forEach(a=>a.onclick=e=>{e.preventDefault();const t=document.getElementById(a.dataset.id);if(t){t.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'});history.replaceState(null,'','#'+a.dataset.id==='#top'?location.pathname:'#'+a.dataset.id)}});
 io&&io.disconnect();const vis=new Map();
 io=new IntersectionObserver(es=>{es.forEach(e=>vis.set(e.target.id,e.intersectionRatio));let best='',bv=-1;secs.forEach(s=>{const r=s.getBoundingClientRect(),v=Math.min(r.bottom,innerHeight*.6)-Math.max(r.top,0);if(v>bv){bv=v;best=s.id}});set(best)},{threshold:[0,.25,.5,.75,1]});
 secs.forEach(s=>io.observe(s));cur='';set(secs[0]&&secs[0].id)}
function set(id){if(!id||id===cur)return;cur=id;nav.querySelectorAll('a').forEach(a=>{const on=a.dataset.id===id;a.classList.toggle('on',on);on?a.setAttribute('aria-current','true'):a.removeAttribute('aria-current')});
 nav.classList.add('peek');clearTimeout(tip);tip=setTimeout(()=>nav.classList.remove('peek'),1400)}
addEventListener('scroll',()=>{nav.classList.toggle('dim',false)},{passive:true});
let t;new MutationObserver(m=>{if(m.some(r=>[...r.addedNodes].some(n=>n.tagName==='SECTION'))){clearTimeout(t);t=setTimeout(build,120)}}).observe(document.body,{childList:true,subtree:true});
document.readyState==='loading'?addEventListener('DOMContentLoaded',build):build();addEventListener('load',()=>setTimeout(build,300))})();

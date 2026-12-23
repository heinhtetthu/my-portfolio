// boot: load the editable content, fill the page, then start the scripts
(async()=>{
const q=new URLSearchParams(location.search);let d=null;
if(q.has('preview'))try{d=JSON.parse(localStorage.getItem('siteDraft'))}catch(e){}
if(!d)d=await (await fetch('content.json',{cache:'no-cache'})).json();
window.SITE=d;
const esc=t=>String(t??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
const get=p=>p.split('.').reduce((o,k)=>o&&o[k],d);
document.querySelectorAll('[data-c]').forEach(e=>{const v=get(e.dataset.c);if(v!=null&&v!=='')e.textContent=v});
const f=document.getElementById('facts');
if(f&&d.facts)f.innerHTML=d.facts.map(x=>`<div><b><em data-n="${+x.number||0}" style="font-style:normal">${+x.number||0}</em>${esc(x.suffix)}</b><span>${esc(x.label)}</span></div>`).join('');
const p=d.profile||{},w=document.getElementById('ways');
if(w)w.innerHTML=[p.phone&&['Phone','tel:'+p.phone,p.phoneDisplay||p.phone,p.phone,'Copy number'],p.email&&['Email','mailto:'+p.email,p.email,p.email,'Copy email'],p.linkedin&&['LinkedIn',p.linkedin,p.linkedinLabel||'LinkedIn',p.linkedin,'Copy link']].filter(Boolean).map(([l,h,t,c,b])=>`<div class="way">${l}<a href="${esc(h)}">${esc(t)}</a><button type="button" data-copy="${esc(c)}">${b}</button></div>`).join('');
if(q.has('preview')&&localStorage.getItem('siteDraft')){const b=document.createElement('div');b.textContent='Preview of unsaved changes';b.style.cssText='position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:99;background:#0f8f86;color:#fff;padding:8px 16px;border-radius:99px;font:600 14px Figtree,sans-serif;box-shadow:0 8px 20px #0005';document.body.append(b)}
for(const s of ['app.js','skills.js','chat.js','career.js'])await new Promise((ok,no)=>{const e=document.createElement('script');e.src=s+'?v='+(d.version||1);e.onload=ok;e.onerror=no;document.body.append(e)});
})();

// career: a timeline you can tap, plus education cards
{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const pm=v=>{const [y,m]=String(v).split('-');return +y+((+m||1)-1)/12},dt=new Date(),NOW=dt.getFullYear()+dt.getMonth()/12;
const T0=Math.floor(Math.min(...SITE.career.jobs.map(j=>pm(j.start)))),T1=Math.max(Math.floor(NOW)+1.9,...SITE.career.jobs.filter(j=>j.end&&j.end!=='now').map(j=>pm(j.end)+.4)),pos=y=>(y-T0)/(T1-T0)*100;
const J=SITE.career.jobs.map(j=>{const s=pm(j.start),e=j.end==='now'?NOW:j.end?pm(j.end):T1;return [j.level,j.title,j.company,s,e,j.dates,+j.lane||0,j.color,j.highlights||[],j.tags||[],j.barLabel||j.title,s>NOW]});
const dur=(a,b)=>{const m=Math.round((b-a)*12);const y=Math.floor(m/12),r=m%12;return (y?y+' yr'+(y>1?'s':''):'')+(y&&r?' ':'')+(r?r+' mo':'')};
const yrs=[];for(let y=T0;y<=Math.floor(T1);y++)yrs.push(`<span style="left:${pos(y)}%">${y}</span>`);
$('#tl').innerHTML=`<div class="tl-yrs" aria-hidden="true">${yrs.join('')}</div><div class="tl-lanes" style="--yrs:${T1-T0}">${J.map((j,i)=>`<button type="button" class="tl-bar${j[11]?' next':''}" data-i="${i}" aria-pressed="false" style="--l:${pos(j[3])}%;--w:${pos(j[4])-pos(j[3])}%;--r:${j[6]};--c:${j[7]}"><b>${j[10]}</b><small>${j[5]}</small></button>`).join('')}<i class="tl-now" style="left:${pos(NOW)}%" aria-hidden="true"><em>You are here</em></i></div>`;
const bars=$$('.tl-bar');
const show=i=>{const j=J[i];bars.forEach((b,k)=>b.setAttribute('aria-pressed',k===i));
 const d=$('#tlDet');d.style.setProperty('--c',j[7]);
 d.innerHTML=`<div class="tl-badge"><span>${j[0]}</span><b>${j[11]?'Soon':dur(j[3],j[4])}</b></div><div><h3>${j[1]}</h3><p class="tl-co">${j[2]} · ${j[5]}</p><ul>${j[8].map(x=>`<li>${x}</li>`).join('')}</ul><p class="tl-tags">${j[9].map(x=>`<span>${x}</span>`).join('')}</p></div><div class="tl-nav"><button type="button" aria-label="Earlier role" ${i?'':'disabled'}>&larr;</button><button type="button" aria-label="Later role" ${i<J.length-1?'':'disabled'}>&rarr;</button></div>`;
 const [p,n]=d.querySelectorAll('.tl-nav button');p.onclick=()=>show(i-1);n.onclick=()=>show(i+1);
 d.classList.remove('pop');void d.offsetWidth;d.classList.add('pop')};
bars.forEach(b=>b.onclick=()=>show(+b.dataset.i));show(Math.max(0,J.findIndex(j=>j[3]<=NOW&&j[4]>=NOW-.01)));
const io=new IntersectionObserver(es=>{if(es[0].isIntersecting){$('#tl').classList.add('go');io.disconnect()}},{threshold:.4});io.observe($('#tl'));
const E=SITE.career.education.map(e=>[e.years,e.title,e.school,e.note,e.icon]);
const IC={chip:'<rect x="9" y="9" width="22" height="22" rx="4"/><rect x="15" y="15" width="10" height="10" rx="2"/><path d="M14 4v5M20 4v5M26 4v5M14 31v5M20 31v5M26 31v5M4 14h5M4 20h5M4 26h5M31 14h5M31 20h5M31 26h5"/>',
gear:'<circle cx="20" cy="20" r="6"/><path d="M20 4v6M20 30v6M4 20h6M30 20h6M8.7 8.7l4.2 4.2M27.1 27.1l4.2 4.2M8.7 31.3l4.2-4.2M27.1 12.9l4.2-4.2"/><circle cx="20" cy="20" r="12"/>',
cap:'<path d="M2 15l18-8 18 8-18 8z"/><path d="M9 19v8c4 4 18 4 22 0v-8M35 16v10"/>'};
$('#edu').innerHTML=E.map((e,i)=>`<article class="ed${i===E.length-1?' now':''}"><svg viewBox="0 0 40 40" aria-hidden="true">${IC[e[4]]}</svg><span class="ed-y">${e[0]}</span><h4>${e[1]}</h4><b>${e[2]}</b><p>${e[3]}</p></article>`).join('');
}

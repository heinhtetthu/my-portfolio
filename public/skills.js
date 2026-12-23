// skills: tap a skill, or paste a job ad and see the match
{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const SC=[['all','All'],['sup','Help desk'],['sys','Microsoft and security'],['net','Networks and offices'],['dev','Apps and data'],['lead','Leading and projects'],['art','Design and marketing'],['lang','Languages']];
const LV=['','Learning','Often','Every day'];
const SK=SITE.skills.list.map(s=>[s.name,s.group,+s.level,s.match,s.how,s.proof||'']);
const GAP=SITE.skills.gaps.map(g=>[g.match,g.label]);
const ROLES=SITE.skills.roles.map(r=>[r.name,r.ad]);
const lv=n=>`<i class="lv l${n}" aria-hidden="true">${'<b></b>'.repeat(3)}</i>`;
$('#skStat').innerHTML=[3,2,1].map(n=>`<button type="button" data-k="l${n}" aria-pressed="false">${lv(n)}<b>${SK.filter(s=>s[2]===n).length}</b><span>${LV[n]}</span></button>`).join('');
$('#skTabs').innerHTML=SC.map(([k,n],i)=>`<button type="button" data-k="${k}" aria-pressed="${i===0}">${n}</button>`).join('');
$('#skCloud').innerHTML=SK.map((s,i)=>`<button type="button" class="sk" data-i="${i}" data-c="${s[1]}" aria-pressed="false">${s[0]}${lv(s[2])}</button>`).join('');
const chips=$$('#skCloud .sk');
const det=i=>{const s=SK[i];chips.forEach(c=>c.setAttribute('aria-pressed',+c.dataset.i===i));
  $('#skDet').innerHTML=`<span class="kick">${SC.find(c=>c[0]===s[1])[1]}</span><h3>${s[0]}</h3><p class="lvl">${lv(s[2])} ${LV[s[2]]}</p><p>${s[4]}</p>${s[5]?`<p class="small">Proof: ${s[5]}</p>`:''}<button type="button" class="skask">Ask me about it</button>`;
  $('#skDet .skask').onclick=()=>{$('#ask').scrollIntoView({behavior:calm?'auto':'smooth'});window.askAllen&&window.askAllen('Tell me about '+s[0].toLowerCase())}};
chips.forEach(c=>{c.onclick=()=>det(+c.dataset.i);c.onpointerenter=e=>{if(e.pointerType==='mouse')det(+c.dataset.i)}});
$('#skTabs').insertAdjacentHTML('afterbegin','<button type="button" data-k="hit" aria-pressed="false" hidden>Your match</button>');
const tabs=$$('#skTabs button,#skStat button'),small=matchMedia('(max-width:640px)');
const tab=k=>{tabs.forEach(x=>x.setAttribute('aria-pressed',x.dataset.k===k));chips.forEach(c=>c.hidden=k==='hit'?!c.classList.contains('hit'):k[0]==='l'&&k.length===2?SK[+c.dataset.i][2]!==+k[1]:k!=='all'&&c.dataset.c!==k);const f=chips.find(c=>!c.hidden);if(f)det(+f.dataset.i)};
tabs.forEach(b=>b.onclick=()=>tab(b.dataset.k));
tab('sup');
$('#skRoles').innerHTML=ROLES.map((r,i)=>`<button type="button" data-i="${i}">${r[0]}</button>`).join('');
const match=t=>{t=' '+t.toLowerCase()+' ';
  const hit=SK.map((s,i)=>new RegExp(s[3]).test(t)?i:-1).filter(i=>i>=0),gap=GAP.filter(g=>new RegExp(g[0]).test(t)).map(g=>g[1]);
  chips.forEach(c=>c.classList.toggle('hit',hit.includes(+c.dataset.i)));
  if(!hit.length&&!gap.length){$('#skRes').innerHTML='<p>I couldn\'t find skills in that text. Try pasting the requirements part of the job ad.</p>';return}
  const pc=Math.round(hit.length/(hit.length+gap.length*1.5)*100),deg=pc*3.6;
  $('#skRes').innerHTML=`<div class="ring" style="--p:0deg"><b>${pc}%</b></div><div><p><b>${hit.length} skill${hit.length>1?'s':''} you asked for</b> ${hit.length>1?'are':'is'} part of my work${hit.filter(i=>SK[i][2]===3).length*2>=hit.length?', most of them every day':''}.</p>${gap.length?`<p class="gap">Not yet: ${gap.join(', ')}. I'll say so honestly, and I learn fast.</p>`:'<p class="gap ok">Nothing in your list that I haven\'t done.</p>'}<p class="small">Matched skills are ready in <button type="button" class="skgo" onclick="document.querySelector('.skseg [data-v=x]').click()">Browse my skills</button>, under Your match.</p></div>`;
  const r=$('#skRes .ring');requestAnimationFrame(()=>requestAnimationFrame(()=>r.style.setProperty('--p',deg+'deg')));
  tabs[0].hidden=!hit.length;tab(hit.length?'hit':'all');const f=chips.find(c=>c.classList.contains('hit'));if(f)det(+f.dataset.i)};
$$('#skRoles button').forEach(b=>b.onclick=()=>{const r=ROLES[+b.dataset.i];$('#skAd').value=r[1];$$('#skRoles button').forEach(x=>x.setAttribute('aria-pressed',x===b));match(r[1])});
$('#skGo').onclick=()=>{const v=$('#skAd').value.trim();$$('#skRoles button').forEach(x=>x.setAttribute('aria-pressed',false));if(v)match(v);else $('#skAd').focus()};
}

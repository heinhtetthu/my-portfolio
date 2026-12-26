// ask me: answers from my real experience, no guessing
{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
// [pattern, answer, follow-up questions, more detail]
const Q=SITE.chat.qa.map(x=>[new RegExp(x.match),x.answer,x.followups||[]]);
const W=[...new Set(Q.flatMap(q=>q[0].source.replace(/\\b|\(|\)|\?|\.|\*|\+|\[[^\]]*\]|\^|\$/g,' ').split(/[|\s]+/)).filter(w=>/^[a-z]{5,}$/.test(w)))];
const ed=(a,b)=>{if(Math.abs(a.length-b.length)>2)return 9;const d=[];for(let i=0;i<=a.length;i++){d[i]=[i];for(let j=1;j<=b.length;j++)d[i][j]=i?Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1),i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1]?d[i-2][j-2]+1:9):j}return d[a.length][b.length]};
const fix=q=>q.replace(/[a-z]{5,}/g,w=>{if(W.some(x=>w.startsWith(x)))return w;const m=w.length>7?2:1;let best=w,bd=m+1;for(const x of W){const e=ed(w,x);if(e<bd){best=x;bd=e}}return best});
// small talk: short, geeky, and never the same twice in a row
const FUN=SITE.chat.smalltalk.map(x=>[new RegExp(x.match),x.answers,x.followups||[]]);
const pick=(k,v)=>{const a=Array.isArray(v)?v:[v];if(a.length<2)return a[0];let n;do n=Math.floor(Math.random()*a.length);while(n===pick[k]);pick[k]=n;return a[n]};
const OPEN=SITE.chat.openers;
const misses=SITE.chat.unknown;
const miss='Good question. That isn\'t something I\'ve listed here, so I won\'t guess. Email me at heinhtetthu@outlook.com and I\'ll give you a straight answer.';
let last=-1;
const answer=raw=>{let q=' '+raw.toLowerCase().replace(/[\u2019']/g,"'").replace(/[^a-z0-9+#'.\- ]/g,' ')+' ';q=fix(q);
  if(/^\s*(more|tell me more|go on|and\??|example|why|how)\s*$/.test(q)&&last>=0){const f=Q[last][2];return [f.length?pick('more',['Happy to. Pick one below, or ask me anything.','Sure. Where should we dig in?','Let\'s go deeper. Pick a thread below.']):'That\'s the main part. Ask me anything else.',f]}
  if(/another joke|one more joke/.test(q))q=' joke ';
  const fi=FUN.findIndex(([r])=>r.test(q));
  if(fi>=0&&q.trim().split(/\s+/).length<=9){last=-1;return [pick('f'+fi,FUN[fi][1]),FUN[fi][2]]}
  const hits=Q.map(([r],i)=>[i,(q.match(new RegExp(r.source,'g'))||[]).join('').length]).filter(x=>x[1]);
  if(!hits.length){if(fi>=0)return [pick('f'+fi,FUN[fi][1]),FUN[fi][2]];last=-1;return [pick('miss',misses),['What do you do day to day?','Tell me a joke']]}
  const no=hits.find(x=>/^Not (yet|in production)/.test(Q[x[0]][1]));
  hits.sort((a,b)=>b[1]-a[1]||a[0]-b[0]);const rest=hits.filter(x=>x!==no);const top=no?[no,...rest.slice(0,1)]:hits.slice(0,hits.length>1&&hits[1][1]>=hits[0][1]*.8&&hits[1][0]!==hits[0][0]?2:1);
  last=top[0][0];return [top.map(x=>Q[x[0]][1].replace(/^Yes\. /,()=>pick('y',OPEN)+' ')).join('\n\n'),Q[last][2]]};
const log=$('#log');
const bub=(t,me)=>{const b=document.createElement('p');b.className=me?'u':'a';b.textContent=t;log.append(b);log.scrollTop=log.scrollHeight;return b};
const follow=f=>{$$('#log .fu').forEach(x=>x.remove());if(!f||!f.length)return;const d=document.createElement('div');d.className='fu';f.forEach(s=>{const b=document.createElement('button');b.type='button';b.textContent=s;b.onclick=()=>ask(s);d.append(b)});log.append(d);log.scrollTop=log.scrollHeight};
// AI answers (Gemini, through /api/chat) when it's switched on; the answers above are the backup
let aiOff=false;const hist=[];
const ai=async q=>{if(aiOff)return null;const c=new AbortController(),t=setTimeout(()=>c.abort(),20000);
  try{const r=await fetch('/api/chat',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({q,history:hist.slice(-8),place:(window.PLACE||{}).slug||''}),signal:c.signal});
   if(r.status===503||r.status===404||r.status===405){aiOff=true;return null}if(!r.ok)return null;const o=await r.json();return o.answer?o:null}catch(e){return null}finally{clearTimeout(t)}};
const ask=async q=>{q=q.trim();if(!q)return;$$('#log .fu').forEach(x=>x.remove());bub(q,true);const w=bub('',false);w.classList.add('typing');w.innerHTML='<i></i><i></i><i></i>';
  const t0=Date.now(),[la,lf]=answer(q),o=await ai(q);const a=o?o.answer:la,f=o&&o.followups&&o.followups.length?o.followups:lf;
  await new Promise(r=>setTimeout(r,calm||o?0:Math.max(0,550+Math.min(800,q.length*10)-(Date.now()-t0))));
  hist.push({me:1,t:q},{t:a});w.classList.remove('typing');w.textContent=a;follow(f);log.scrollTop=log.scrollHeight};
window.askAllen=ask;
bub(pick('hi',['Hi, I\'m Allen. Ask me if I can do something, and I\'ll tell you honestly. Typos are fine.','Hi, I\'m Allen. Ask me anything about my work. I answer honestly, typos welcome.']),false);
const S=SITE.chat.suggestions;
$('#sugg').replaceChildren(...S.map(s=>{const b=document.createElement('button');b.type='button';b.textContent=s;return b}));
$$('#sugg button').forEach(b=>b.onclick=()=>ask(b.textContent));
$('#askF').onsubmit=e=>{e.preventDefault();const i=$('#askI');ask(i.value);i.value=''};
}

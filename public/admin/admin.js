// Portfolio admin: edit public/content.json and save it to GitHub
(()=>{
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=t=>String(t??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;');
const CFG=Object.assign({owner:'heinhtetthu',repo:'my-portfolio',branch:'main',path:'public/content.json'},JSON.parse(localStorage.getItem('admCfg')||'{}'));
let token=localStorage.getItem('admTok')||sessionStorage.getItem('admTok')||'';
let data=null,saved='',sha='',cur='profile',openIdx=-1,filter='';
const GROUPS=[['sup','Help desk'],['sys','Microsoft and security'],['net','Networks and offices'],['dev','Apps and data'],['lead','Leading and projects'],['art','Design and marketing'],['lang','Languages']];
const LEVELS=[['3','Every day'],['2','Often'],['1','Learning']];
const TOPICS=[['it','IT and systems'],['ops','DevOps'],['data','Data and code'],['web','Design and web'],['more','Growth']];
const COLORS=[['var(--plum)','Plum'],['var(--teal)','Teal'],['var(--coral)','Coral'],['var(--mint)','Mint (future role)'],['var(--wine)','Wine']];
const S={
 profile:{g:'Basics',label:'Profile and contact',obj:'profile',help:'Your name and contact details. The intro text under your name is set per country, under Countries.',
  f:[['name','Full name'],['nickname','Nickname'],['contactTitle','Contact heading'],['email','Email'],['phone','Phone for links','text','Digits only, with country code, e.g. +971502978582'],['phoneDisplay','Phone as shown'],['linkedin','LinkedIn link'],['linkedinLabel','LinkedIn label']]},
 places:{g:'Basics',label:'Countries',path:'places.list',help:'Each country gets its own link, like heinhtetthu.pages.dev/singapore, with its own skyline, intro, resume line and cover letter line. The entry with an empty link is the main site. Resume and cover letter PDFs for every country are made automatically when the site deploys.',t:x=>x.slug?x.name+'  /'+x.slug:x.name,s:x=>x.resumeLine,
  f:[['name','Name'],['slug','Link','text','Lowercase, no spaces, e.g. singapore. Leave empty only for the main site'],['skyline','Hero picture','sel',[['globe','3D globe (main site)'],['neutral','Any city skyline'],['dubai','Dubai skyline'],['singapore','Singapore skyline'],['malaysia','Kuala Lumpur skyline'],['thailand','Bangkok skyline']]],['theme','Colours','sel',[['nova','Night globe (blue and cyan)'],['dusk','Plum sunset (original)'],['dubai','Desert and sea'],['singapore','Marina night'],['malaysia','Rainforest gold'],['thailand','Temple gold']]],['city','City shown on the globe'],['lat','Latitude','text','For the globe, e.g. 1.35'],['lon','Longitude','text','For the globe, e.g. 103.82'],['heroText','Intro under your name','area'],['contactText','Contact section text','area'],['resumeLine','Location line on resume and cover letter','text','e.g. Open to roles in Singapore'],['coverLine','Closing line of the cover letter','area'],['moveAnswer','Chat answer to "where are you looking?"','area'],['nextLabel','Label on the next-role bar','text','Short, e.g. Singapore'],['nextCompany','Next-role place in the career detail'],['phone','Phone for this country (optional)','text','Leave empty to use the main phone'],['phoneDisplay','Phone as shown (optional)']],
  blank:{slug:'new-country',name:'New country',skyline:'neutral',theme:'dusk',city:'',lat:'',lon:'',heroText:"I'm Allen, an IT support specialist looking for my next role in ___. I keep people working, and build the tools that make support easier.",contactText:"I'm looking for IT support roles in ___ and happy to talk now. Copy a detail below and the sky will celebrate.",resumeLine:'Open to roles in ___',coverLine:"I'm looking for my next role in ___, and I'd welcome the chance to talk about how I can support your users and employees.",moveAnswer:"I'm looking for IT support roles in ___ and happy to interview now. Email me and we can talk about dates.",nextLabel:'',nextCompany:'',phone:'',phoneDisplay:''}},
 facts:{g:'Basics',label:'Key numbers',path:'facts',help:'The four counters under the skyline.',t:x=>`${x.number}${x.suffix} ${x.label}`,
  f:[['number','Number','num'],['suffix','After the number','text','For example +'],['label','Label']],blank:{number:0,suffix:'',label:''}},
 skills:{g:'Skills',label:'Skills',path:'skills.list',help:'Every chip in the Skills section. Keywords are used to match job ads.',t:x=>x.name,s:x=>`${(GROUPS.find(g=>g[0]===x.group)||['',''])[1]} · ${(LEVELS.find(l=>l[0]==String(x.level))||['',''])[1]}`,
  f:[['name','Skill'],['group','Group','sel',GROUPS],['level','How often I use it','sel',LEVELS],['how','How I use it','area'],['proof','Proof','text','A certificate or a project'],['match','Job ad keywords','re','Separate words with | for example: intune|mdm|endpoint']],blank:{name:'New skill',group:'sup',level:2,match:'',how:'',proof:''}},
 roles:{g:'Skills',label:'Job match presets',path:'skills.roles',help:'The role buttons in "Will I fit your role?".',t:x=>x.name,s:x=>x.ad,f:[['name','Role name'],['ad','Sample job ad','area']],blank:{name:'New role',ad:''}},
 gaps:{g:'Skills',label:'Honest gaps',path:'skills.gaps',help:'Skills you don\'t have yet. If a job ad mentions them, the matcher lists them as "Not yet".',t:x=>x.label,s:x=>x.match,f:[['label','Skill name'],['match','Keywords','re','Separate with |']],blank:{label:'',match:''}},
 jobs:{g:'Career',label:'Career timeline',path:'career.jobs',help:'Each job is a bar on the timeline. Put them oldest first. A job that starts in the future shows striped.',t:x=>x.title,s:x=>`${x.company} · ${x.dates}`,
  f:[['title','Job title'],['company','Company and place'],['dates','Dates as shown','text','For example Dec 2023 to now'],['level','Badge text','text','For example Level 3'],['start','Start month','month'],['end','End','text','YYYY-MM, or now, or leave empty for a future role'],['barLabel','Short label on the bar','text','Optional'],['lane','Row on the timeline','sel',[['0','Top'],['1','Bottom']]],['color','Colour','sel',COLORS],['highlights','Highlights','lines','One per line'],['tags','Skill tags','lines','One per line']],
  blank:{level:'Level',title:'New role',company:'',start:'2027-01',end:'',dates:'',lane:1,color:'var(--teal)',highlights:[],tags:[],barLabel:''}},
 education:{g:'Career',label:'Education',path:'career.education',help:'Oldest first. The last card is highlighted.',t:x=>x.title,s:x=>`${x.school} · ${x.years}`,
  f:[['title','Qualification'],['school','School and place'],['years','Years'],['note','Short note','area'],['icon','Icon','sel',[['cap','Graduation cap'],['chip','Computer chip'],['gear','Gear']]]],blank:{years:'',title:'New qualification',school:'',note:'',icon:'cap'}},
 more:{g:'Career',label:'More than the job title',path:'more.cards',help:'The tap-to-flip story cards.',t:x=>x.title,s:x=>x.text,f:[['title','Card title'],['text','Back of the card','area']],blank:{title:'New card',text:''}},
 certs:{g:'Certificates',label:'Certificates',path:'certificates.list',help:'Newest first is easiest to manage. Date as YYYY-MM, YYYY, or empty for "On file".',t:x=>x.name,s:x=>`${x.issuer} · ${x.date||'On file'}`,
  f:[['name','Certificate'],['issuer','Issued by'],['date','Date','text','YYYY-MM or YYYY'],['topic','Topic','sel',TOPICS],['tags','Skills','text','Comma separated'],['note','Back of the card','area'],['link','Verify link','text','Optional']],blank:{name:'New certificate',issuer:'',date:'',topic:'it',tags:'',note:'',link:''}},
 steps:{g:'Certificates',label:'Google IT courses',path:'certificates.steps',help:'The six numbered steps on the main certificate card.',t:x=>x.name,s:x=>`${x.date} · ${x.code}`,f:[['name','Course'],['date','Passed','text','For example Mar 2025'],['code','Coursera verify code']],blank:{name:'',date:'',code:''}},
 apps:{g:'Work',label:'Apps',path:'apps',help:'The apps carousel. Screens are mock-ups, so use sample data only.',t:x=>x.name,s:x=>x.tagline,
  f:[['name','App name'],['tagline','Tagline'],['icon','Icon image','img'],['style','Picture style','sel',[['','Phone screen with rows'],['wave','Sound wave'],['photo','Okulus photo gallery']]],['bullets','Features','lines','One per line'],['tech','Built with','lines','One per line'],['linkLabel','Button text','text','Leave empty for no button'],['linkUrl','Button link'],['note','Small note'],['rows','Mock screen rows','rows']],
  blank:{name:'New app',tagline:'',icon:'img/keepit.svg',style:'',bullets:[],tech:[],linkLabel:'',linkUrl:'',note:'',rows:[]}},
 qa:{g:'Chat',label:'Chat answers',path:'chat.qa',help:'If a question contains any keyword, this answer can show. Longer keyword matches win. Answers starting "Not yet" are always shown when they match.',t:x=>x.answer,s:x=>x.match,
  f:[['match','Keywords','re','Separate with |, for example intune|mdm|autopilot'],['answer','Answer','area','Start with "Yes." and the chat will vary it'],['followups','Suggested next questions','lines','One per line']],blank:{match:'',answer:'',followups:[]}},
 talk:{g:'Chat',label:'Small talk and jokes',path:'chat.smalltalk',help:'Short, fun replies for greetings and jokes. One reply is picked at random each time.',t:x=>x.match,s:x=>(x.answers||[])[0],
  f:[['match','Keywords','re','Separate with |'],['answers','Replies','lines','One per line'],['followups','Suggested next questions','lines','One per line']],blank:{match:'',answers:[],followups:[]}},
 chatmisc:{g:'Chat',label:'Chat buttons',obj:'chat',help:'The question buttons beside the chat, and the stock replies.',f:[['suggestions','Question buttons','lines','One per line'],['openers','Ways to say yes','lines','Used instead of "Yes." at the start of answers'],['unknown','When the chat has no answer','lines','One per line']]},
 files:{g:'Files',label:'Files and photos',files:1}
};
const FILES=[['public/img/allen.jpg','Profile photo','image/jpeg','Square JPG, about 400 x 400.'],['public/favicon-192.png','Big icon','image/png','PNG, 192 x 192.'],['public/favicon-32.png','Small icon','image/png','PNG, 32 x 32.'],['','Any image','image/*','Uploads to img/. Use the path in an app.']];
const get=(o,p)=>p.split('.').reduce((a,k)=>a&&a[k],o),put=(o,p,v)=>{const k=p.split('.');const l=k.pop();k.reduce((a,x)=>a[x],o)[l]=v};
const gh=async(path,opt={})=>{const r=await fetch('https://api.github.com/repos/'+CFG.owner+'/'+CFG.repo+path,{...opt,headers:{Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28',...(opt.headers||{})}});if(!r.ok){const e=new Error((await r.json().catch(()=>({}))).message||r.statusText);e.status=r.status;throw e}return r.status===204?null:r.json()};
const b64e=s=>{const b=typeof s==='string'?new TextEncoder().encode(s):s;let o='';for(let i=0;i<b.length;i+=8192)o+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(o)};
const b64d=s=>new TextDecoder().decode(Uint8Array.from(atob(s.replace(/\n/g,'')),c=>c.charCodeAt(0)));
const toast=(h,ms=4000)=>{const t=$('#toast');t.innerHTML=h;t.classList.add('on');clearTimeout(toast.t);if(ms)toast.t=setTimeout(()=>t.classList.remove('on'),ms)};
const dirty=()=>JSON.stringify(data)!==saved;
const mark=()=>{const d=dirty();$('#state').textContent=d?'Unsaved changes':'All saved';$('#state').classList.toggle('dirty',d);$('#save').disabled=!d;$('#undo').disabled=!d;if(d)localStorage.setItem('siteDraft',JSON.stringify(data))};
addEventListener('beforeunload',e=>{if(data&&dirty()){e.preventDefault();e.returnValue=''}});

async function load(){const r=await gh('/contents/'+CFG.path+'?ref='+CFG.branch);sha=r.sha;data=JSON.parse(b64d(r.content));saved=JSON.stringify(data);
 const dr=localStorage.getItem('siteDraft');if(dr&&dr!==saved&&confirm('You have unsaved changes from last time. Keep them?'))data=JSON.parse(dr);else localStorage.removeItem('siteDraft')}
async function login(e){e&&e.preventDefault();const t=$('#tok').value.trim()||token;if(!t)return;token=t;$('#loginErr').textContent='';
 ['owner','repo','branch'].forEach(k=>{const v=$('#cfg'+k[0].toUpperCase()+k.slice(1)).value.trim();if(v)CFG[k]=v});localStorage.setItem('admCfg',JSON.stringify({owner:CFG.owner,repo:CFG.repo,branch:CFG.branch}));
 try{await load();if($('#remember').checked)localStorage.setItem('admTok',token);else sessionStorage.setItem('admTok',token);start()}
 catch(err){token='';localStorage.removeItem('admTok');sessionStorage.removeItem('admTok');showLogin();$('#loginErr').textContent=err.status===401?'That token didn\'t work. Check it and try again.':err.status===404?'Couldn\'t find the repository or content file. Check the token can read '+CFG.owner+'/'+CFG.repo+'.':'Couldn\'t connect: '+err.message}}
function showLogin(){$('#app').hidden=true;$('#login').hidden=false;$('#repoName').textContent=CFG.owner+'/'+CFG.repo;$('#cfgOwner').value=CFG.owner;$('#cfgRepo').value=CFG.repo;$('#cfgBranch').value=CFG.branch}
function start(){$('#login').hidden=true;$('#app').hidden=false;side();show(cur);mark()}
function side(){let g='',h='';for(const [k,s] of Object.entries(S)){if(s.g!==g){g=s.g;h+=`<h4>${g}</h4>`}const n=s.path?(get(data,s.path)||[]).length:'';h+=`<button type="button" data-k="${k}" aria-current="${k===cur}">${s.label}<em>${n}</em></button>`}
 h+=`<h4>Account</h4><button type="button" id="out">Sign out</button><button type="button" id="site">Open the live site</button>`;$('#side').innerHTML=h;
 $$('#side [data-k]').forEach(b=>b.onclick=()=>{cur=b.dataset.k;openIdx=-1;filter='';show(cur);side();$('#side').classList.remove('on')});
 $('#out').onclick=()=>{if(dirty()&&!confirm('You have unsaved changes. Sign out anyway?'))return;localStorage.removeItem('admTok');sessionStorage.removeItem('admTok');token='';data=null;showLogin()};
 $('#site').onclick=()=>open('/','_blank')}
function field(v,[k,label,type='text',opt,hint]){const id='f_'+k;let inp;
 if(type==='sel'){opt=opt||[];inp=`<select id="${id}" data-k="${k}" data-t="sel">${opt.map(([a,b])=>`<option value="${esc(a)}"${String(v??'')===String(a)?' selected':''}>${esc(b)}</option>`).join('')}</select>`;hint=hint||''}
 else if(type==='area')inp=`<textarea id="${id}" data-k="${k}">${esc(v)}</textarea>`,hint=opt;
 else if(type==='lines')inp=`<textarea id="${id}" data-k="${k}" data-t="lines">${esc((v||[]).join('\n'))}</textarea>`,hint=opt;
 else if(type==='num')inp=`<input id="${id}" data-k="${k}" data-t="num" type="number" value="${esc(v)}">`,hint=opt;
 else if(type==='month')inp=`<input id="${id}" data-k="${k}" type="month" value="${esc(v)}">`,hint=opt;
 else if(type==='img')inp=`<div class="img"><img src="/${esc(v)}" alt=""><input id="${id}" data-k="${k}" value="${esc(v)}"><button type="button" class="up" data-for="${id}">Upload</button></div>`,hint='Path of an image in the site, like img/keepit.svg';
 else if(type==='rows')inp=`<div class="rows" id="${id}" data-k="${k}" data-t="rows">${(v||[]).map(r=>rowH(r)).join('')}</div><button type="button" class="ghost addrow" data-for="${id}" style="margin-top:6px">Add a row</button>`,hint='Sample lines on the phone screen. Colour: green, yellow or red.';
 else inp=`<input id="${id}" data-k="${k}" data-t="${type}" value="${esc(v)}">`,hint=opt;
 return `<label for="${id}">${label}${hint?`<small>${esc(hint)}</small>`:''}</label>${inp}`}
const rowH=r=>`<div><input placeholder="Label" value="${esc(r.label)}"><input placeholder="Value" value="${esc(r.value)}"><select>${[['g','Green'],['y','Yellow'],['r','Red']].map(([a,b])=>`<option value="${a}"${r.tone===a?' selected':''}>${b}</option>`).join('')}</select><button type="button" class="danger" aria-label="Remove row">&times;</button></div>`;
function read(box,s){const o={};let ok=true;
 box.querySelectorAll('[data-k]').forEach(e=>{const k=e.dataset.k,t=e.dataset.t;let v;
  if(t==='rows')v=[...e.children].map(d=>{const [a,b,c]=d.querySelectorAll('input,select');return {label:a.value,value:b.value,tone:c.value}}).filter(r=>r.label||r.value);
  else if(t==='lines')v=e.value.split('\n').map(x=>x.trim()).filter(Boolean);
  else if(t==='num')v=+e.value||0;
  else v=e.value;
  if(t==='re'){try{new RegExp(v);e.classList.remove('bad')}catch(x){ok=false;e.classList.add('bad')}}
  o[k]=v});
 if(o.level!=null&&s.path==='skills.list')o.level=+o.level;if(o.lane!=null)o.lane=+o.lane;return ok?o:null}
function wire(box,onSave){
 box.querySelectorAll('.addrow').forEach(b=>b.onclick=()=>{$('#'+b.dataset.for).insertAdjacentHTML('beforeend',rowH({label:'',value:'',tone:'g'}));wireRows(box)});wireRows(box);
 box.querySelectorAll('.up').forEach(b=>b.onclick=()=>pick('image/*',async f=>{const p='public/img/'+f.name.replace(/[^\w.\-]/g,'-');await upload(p,f);const i=$('#'+b.dataset.for);i.value=p.slice(7);i.previousElementSibling.src='/'+p.slice(7);onSave&&onSave(true)}));
 box.querySelectorAll('input,textarea,select').forEach(e=>e.addEventListener('input',()=>onSave&&onSave()))}
const wireRows=box=>box.querySelectorAll('.rows button').forEach(b=>b.onclick=()=>{b.parentElement.remove();box.dispatchEvent(new Event('input'))});
function show(k){const s=S[k],m=$('#main');
 if(s.files){m.innerHTML=`<div class="head"><div><h2>${s.label}</h2><p>Replace a file on the site. It's saved to GitHub straight away and goes live in about a minute. Resume and cover letter PDFs are made automatically from the resume pages, so they don't need uploading.</p></div></div><div class="files">${FILES.map(([p,l,t,h],i)=>`<div class="file"><b>${l}</b><p>${h}${p?'<br>'+p.slice(7):''}</p><button type="button" class="pri" data-i="${i}">Upload</button></div>`).join('')}</div>`;
  m.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{const [p,l,t]=FILES[+b.dataset.i];pick(t,async f=>{const path=p||'public/img/'+f.name.replace(/[^\w.\-]/g,'-');await upload(path,f);toast(`${esc(l)} uploaded as <b>${esc(path.slice(7))}</b>. Live in about a minute.`,8000)})});return}
 if(s.obj){const o=get(data,s.obj);m.innerHTML=`<div class="head"><div><h2>${s.label}</h2><p>${s.help}</p></div></div><div class="panel" id="objF">${s.f.map(f=>field(o[f[0]],f)).join('')}</div>`;
  wire($('#objF'),()=>{const v=read($('#objF'),s);if(v){Object.assign(o,v);mark()}});return}
 const L=get(data,s.path);const q=filter.toLowerCase();
 m.innerHTML=`<div class="head"><div><h2>${s.label}</h2><p>${s.help}</p></div><div class="tools">${L.length>8?`<input type="search" id="flt" placeholder="Search" value="${esc(filter)}">`:''}<button type="button" class="pri" id="add">Add new</button></div></div><div class="list" id="list">${L.map((x,i)=>{const t=s.t(x),sb=s.s?s.s(x):'';if(q&&!(t+' '+sb).toLowerCase().includes(q))return '';
  return `<div class="item${i===openIdx?' open':''}" data-i="${i}"><span class="n">${i+1}</span><div class="t"><b>${esc(t||'(empty)')}</b>${sb?`<span>${esc(sb)}</span>`:''}</div><div class="b"><button type="button" data-a="up" aria-label="Move up" ${i?'':'disabled'}>&uarr;</button><button type="button" data-a="dn" aria-label="Move down" ${i<L.length-1?'':'disabled'}>&darr;</button><button type="button" data-a="ed">${i===openIdx?'Close':'Edit'}</button><button type="button" data-a="del" class="danger" aria-label="Delete">Delete</button></div></div>${i===openIdx?`<div class="form" id="itF">${s.f.map(f=>field(x[f[0]],f)).join('')}<div class="foot"><button type="button" class="pri" id="done">Done</button><button type="button" class="ghost" id="dup">Duplicate</button></div></div>`:''}`}).join('')||'<p class="empty">Nothing here yet.</p>'}</div>`;
 const fl=$('#flt');if(fl){fl.oninput=()=>{filter=fl.value;const p=fl.selectionStart;show(k);const n=$('#flt');n.focus();n.setSelectionRange(p,p)}}
 $('#add').onclick=()=>{L.push(JSON.parse(JSON.stringify(s.blank)));openIdx=L.length-1;filter='';mark();side();show(k);$('#itF').scrollIntoView({behavior:'smooth',block:'center'})};
 m.querySelectorAll('.item').forEach(el=>{const i=+el.dataset.i;el.querySelector('.t').onclick=()=>{openIdx=openIdx===i?-1:i;show(k)};
  el.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>{const a=b.dataset.a;
   if(a==='ed'){openIdx=openIdx===i?-1:i;show(k);return}
   if(a==='del'){if(!confirm('Delete "'+s.t(L[i]).slice(0,60)+'"?'))return;L.splice(i,1);openIdx=-1}
   if(a==='up'){[L[i-1],L[i]]=[L[i],L[i-1]];openIdx=openIdx===i?i-1:openIdx}
   if(a==='dn'){[L[i+1],L[i]]=[L[i],L[i+1]];openIdx=openIdx===i?i+1:openIdx}
   mark();side();show(k)})});
 const F=$('#itF');if(F){const upd=()=>{const v=read(F,s);if(v){Object.assign(L[openIdx],v);mark();const it=m.querySelector(`.item[data-i="${openIdx}"] .t`);it.innerHTML=`<b>${esc(s.t(L[openIdx])||'(empty)')}</b>${s.s?`<span>${esc(s.s(L[openIdx]))}</span>`:''}`}};
  wire(F,upd);F.addEventListener('input',upd);$('#done').onclick=()=>{openIdx=-1;show(k)};$('#dup').onclick=()=>{L.splice(openIdx+1,0,JSON.parse(JSON.stringify(L[openIdx])));openIdx++;mark();side();show(k)}}}
function pick(accept,cb){const i=document.createElement('input');i.type='file';i.accept=accept;i.onchange=()=>{const f=i.files[0];if(!f)return;if(f.size>20e6){toast('That file is over 20 MB. Please pick a smaller one.');return}cb(f).catch(e=>toast('Upload failed: '+esc(e.message),8000))};i.click()}
async function upload(path,file){toast('Uploading '+esc(file.name)+'...',0);let s;try{s=(await gh('/contents/'+path+'?ref='+CFG.branch)).sha}catch(e){}
 const b=new Uint8Array(await file.arrayBuffer());await gh('/contents/'+path,{method:'PUT',body:JSON.stringify({message:'Upload '+path.slice(7)+' from admin',content:b64e(b),branch:CFG.branch,...(s?{sha:s}:{})})});toast('Uploaded '+esc(path.slice(7)))}
async function save(){if(!dirty())return;$('#save').disabled=true;toast('Saving to GitHub...',0);
 try{const r=await gh('/contents/'+CFG.path,{method:'PUT',body:JSON.stringify({message:'Update site content from admin',content:b64e(JSON.stringify(data,null,1)+'\n'),sha,branch:CFG.branch})});
  sha=r.content.sha;saved=JSON.stringify(data);localStorage.removeItem('siteDraft');mark();
  toast(`Saved. The live site updates in about a minute. <a href="https://github.com/${CFG.owner}/${CFG.repo}/actions" target="_blank" rel="noopener">Watch it deploy</a>`,10000)}
 catch(e){$('#save').disabled=false;toast(e.status===409?'Someone changed the content on GitHub since you opened it. Reload the page, then make your change again.':'Save failed: '+esc(e.message),10000)}}
$('#save').onclick=save;
$('#undo').onclick=()=>{if(!confirm('Throw away all unsaved changes?'))return;data=JSON.parse(saved);localStorage.removeItem('siteDraft');openIdx=-1;mark();side();show(cur)};
$('#preview').onclick=()=>{localStorage.setItem('siteDraft',JSON.stringify(data));open('/?preview=1','_blank')};
$('#menu').onclick=()=>$('#side').classList.toggle('on');
$('#loginF').onsubmit=login;
addEventListener('keydown',e=>{if((e.metaKey||e.ctrlKey)&&e.key==='s'){e.preventDefault();save()}});
if(token)login();else showLogin();
})();

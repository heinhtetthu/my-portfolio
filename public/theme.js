// Colour themes. Keeps each colour's lightness (so contrast stays the same) and moves its hue and saturation
// into the theme's family: deep (dark backgrounds), mid, light (text and cards), accent (was teal/mint), gold.
(()=>{
const T=window.THEMES={
 dusk:null, // the original plum sunset
 nova:{name:'Night globe',deep:[232,58],mid:[258,42],light:[224,38],accent:[186,88],gold:[46,95]},
 dubai:{name:'Desert and sea',deep:[202,52],mid:[24,48],light:[36,62],accent:[176,62],gold:[40,85]},
 singapore:{name:'Marina night',deep:[228,48],mid:[318,38],light:[338,58],accent:[192,70],gold:[45,90]},
 malaysia:{name:'Rainforest gold',deep:[152,42],mid:[140,26],light:[44,58],accent:[42,82],gold:[48,90]},
 thailand:{name:'Temple gold',deep:[258,38],mid:[28,58],light:[42,66],accent:[162,52],gold:[45,92]}
};
const toHsl=h=>{let r=parseInt(h.slice(0,2),16)/255,g=parseInt(h.slice(2,4),16)/255,b=parseInt(h.slice(4,6),16)/255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2;let s=0,hu=0;
 if(mx!==mn){const d=mx-mn;s=l>.5?d/(2-mx-mn):d/(mx+mn);hu=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4;hu*=60}return [hu,s,l]};
const toHex=(h,s,l)=>{const k=n=>(n+h/30)%12,a=s*Math.min(l,1-l),f=n=>l-a*Math.max(-1,Math.min(k(n)-3,9-k(n),1));return [f(0),f(8),f(4)].map(x=>Math.round(x*255).toString(16).padStart(2,'0')).join('')};
const cache={};
function map(hex,t){hex=hex.toLowerCase();if(hex.length===3)hex=hex.replace(/./g,c=>c+c);const key=hex;if(cache[key])return cache[key];
 const [h,s,l]=toHsl(hex);let out=hex;
 if(s>.08&&l>.04&&l<.97){let fam;
  if(h>=150&&h<=200)fam='accent';else if(h>=38&&h<=60&&s>.6)fam='gold';else fam=l<.33?'deep':l<.66?'mid':'light';
  const [nh,ns]=t[fam];out=toHex(nh,Math.min(1,ns/100*(fam==='light'?Math.max(.6,s+.2):1)),l)}
 return cache[key]=out}
const RE=/#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})(?![0-9a-fA-F])/g;
const swap=(str,t)=>str.replace(RE,(m,h)=>'#'+map(h,t));
const ATTR=['fill','stroke','stop-color','style','color'];
function paint(el,t){if(el.nodeType!==1||el.closest('#apps'))return;for(const a of ATTR){const v=el.getAttribute(a);if(v&&v.includes('#'))el.setAttribute(a,swap(v,t))}}
window.applyTheme=async key=>{const t=T[key];if(!t){document.documentElement.classList.remove('thm-wait');return}
 for(const k in cache)delete cache[k];
 const link=document.querySelector('link[href="/style.css"]');
 try{const css=await (await fetch('/style.css')).text();const st=document.createElement('style');st.id='theme';st.textContent=swap(css,t);link.after(st);link.disabled=true}catch(e){}
 document.querySelectorAll('*').forEach(e=>paint(e,t));
 new MutationObserver(ms=>{for(const m of ms){if(m.type==='attributes')continue;m.addedNodes.forEach(n=>{if(n.nodeType===1){paint(n,t);n.querySelectorAll&&n.querySelectorAll('*').forEach(e=>paint(e,t))}})}}).observe(document.body,{childList:true,subtree:true});
 const mc=document.querySelector('meta[name="theme-color"]');if(mc)mc.content=swap(mc.content,t);
 const F={dubai:'Marcellus',singapore:'Space+Grotesk:wght@400;500;600',malaysia:'Fraunces:opsz,wght@9..144,600',thailand:'Prompt:wght@500'}[key];
 if(F){const l=document.createElement('link');l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family='+F+'&display=swap';document.head.append(l)}
 document.documentElement.dataset.theme=key;document.documentElement.classList.remove('thm-wait')};
})();

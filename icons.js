/* تِبيان — أيقونات SVG بدل الإيموجي (واجهة فقط؛ إيموجي محتوى الألعاب يبقى كما هو) */
(()=>{
const I={
check:['M20 6 9 17l-5-5'],x:['M18 6 6 18M6 6l12 12'],
users:['M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2','c:9,7,4','M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8'],
calendar:['r:3,4,18,18,2','M16 2v4M8 2v4M3 10h18'],ban:['c:12,12,10','M4.9 4.9l14.2 14.2'],
vol:['M11 5 6 9H2v6h4l5 4z','M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14'],volx:['M11 5 6 9H2v6h4l5 4z','M22 9l-6 6M16 9l6 6'],
clock:['c:12,12,10','M12 6v6l4 2'],undo:['M3 7v6h6','M3 13a9 9 0 1 0 3-7.7L3 8'],
clip:['r:8,2,8,4,1','M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2'],
bookmark:['M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z'],
bell:['M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9','M10.3 21a2 2 0 0 0 3.4 0'],
belloff:['M8.7 3A6 6 0 0 1 18 8c0 2.2.3 4 .8 5.4M17 17H3s3-2 3-9c0-.5.1-1 .2-1.5','M10.3 21a2 2 0 0 0 3.4 0M2 2l20 20'],
refresh:['M21 12a9 9 0 0 0-9-9 9.8 9.8 0 0 0-6.7 2.7L3 8','M3 3v5h5','M3 12a9 9 0 0 0 9 9 9.8 9.8 0 0 0 6.7-2.7L21 16','M16 16h5v5'],
mosque:['M3 21h18M5 21v-7a7 7 0 0 1 14 0v7M12 3v4M10 21v-4a2 2 0 0 1 4 0v4'],
book:['M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z','M20 17v4H6.5A2.5 2.5 0 0 1 4 18.5'],
dl:['M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3'],
eye:['M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z','c:12,12,3'],
eyeoff:['M9.9 4.2A9 9 0 0 1 12 5c6.4 0 10 7 10 7a13 13 0 0 1-1.7 2.7M6.6 6.6A13.5 13.5 0 0 0 2 12s3.6 7 10 7a9.7 9.7 0 0 0 5.4-1.6M2 2l20 20'],
save:['M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z','M17 21v-8H7v8M7 3v5h8'],
trash:['M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2'],
moon:['M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z'],
star:['M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z'],
zap:['M13 2 3 14h9l-1 8 10-12h-9z'],lock:['r:3,11,18,11,2','M7 11V7a5 5 0 0 1 10 0v4'],
link:['M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7'],
folder:['M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.7-.9l-.8-1.2A2 2 0 0 0 7.9 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2z'],
pin:['M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0','c:12,10,3'],
sun:['c:12,12,4','M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4'],
user:['M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2','c:12,7,4'],
gear:['c:12,12,3','M12 1v3M12 20v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M1 12h3M20 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1'],
drop:['M12 22a7 7 0 0 0 7-7c0-4-7-13-7-13S5 11 5 15a7 7 0 0 0 7 7z'],
print:['M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2','r:6,14,12,8,0'],
pencil:['M17 3a2.8 2.8 0 0 1 4 4L7.5 20.5 2 22l1.5-5.5z'],chart:['M3 3v18h18M7 16v-6M12 16V6M17 16v-3'],
home:['M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z'],
flame:['M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.4-.5-2-1-3-1.1-2.1-.2-4 2-6 .5 2.5 2 4.9 4 6.5s3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.2.4-2.4 1-3a2.5 2.5 0 0 0 2.500 2.500z'],
spark:['M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z'],
award:['c:12,8,6','M15.5 13.5 17 22l-5-3-5 3 1.5-8.5'],
trophy:['M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16M10 14.7V17c0 .6-.5 1-1.2 1.2C7.8 18.6 7 20.2 7 22M14 14.7V17c0 .6.5 1 1.2 1.2 1 .4 1.8 2 1.8 3.8M18 2H6v7a6 6 0 0 0 12 0z'],
game:['M6 12h4M8 10v4M15 13h.01M18 11h.01','M17.3 5H6.7a4 4 0 0 0-3.9 3.2L1.5 17a2.5 2.5 0 0 0 4.3 2l1.7-2h9l1.7 2a2.5 2.5 0 0 0 4.3-2l-1.3-8.8A4 4 0 0 0 17.3 5z'],
phones:['M3 14v-2a9 9 0 0 1 18 0v2','M21 19a2 2 0 0 1-2 2h-1v-7h3zM3 19a2 2 0 0 0 2 2h1v-7H3z'],
alert:['M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z','M12 9v4M12 17h.01'],
bulb:['M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.7.6 1 1.4 1 2.3h6c0-.9.3-1.7 1-2.3A7 7 0 0 0 12 2z'],
key:['c:7.5,15.5,4.5','M10.7 12.3 21 2M16 7l3 3'],help:['c:12,12,10','M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01'],
coin:['c:12,12,10','M12 6v12M15 9.500a3 2 0 0 0-3-1.500c-1.700 0-3 .8-3 2s1.300 1.800 3 2 3 .8 3 2-1.300 2-3 2a3 2 0 0 1-3-1.500'],
gift:['r:3,8,18,4,0','M12 8v14M19 12v9H5v-9M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5'],
compass:['c:12,12,10','M16.2 7.8 14 14l-6.2 2.2L10 10z'],map:['M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15'],
scale:['M12 3v18M5 21h14M3 7h18M6 7l-3 7a3 3 0 0 0 6 0zM18 7l-3 7a3 3 0 0 0 6 0z'],shield:['M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z'],
heart:['M19 14c1.500-1.500 3-3.200 3-5.500A5.500 5.500 0 0 0 16.500 3c-1.800 0-3 .5-4.500 2-1.500-1.500-2.700-2-4.500-2A5.500 5.500 0 0 0 2 8.500c0 2.300 1.500 4 3 5.500l7 7z'],
cloud:['M17.5 19H9a7 7 0 1 1 6.7-9h1.8a4.5 4.5 0 1 1 0 9z'],utensils:['M3 2v7a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2V2M6 2v20M21 15V2a5 5 0 0 0-5 5v6a2 2 0 0 0 2 2zM18 15v7'],shirt:['M20.4 5.3 16 3a4 4 0 0 1-8 0L3.6 5.3a1 1 0 0 0-.5 1.2l1 3.1a1 1 0 0 0 1 .7H7V21h10V10.3h1.9a1 1 0 0 0 1-.7l1-3.1a1 1 0 0 0-.5-1.2z'],car:['M3 13l2-6h14l2 6v5H3zM3 13h18','c:7.5,16,.5','c:16.5,16,.5','M5 18v2M19 18v2'],steth:['M6 3v6a5 5 0 0 0 10 0V3M6 3H5M16 3h1M11 14v2a4 4 0 0 0 8 0v-1','c:19,13,2'],
sunrise:['M12 2v6M4.9 10.9l1.4 1.4M2 18h2M20 18h2M17.7 12.3l1.4-1.4M22 22H2M16 18a4 4 0 0 0-8 0M8 6l4-4 4 4']};
const M={check:'✅',x:'❌',users:'👥🤝',calendar:'📅📆',ban:'🚫',vol:'🔊',volx:'🔇',clock:'⏳🕒',clip:'📋',bookmark:'🔖',bell:'🔔',belloff:'🔕',refresh:'🔄',mosque:'🕌',book:'📖📚📜',dl:'📥',eye:'👁',eyeoff:'🙈',save:'💾',trash:'🗑',moon:'🌙',star:'⭐🌟',zap:'⚡',lock:'🔒',link:'🔗',folder:'📂',pin:'📍',sun:'🔆☀',user:'👤',drop:'💧',print:'🖨',pencil:'✏',chart:'📊',home:'🏠',flame:'🔥',spark:'🎉✨💫',award:'🏅🥇🥈🥉',trophy:'🏆',game:'🎮',phones:'🎧',alert:'⚠',bulb:'💡',key:'🔑',help:'❓',coin:'💰',gift:'🎁',compass:'🧭',map:'🗺',scale:'⚖',shield:'🛡',gear:'⚙',cloud:'☁',utensils:'🍽',shirt:'👕',car:'🚗',steth:'🩺',heart:'❤💖💗💛🤍🤲',sunrise:'🌅🌇🌄'};
const COL={star:'#f5b301',heart:'#e0568a',flame:'#f97316',drop:'#3b9ae1',check:'#1b9e5a',x:'#d9534f',spark:'#f5b301',award:'#f5b301',trophy:'#f5b301',alert:'#f59e0b',sunrise:'#f59e0b',bulb:'#f5b301',coin:'#f5b301'};
const FILL={star:1,heart:1,flame:1,drop:1};
const map={};for(const k in M)for(const c of M[k])map[c]=k;
const RE=new RegExp('('+Object.keys(map).sort((a,b)=>b.length-a.length).join('|')+')\\ufe0f?','gu');
const NS='http://www.w3.org/2000/svg',cache={};
function svg(n,ch){const s=document.createElementNS(NS,'svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');s.setAttribute('fill',FILL[n]?'currentColor':'none');s.setAttribute('stroke','currentColor');s.setAttribute('stroke-width',FILL[n]?'1.5':'2');s.setAttribute('stroke-linecap','round');s.setAttribute('stroke-linejoin','round');
if(COL[n])s.style.color=COL[n];
for(const e of I[n]){let el;if(e.startsWith('c:')){const[a,b,c]=e.slice(2).split(',');el=document.createElementNS(NS,'circle');el.setAttribute('cx',a);el.setAttribute('cy',b);el.setAttribute('r',c)}else if(e.startsWith('r:')){const[x,y,w,h,r]=e.slice(2).split(',');el=document.createElementNS(NS,'rect');el.setAttribute('x',x);el.setAttribute('y',y);el.setAttribute('width',w);el.setAttribute('height',h);el.setAttribute('rx',r)}else{el=document.createElementNS(NS,'path');el.setAttribute('d',e)}s.appendChild(el)}return s}
const SKIP=/^(SCRIPT|STYLE|TEXTAREA|OPTION|SELECT|TITLE|NOSCRIPT|INPUT|SVG)$/i;
function ok(t){const p=t.parentElement;if(!p||SKIP.test(p.tagName)||p.closest('.tbi,[contenteditable=true]'))return false;if(p.closest('[data-ic]'))return true;return parseFloat(getComputedStyle(p).fontSize)<40}
function conv(t){RE.lastIndex=0;if(!RE.test(t.nodeValue)||!ok(t))return;RE.lastIndex=0;const f=document.createDocumentFragment(),v=t.nodeValue;let i=0,m;
while((m=RE.exec(v))){if(m.index>i)f.appendChild(document.createTextNode(v.slice(i,m.index)));const w=document.createElement('tb-i');w.className='tbi';w.appendChild(svg(map[m[1]]));const h=document.createElement('tb-x');h.textContent=m[0];w.appendChild(h);f.appendChild(w);i=m.index+m[0].length}
if(i<v.length)f.appendChild(document.createTextNode(v.slice(i)));t.replaceWith(f)}
function scan(r){if(r.nodeType===3){conv(r);return}if(r.nodeType!==1||SKIP.test(r.tagName)||r.classList.contains('tbi'))return;const w=document.createTreeWalker(r,4),a=[];while(w.nextNode())a.push(w.currentNode);a.forEach(conv)}
const st=document.createElement('style');st.textContent='.tbi{display:inline-flex;position:relative;vertical-align:-.2em;line-height:0}.tbi svg{width:1.15em;height:1.15em}.tbi tb-x{position:absolute;width:0;height:0;overflow:hidden;font-size:0}[data-ic=mono] .tbi svg{color:inherit!important}';document.head.appendChild(st);
let q=0;const mo=new MutationObserver(ms=>{if(q)return;q=1;requestAnimationFrame(()=>{mo.disconnect();try{ms.forEach(m=>{if(m.type==='characterData')conv(m.target);else m.addedNodes.forEach(scan)})}catch(e){}mo.observe(document.body,{childList:true,subtree:true,characterData:true});q=0})});
function start(){scan(document.body);mo.observe(document.body,{childList:true,subtree:true,characterData:true})}
document.body?start():document.addEventListener('DOMContentLoaded',start);
})();

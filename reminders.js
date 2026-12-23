/* تذكيرات تِبيان: شريط خفيف + إشعار لما التطبيق يكون في الخلفية */
(function(){
const KEY='tb_dhikr_v1';
const LIST=['سبحان الله وبحمده','أستغفر الله وأتوب إليه','سبحان الله العظيم','لا حول ولا قوة إلا بالله','اللهم صلِّ وسلم على نبينا محمد','اللهم أعنّي على ذكرك وشكرك وحسن عبادتك'];
let c={morning:true,evening:true,random:true,quiet:true,sound:false,notify:false,am:'07:00',pm:'17:00',every:3,qs:'23:00',qe:'06:00',dm:'',de:'',last:Date.now()};
try{Object.assign(c,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(c))}catch(e){}};save();
const css=document.createElement('style');
css.textContent=`#tbDh{position:fixed;left:12px;right:12px;top:calc(10px + env(safe-area-inset-top,0px));max-width:430px;margin:auto;z-index:99999;display:flex;align-items:center;gap:10px;padding:10px 18px;border:0;border-radius:999px;background:#10302b;color:#fff;box-shadow:0 8px 24px #0004;cursor:pointer;font:700 17px/1.9 Amiri,serif;animation:tbIn .35s ease;direction:rtl}
#tbDh span.t{flex:1;text-align:right}
@keyframes tbIn{from{opacity:0;transform:translateY(-16px)}}
#tbSet{position:fixed;inset:0;z-index:99998;background:#0005;display:flex;align-items:center;justify-content:center;padding:16px;direction:rtl}
#tbSet>div{background:var(--surface,#fff);color:var(--text,#1c2a26);border-radius:16px;padding:12px 14px;width:100%;max-width:320px;max-height:90vh;overflow:auto;font:700 13px Tajawal,sans-serif;box-shadow:0 10px 30px #0004}
#tbSet h2{margin:0 0 4px;font-size:15px}#tbSet .r{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:6px;min-height:40px}
#tbSet label{display:flex;align-items:center;gap:8px;min-height:40px}#tbSet .r>span{display:flex;gap:4px;margin-inline-start:auto}
#tbSet input[type=checkbox]{width:18px;height:18px;margin:0}#tbSet input[type=time],#tbSet select{font:inherit;font-size:12px;padding:2px;width:auto;min-width:0;height:30px;margin:0}
#tbSet label{white-space:nowrap}#tbSet input[type=time]{width:84px}#tbSet input[type=time]::-webkit-calendar-picker-indicator{display:none}
#tbSet .f{display:flex;gap:8px;margin-top:8px}#tbSet button{flex:1;height:36px;border:0;border-radius:10px;background:#0f4a43;color:#fff;font:700 13px Tajawal,sans-serif}
#tbAboutSide{display:none}
@media(min-width:900px){#tbSet{background:none;align-items:flex-start;justify-content:flex-end;padding:72px 0 0 0}#tbSet>div{margin-left:40px;max-width:340px}
html body #bnMore{display:none!important}html body #bottomNav #tbAboutSide{display:flex}}`;
document.head.appendChild(css);
let timer;
const close=()=>{clearTimeout(timer);const e=document.getElementById('tbDh');if(e)e.remove()};
function reading(){if(document.getElementById('tbAuth'))return true;const m=document.getElementById('mushafZone');return !!(m&&m.getClientRects().length)}
function beep(){try{const a=new AudioContext(),o=a.createOscillator(),g=a.createGain();o.connect(g);g.connect(a.destination);o.frequency.value=660;g.gain.value=.05;o.start();o.stop(a.currentTime+.15)}catch(e){}}
function toast(t){close();const b=document.createElement('button');b.id='tbDh';b.type='button';b.title='اضغط للإخفاء';
 b.innerHTML='<span aria-hidden="true">🌿</span><span class="t" role="status"></span>';
 b.querySelector('.t').textContent=t;b.onclick=close;document.body.appendChild(b);timer=setTimeout(close,6000);if(c.sound)beep()}
async function send(t){
 if(document.hidden){if(c.notify&&window.Notification&&Notification.permission==='granted'){try{const r=await navigator.serviceWorker.ready;await r.showNotification('تِبيان',{body:t,icon:'icon-192.png',tag:'tb-dhikr',silent:!c.sound,dir:'rtl'});return true}catch(e){}}return false}
 if(reading())return false;toast(t);return true}
const mins=s=>{const[h,m]=s.split(':').map(Number);return h*60+m};
function quiet(n){if(!c.quiet)return false;const a=mins(c.qs),b=mins(c.qe);return a>b?(n>=a||n<b):(n>=a&&n<b)}
let busy=false;
async function tick(){if(busy)return;busy=true;try{
 const d=new Date(),n=d.getHours()*60+d.getMinutes(),day=d.toDateString();if(quiet(n))return;
 for(const[on,time,k,text]of[[c.morning,c.am,'dm','أذكار الصباح 🌿 خد دقيقتين لنفسك'],[c.evening,c.pm,'de','أذكار المساء 🌙 خد دقيقتين لنفسك']]){
  if(on&&c[k]!==day&&n>=mins(time)&&n<mins(time)+180){if(await send(text)){c[k]=day;c.last=Date.now();save()}return}}
 if(c.random&&Date.now()-c.last>=c.every*3600000){if(await send(LIST[Math.floor(Math.random()*LIST.length)])){c.last=Date.now();save()}}
}finally{busy=false}}
function settings(){const w=document.createElement('div');w.id='tbSet';
 const ck=k=>`<input type="checkbox" data-k="${k}" ${c[k]?'checked':''}>`,tm=(k,l)=>`<input type="time" aria-label="${l}" data-k="${k}" value="${c[k]}">`;
 const row=(k,l,x='')=>`<div class="r"><label>${ck(k)}${l}</label><span>${x}</span></div>`;
 w.innerHTML=`<div role="dialog" aria-label="التذكيرات"><h2>🔔 التذكيرات</h2>${row('morning','أذكار الصباح',tm('am','ميعاد الصباح'))}${row('evening','أذكار المساء',tm('pm','ميعاد المساء'))}${row('random','أدعية متفرقة',`<select aria-label="كل كام ساعة" data-k="every">${[1,2,3,4,6].map(h=>`<option value="${h}" ${c.every==h?'selected':''}>كل ${h} س</option>`).join('')}</select>`)}${row('quiet','وقت الهدوء',tm('qs','من')+tm('qe','إلى'))}${row('sound','صوت خفيف')}${row('notify','إشعار في الخلفية')}<div class="f"><button type="button" data-a="try">جرّب</button><button type="button" data-a="ok">تم</button></div></div>`;
 w.onchange=async e=>{const el=e.target,k=el.dataset.k;if(!k)return;c[k]=el.type==='checkbox'?el.checked:k==='every'?+el.value:(el.value||c[k]);
  if(k==='notify'&&c.notify){const p=window.Notification?await Notification.requestPermission():'denied';if(p!=='granted'){c.notify=el.checked=false;toast('الإشعارات مش مسموحة على الجهاز')}}save()};
 w.onclick=e=>{const a=e.target.dataset.a;if(a==='try'){w.remove();toast(LIST[0])}else if(a==='ok'||e.target===w)w.remove()};
 document.body.appendChild(w)}
const host=document.querySelector('.header-tools');
if(host){const b=document.createElement('button');b.id='tbBell';b.type='button';b.className='icon-btn';b.title='التذكيرات';b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5a2.2 2.2 0 0 0 4 0"/></svg>';b.setAttribute('aria-label','التذكيرات');b.onclick=settings;host.appendChild(b)}
function addAbout(){if(document.getElementById('tbAboutSide'))return;const side=document.querySelector('.tb-side-inner'),ref=side&&side.querySelector('[data-go="appointments"]');
if(ref){const x=document.createElement('button');x.type='button';x.id='tbAboutSide';x.className=ref.className.replace('active','');x.innerHTML='<span aria-hidden="true">ⓘ</span><span>عن التطبيق</span>';x.onclick=e=>{e.stopPropagation();if(window.tbAbout)window.tbAbout()};side.appendChild(x)}}
setInterval(addAbout,1000);
setInterval(tick,30000);setTimeout(tick,4000);document.addEventListener('visibilitychange',tick);
})();

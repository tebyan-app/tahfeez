(function(){
'use strict';
var nav=document.getElementById('bottomNav'); if(!nav) return;
if(innerWidth<900){document.body.classList.remove('gsb-on');return}
var $=function(s){return document.querySelector(s)};
var css=`
#gsb{position:fixed;top:12px;bottom:12px;right:6px;width:52px;z-index:85;display:flex;flex-direction:column;padding:10px 5px;border-radius:28px;color:#fff;background:linear-gradient(165deg,#0f4a43f2,#0a332ef5 60%,#123a35f2);backdrop-filter:blur(14px) saturate(1.3);-webkit-backdrop-filter:blur(14px) saturate(1.3);border:1px solid #ffffff38;box-shadow:0 16px 38px rgba(8,28,24,.36),inset 0 1px #ffffff38;transition:width .36s cubic-bezier(.3,1.2,.5,1),transform .28s ease;direction:rtl}
#gsb.wide{width:262px;padding:12px 10px}
#gsb button{font:inherit;color:inherit;background:none;border:0;cursor:pointer;margin:0}
#gsb .g{display:flex;align-items:center;gap:11px;width:100%;min-height:39px;flex:none;border-radius:15px;padding:0 9px;white-space:nowrap;overflow:hidden;position:relative;font-size:15px;font-weight:700;text-align:right;justify-content:flex-start!important}
#gsb:not(.wide) .g{justify-content:center!important;gap:0;padding:0}#gsb:not(.wide) .g span{width:0;overflow:hidden}
#gsb .g:hover{background:#ffffff1f}#gsb .g.on{background:#ffffff2e;box-shadow:inset 0 0 0 1px #ffffff59}
#gsb svg{width:21px;height:21px;flex:none;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
#gsb .g span{opacity:0;transform:translateX(-12px);transition:.26s}#gsb.wide .g span{opacity:1;transform:none}
#gsb .sc{flex:1;overflow:hidden auto;scrollbar-width:none;display:flex;flex-direction:column;gap:3px}
#gsb small{font-size:12px;opacity:.7;padding:6px 9px 0;border-top:1px solid #fff3;margin-top:4px}
#gsb:not(.wide) small{font-size:0;padding:0}
#gsb .tg{position:absolute;top:20px;left:-11px;width:26px;height:26px;border-radius:50%;background:#fff;color:#0f4a43;font-size:18px;line-height:1;box-shadow:0 2px 10px rgba(0,0,0,.22)}
#gsb .q{background:linear-gradient(135deg,#c89a42,#b0822d);color:#142824!important;margin-top:8px;font-weight:800}
@media(min-width:900px){body.gsb-on #bottomNav{visibility:hidden!important;pointer-events:none!important}}
html:is(.tb-lite,.tb-perf) #gsb{backdrop-filter:none;-webkit-backdrop-filter:none;background:linear-gradient(165deg,#0f4a43,#0a332e 65%,#123a35)}
@media(max-width:899px){#gsb:not(.wide){transform:translateX(60px);box-shadow:none}#gsb:not(.wide) .tg{left:-24px;top:auto;bottom:108px;width:22px;height:46px;border-radius:12px 0 0 12px;background:var(--h,#0f4a43);color:#fff;opacity:.92;box-shadow:-2px 4px 12px rgba(0,0,0,.22)}}
@media(min-width:900px){#gsb{right:10px}}
@media(min-width:900px){html body.gsb-on:has(>#gsb:not(.wide)){grid-template-columns:64px minmax(0,1fr)!important}html body.gsb-on:has(>#gsb:not(.wide)) #bottomNav{width:64px!important;min-width:0!important;overflow:hidden!important}}
#gsb .g[hidden]{display:none!important}
#gsb .find{flex:none;width:100%;height:38px;margin:0;border-radius:14px;border:1px solid #fff4;background:#ffffff1c;color:#fff;padding:0 12px;font:inherit;font-size:14px}#gsb .find::placeholder{color:#fffb}
#gsb:not(.wide) .find,#gsb.wide .fb{display:none}
#gsb .sub{display:flex;flex-direction:column;flex:none;overflow:hidden;max-height:200px;transition:max-height .35s;border-right:1px solid #fff5;margin-right:19px}
#gsb .grp:not(.open)+.sub{max-height:0;visibility:hidden}
#gsb:not(.wide) .sub{margin:0;border:0;max-height:none;visibility:visible}
#gsb.wide .grp::after{content:'⌄';margin-right:auto;transition:.3s}#gsb.wide .grp.open::after{transform:rotate(180deg)}
#gsb.finding .sub{max-height:none;visibility:visible}#gsb.finding small,#gsb.finding .grp{display:none}
#gsb .nt{display:none;flex:1;flex-direction:column;gap:8px;overflow:auto}#gsb.notes .sc{display:none}#gsb.notes .nt{display:flex}
#gsb .nt p{margin:0;padding:12px;border-radius:16px;background:#ffffff1f;font-size:14px;animation:gsin .4s both}@keyframes gsin{from{opacity:0;transform:translateX(-30px)}}`;
css+='body.night-mode #tbHeroGo,body.night-mode #tbHeroGo svg{color:#0f4a43!important;stroke:#0f4a43}';
css+='@media(min-width:900px){body.gsb-on #bnMore{display:none!important}}';
var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);
var LIST=[['homeScreen','الرئيسية'],['appointments','المواعيد'],
['الحلقة'],['tasksZone','مهام اليوم'],['curriculaZone','المناهج'],['dailySchedule','اليوم'],
['العبادة'],['prayerTimes','الصلاة'],['hisnZone','حصن المسلم'],['mushafZone','المصحف'],
['أدوات'],['teacherZone','المعلم'],['backupTools','النسخ والطباعة'],['trashZone','المحذوفات'],['waterModal','الماء'],['tour','جولة في التطبيق']];
var a=document.createElement('aside');a.id='gsb';a.setAttribute('aria-label','القائمة الجانبية');
a.innerHTML='<button type="button" class="tg" aria-label="فتح وقفل القائمة">‹</button><div class="sc"></div>';
var sc=a.querySelector('.sc'),tg=a.querySelector('.tg');
function target(id){return $('[data-go="'+id+'"]:not(#gsb *)')||$('[data-tab="'+id+'"]:not(#gsb *)')}
function button(label,id){var b=document.createElement('button');b.type='button';b.className='g';b.title=label;b.setAttribute('aria-label',label);
var t=id&&target(id),ic=t&&t.querySelector('svg');b.innerHTML=(ic?ic.outerHTML:'<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>')+'<span>'+label+'</span>';return b}
function icon(d){return '<svg viewBox="0 0 24 24"><path d="'+d+'"/></svg>'}
function extra(label,d,fn){var b=button(label);b.querySelector('svg').outerHTML=icon(d);b.onclick=fn;return b}
function item(x,box){if(!target(x[0]))return;var b=button(x[1],x[0]);b.dataset.id=x[0];
 b.onclick=function(){target(x[0]).click();mark(x[0]);if(innerWidth<900)wide(false)};box.appendChild(b)}
var find=document.createElement('input');find.type='search';find.className='find';find.placeholder='بحث في الأقسام';find.setAttribute('aria-label',find.placeholder);
var findBtn=extra('بحث','M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4',function(){wide(true);setTimeout(function(){find.focus()},50)});findBtn.classList.add('fb');
sc.append(findBtn,find);
var sub=document.createElement('div');sub.className='sub';
[['studentsOverview','قائمة الطلاب'],['recitationPlan','التسميع'],['attendance','الحضور والمتابعة'],['pointsZone','النقاط والألعاب']].forEach(function(x){item(x,sub)});
var grp=extra('الطلاب','M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c0-4 3-6 6-6s6 2 6 6M16 5a3 3 0 0 1 0 6M18 14c2 1 3 3 3 6',function(){
 if(!a.classList.contains('wide')){wide(true);grp.classList.add('open')}else grp.classList.toggle('open');grp.setAttribute('aria-expanded',grp.classList.contains('open'))});
grp.classList.add('grp','open');grp.setAttribute('aria-expanded','true');
LIST.forEach(function(x){
 if(x.length===1){var h=document.createElement('small');h.textContent=x[0];sc.appendChild(h);if(x[0]==='الحلقة')sc.append(grp,sub);return}
 item(x,sc)});
var panel=document.createElement('div');panel.className='nt';a.appendChild(panel);
function txt(q){var e=$(q);return e?e.textContent.trim():''}
function notes(){wide(true);a.classList.add('notes');panel.textContent='';
 panel.appendChild(extra('رجوع','M9 6l6 6-6 6',function(){a.classList.remove('notes')}));
 var chip=[].filter.call(document.querySelectorAll('#homeScreen *'),function(e){return /^\s*مواعيد اليوم:/.test(e.textContent)}).pop();
 [txt('#hmTasksSub'),chip&&chip.textContent].forEach(function(t){if(!t)return;var d=document.createElement('p');d.textContent=t;panel.appendChild(d)});
 var bell=$('#tbBell');if(bell)panel.appendChild(extra('إعدادات التذكيرات','M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4',function(){wide(false);bell.click()}))}
sc.appendChild(document.createElement('small')).textContent='المزيد';
sc.appendChild(extra('التنبيهات','M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4',notes));
sc.appendChild(extra('عن التطبيق','M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5M12 8h.01',function(){wide(false);if(window.tbAbout)window.tbAbout()}));
find.oninput=function(){var v=find.value.trim().replace(/[أإآ]/g,'ا');a.classList.toggle('finding',!!v);
 sc.querySelectorAll('.g:not(.fb)').forEach(function(b){b.hidden=!!v&&b.title.replace(/[أإآ]/g,'ا').indexOf(v)<0})};
/* v304: زر الدخول/الخروج — الأصلي جوه قائمة «المزيد» اللي القائمة الجانبية بتخفيها */
var acc=extra('تسجيل الدخول','M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M10 8l-4 4 4 4M6 12h10',function(){wide(false);var o=$('.tba-nav');if(o)o.click()});
function accSync(){var l=window.tbAuthUser&&window.tbAuthUser()?'تسجيل الخروج':'تسجيل الدخول';acc.title=l;acc.setAttribute('aria-label',l);acc.querySelector('span').textContent=l}
sc.appendChild(acc);accSync();addEventListener('tb-auth',accSync);
var quick=$('#bnQuick');
if(quick){var q=button('إجراء سريع');q.classList.add('q');q.onclick=function(e){e.stopPropagation();wide(false);quick.click()};a.appendChild(q)}
function mark(id){a.querySelectorAll('.g').forEach(function(b){b.classList.toggle('on',b.dataset.id===id)})}
function paint(){var h=$('.app-header');if(!h)return;var c=getComputedStyle(h),m=c.backgroundImage.split('linear-gradient(').pop(),k=c.backgroundImage.indexOf('linear-gradient(')>=0?m.match(/rgba?\([^)]*\)/g):null;
 if(!k&&c.backgroundColor!=='rgba(0, 0, 0, 0)')k=[c.backgroundColor];if(!k)return;
 var solid=function(x){var n=x.match(/[\d.]+/g);return 'rgba('+n[0]+','+n[1]+','+n[2]+',1)'};
 /* الكلام أبيض: لو لون الشريط العلوي فاتح نسيب الخلفية الداكنة الأصلية */
 var light=function(x){var n=x.match(/[\d.]+/g);return .299*n[0]+.587*n[1]+.114*n[2]>140};
 if(light(k[0])||light(k[k.length-1])){a.style.background='';tg.style.removeProperty('--h');return}
 var bg='linear-gradient(165deg,'+solid(k[0])+','+solid(k[k.length-1])+')';a.style.background=bg;tg.style.setProperty('--h',solid(k[0]))}
function wide(v){if(v){paint();accSync()}a.classList.toggle('wide',v);if(!v){a.classList.remove('notes','finding');find.value='';sc.querySelectorAll('.g').forEach(function(b){b.hidden=false})}tg.textContent=v?'›':'‹'}
tg.onclick=function(){wide(!a.classList.contains('wide'))};
document.addEventListener('click',function(e){if(innerWidth<900&&!a.contains(e.target))wide(false)},true);
document.body.appendChild(a);mark('homeScreen');

/* تظهر فقط لما شريط التنقل الأصلي يكون ظاهر (يعني بعد الدخول) */
function sync(){var s=getComputedStyle(nav),show=s.display!=='none';a.style.display=show?'':'none';document.body.classList.toggle('gsb-on',show);
var c=nav.querySelector('.active[data-go]');if(c)mark(c.dataset.go)}
new MutationObserver(sync).observe(nav,{subtree:true,attributes:true,attributeFilter:['class','style']});
var last=document.body.className;new MutationObserver(function(){var n=document.body.className.replace(/\s*gsb-on/,'');if(n!==last){last=n;sync()}}).observe(document.body,{attributes:true,attributeFilter:['class']});
if(innerWidth>=900)wide(true);sync();paint();
var pt;var later=function(){clearTimeout(pt);pt=setTimeout(paint,280)};
var thObs=new MutationObserver(later);
thObs.observe(document.body,{attributes:true,attributeFilter:['class','data-th']});
thObs.observe(document.documentElement,{attributes:true,attributeFilter:['class','data-th']});
document.addEventListener('click',function(e){if(e.target&&e.target.closest&&e.target.closest('#btnPalette,#btnTheme,.th-card,[data-th-pick]'))later()},true);
})();

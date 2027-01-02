(function(){
 if(!window.TibyanAndroid||window.__tbw)return; window.__tbw=1;
 var waiting=[];
 function state(){return TibyanAndroid.notifGranted()?'granted':'denied'}
 window.__np=function(){waiting.splice(0).forEach(function(f){f(state())})};
 var N=function(){};
 Object.defineProperty(N,'permission',{get:state});
 N.requestPermission=function(){return new Promise(function(r){waiting.push(r);TibyanAndroid.askNotif()})};
 window.Notification=N;
 if(window.ServiceWorkerRegistration)ServiceWorkerRegistration.prototype.showNotification=function(){return Promise.resolve()};
 function push(){
  try{
   var prayers=[];
   for(var k=0;k<14;k++){var d=ptDay(k),o={};['fajr','dhuhr','asr','maghrib','isha'].forEach(function(n){o[n]=+d[n]});prayers.push(o);}
   var appts={};
   for(var i=0;i<14;i++){var x=new Date();x.setDate(x.getDate()+i);var iso=getTodayISO(x);
    appts[iso]=getSessionsForDay(getArabicDayName(iso)).filter(function(s){var st=getStudentStartDate(s.name);return !st||iso>=st}).map(function(s){return{name:s.name,from:s.from||''}});}
   TibyanAndroid.update(JSON.stringify({prayers:prayers,appts:appts,dh:JSON.parse(localStorage.getItem('tb_dhikr_v1')||'null'),pn:!!ptState.notify,pre:!!ptState.pre,water:(typeof waterCfg==='function'?waterCfg().mins:60)}));
  }catch(e){console.log('widgets',e)}
 }
 push();setInterval(push,5000);
 document.addEventListener('visibilitychange',push);
 document.addEventListener('click',function(e){
  var a=e.target.closest&&e.target.closest('a[download]'); if(!a||a.href.indexOf('blob:')!==0)return;
  e.preventDefault();var name=a.download;
  fetch(a.href).then(function(r){return r.blob()}).then(function(b){var f=new FileReader();f.onload=function(){TibyanAndroid.save(name,b.type||'application/octet-stream',String(f.result).split(',')[1]||'')};f.readAsDataURL(b)});
 },true);
})();

/* أجواء المواسم — تِبيان */
(function(){
  if(window.tbAmbience||window.top!==window)return; window.tbAmbience=1;
  var D=document,reduce=matchMedia('(prefers-reduced-motion:reduce)').matches;
  var H0=D.documentElement;
  /* الوضع الخفيف: من غير أي مؤثرات */
  function lite(){
    if(H0.classList.contains('tb-lite'))return true;
    var v=null;try{v=localStorage.getItem('tb_lite')}catch(e){}
    if(v!==null)return v==='1';
    var m=navigator.deviceMemory,c=navigator.hardwareConcurrency;return!!((m&&m<=4)||(c&&c<=4));
  }
  function season(){
    var n=new Date(),m=n.getMonth()+1,hm=0,hd=0;
    try{new Intl.DateTimeFormat('en-u-ca-islamic-umalqura',{month:'numeric',day:'numeric'}).formatToParts(n).forEach(function(p){if(p.type==='month')hm=+p.value;if(p.type==='day')hd=+p.value});}catch(e){}
    if(hm===9)return'ramadan';
    if((hm===10&&hd<=3)||(hm===12&&hd>=10&&hd<=13))return'eid';
    if(m===12||m<=2)return'winter';
    if(m>=3&&m<=5)return'spring';
    return'off';
  }
  var cv=D.createElement('canvas'),g=cv.getContext('2d'),W,H,P=[],cur,raf=0;
  cv.setAttribute('aria-hidden','true');
  cv.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:100000';
  var C={eid:['#f2c14e','#1a9a85','#e8785a','#7b6fd6'],spring:['#f4a9bd','#f7c6d0','#fff0f3']};
  function R(a,b){return a+Math.random()*(b-a)}
  function make(top){var k=cur==='ramadan';return{x:R(0,W),y:top?-20:R(0,H),r:k?R(2,6):R(2,5),vx:R(-.3,.3),vy:k?R(.08,.3):R(.5,1.4),a:R(0,6.28),s:R(.01,.04),c:(C[cur]||[])[Math.random()*(C[cur]||[]).length|0]}}
  function size(){var d=Math.min(devicePixelRatio||1,2),ow=W,oh=H;W=innerWidth;H=innerHeight;cv.width=W*d;cv.height=H*d;g.setTransform(d,0,0,d,0,0);if(ow&&oh)P.forEach(function(p){p.x*=W/ow;p.y*=H/oh})}
  function shape(g,p){
    var x=p.x,y=p.y,r=p.r,i;
    g.beginPath();
    if(cur==='winter'){g.fillStyle='rgba(255,255,255,.92)';g.shadowColor='rgba(70,120,170,.55)';g.shadowBlur=4;g.arc(x,y,r,0,7);g.fill();}
    else if(cur==='ramadan'){g.fillStyle='rgba(240,196,90,.95)';g.shadowColor='#f0c45a';g.shadowBlur=10;
      for(i=0;i<8;i++){var t=i*Math.PI/4,q=i%2?r*.45:r*1.5;g.lineTo(x+Math.cos(t)*q,y+Math.sin(t)*q)}g.fill();}
    else{g.shadowBlur=0;g.fillStyle=p.c;if(cur==='eid'){g.save();g.translate(x,y);g.rotate(p.a*2);g.fillRect(-r,-r/2,r*2.2,r);g.restore()}else{g.ellipse(x,y,r*1.4,r*.8,p.a,0,7);g.fill()}}
  }
  var SP={};
  function sprite(p){
    var k=cur+(p.c||'');if(SP[k])return SP[k];
    var c=D.createElement('canvas');c.width=c.height=64;var x=c.getContext('2d');
    shape(x,{x:32,y:32,r:12,a:0,c:p.c});return SP[k]=c;
  }
  function draw(p){
    var s=p.r*64/12;
    if(cur==='winter')g.drawImage(sprite(p),p.x-s/2,p.y-s/2,s,s);
    else if(cur==='ramadan'){g.globalAlpha=.75+.25*Math.sin(p.a*3);g.drawImage(sprite(p),p.x-s/2,p.y-s/2,s,s);g.globalAlpha=1}
    else{g.save();g.translate(p.x,p.y);g.rotate(cur==='eid'?p.a*2:p.a);g.drawImage(sprite(p),-s/2,-s/2,s,s);g.restore()}
  }
  /* الثلج: بيتجمع فوق العناصر وبيميل مع الموبايل */
  var bits=[],caps=new Map(),surf=[],scan=0,last=0;
  var STEP=6,MAX=11,SEL='input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=hidden]),textarea,select,button,.panel,.card,.gm-tile,.bottom-nav';
  function findSurfaces(){
    surf=[];var all=D.querySelectorAll(SEL),i,el,r,h;
    for(i=0;i<all.length&&surf.length<24;i++){el=all[i];r=el.getBoundingClientRect();
      if(r.width<70||r.height<30||r.top<8||r.top>H-10)continue;
      var cs=getComputedStyle(el);if(cs.backgroundColor==='rgba(0, 0, 0, 0)'&&cs.backgroundImage==='none'&&!parseFloat(cs.borderTopWidth))continue;
      h=D.elementFromPoint(Math.max(1,Math.min(W-2,r.left+r.width/2)),r.top+4);
      if(!h||!(h===el||el.contains(h)))continue;
      if(!caps.has(el))caps.set(el,{h:new Float32Array(Math.ceil(r.width/STEP)+1),rad:Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius)||8,r.height/2,28)});
      /* العرض اتغير (لف الشاشة): نفس شكل التلج على العرض الجديد */
      var c=caps.get(el),n=Math.ceil(r.width/STEP)+1;
      if(c.h.length!==n){var o=c.h;c.h=Float32Array.from({length:n},function(_,i){var t=i*(o.length-1)/(n-1),a=t|0;return o[a]+(o[Math.min(o.length-1,a+1)]-o[a])*(t-a)})}
      surf.push(el);}
    caps.forEach(function(v,el){if(!el.isConnected)caps.delete(el)});
  }
  function add(c,i,a){
    var h=c.h,n=h.length,k,j;
    for(k=-3;k<=3;k++){j=i+k;if(j<0||j>=n)continue;
      var edge=Math.min(1,(Math.min(j,n-1-j)+.6)/4);
      h[j]=Math.min(MAX*Math.sqrt(edge)*(.8+.2*Math.sin(j*.37+n)),h[j]+a*(1-Math.abs(k)/4)*edge);}
  }
  /* لو النقطة عدّت سطح وهي نازلة، تتلزق فيه */
  function land(x,y0,y1,a){
    for(var i=0;i<surf.length;i++){var el=surf[i],c=caps.get(el),r=el._tbR;if(!r||!c)continue;
      var inset=c.rad*.35;if(x<r.left+inset||x>r.right-inset)continue;
      var j=Math.max(0,Math.min(c.h.length-1,Math.round((x-r.left)/STEP))),top=r.top-c.h[j];
      if(y0<=top+1&&y1>=top){add(c,j,a);return true}}
    return false;
  }
  function drawCaps(dt){
    surf.forEach(function(el){
      var r=el.getBoundingClientRect(),c=caps.get(el);el._tbR=r;if(!c||!r.width||!el.isConnected){el._tbR=null;return}
      var h=c.h,n=h.length,i,k;
      /* تراكم هادي مستمر + تنعيم */
      for(k=0;k<n/14;k++)if(Math.random()<.12*dt)add(c,Math.random()*n|0,R(.3,1.1));
      for(i=1;i<n-1;i++)h[i]+=((h[i-1]+h[i+1])/2-h[i])*.015*dt;
      /* التلج بيتكوّم ناحية الجنب الواطي ويقع من طرفه */
      var lim=/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName)?7:11;
      h=Float32Array.from(c.h,function(v,i){return Math.min(lim,v*.85*Math.max(.1,1+tilt*(2*i/(n-1)-1)*.9))});
      if(Math.abs(tilt)>.2&&Math.random()<Math.abs(tilt)*.3*dt){var d=tilt>0?1:-1,end=d>0?n-1:0;
        if(c.h[end]>2){bit(d>0?r.right-3:r.left+3,r.top,d*R(.5,2),R(0,1),R(2,4.5));c.h[end]*=.85}}
      var x0=r.left+c.rad*.25,w=r.width-c.rad*.5;
      function X(i){return x0+w*i/(n-1)}
      function base(i){var d=Math.min(X(i)-r.left,r.right-X(i));return r.top+(d<c.rad?c.rad-Math.sqrt(c.rad*c.rad-Math.pow(c.rad-d,2)):0)}
      var tot=0;for(i=0;i<n;i++)tot+=h[i];if(tot<n*.3)return;
      g.beginPath();g.moveTo(X(0),base(0)+1);
      for(i=0;i<n-1;i++)g.quadraticCurveTo(X(i),base(i)-h[i],(X(i)+X(i+1))/2,(base(i)+base(i+1))/2-(h[i]+h[i+1])/2);
      g.quadraticCurveTo(X(n-1)+4,base(n-1)-h[n-1],X(n-1),base(n-1)+1);
      for(i=n-1;i>=0;i--)g.lineTo(X(i),base(i)+Math.min(3,h[i]*.3));
      g.closePath();g.fillStyle='#eef3f7';g.shadowColor='rgba(20,50,80,.35)';g.shadowBlur=3;g.shadowOffsetY=2;g.fill();g.shadowBlur=0;g.shadowOffsetY=0;
    });
  }
  function bit(x,y,vx,vy,r){if(bits.length<220)bits.push({x:x,y:y,vx:vx,vy:vy,r:r,life:R(40,80)})}
  /* لما تدوس على عنصر، التلج اللي فوقه يتهز ويقع */
  function shake(e){
    var el=e.target.closest&&e.target.closest(SEL),c=el&&caps.get(el);if(!c)return;
    var r=el.getBoundingClientRect(),i;
    for(i=0;i<c.h.length;i++){if(c.h[i]>2)bit(r.left+i*STEP,r.top-c.h[i]/2,R(-1.5,1.5),R(-3,0),Math.min(7,c.h[i]*R(.3,.6)));c.h[i]*=.1}
  }
  function dot(x,y,r,a){g.fillStyle='rgba(240,246,250,'+a+')';g.beginPath();g.arc(x,y,r,0,7);g.fill()}
  function drawBits(dt){
    for(var i=bits.length-1;i>=0;i--){var q=bits[i],y0=q.y;q.vy+=.32*dt;q.vx=q.vx*Math.pow(.97,dt)+tilt*.3*dt;q.x+=q.vx*dt;q.y+=q.vy*dt;q.life-=dt;
      if((q.vy>0&&land(q.x,y0,q.y,q.r*.5))||q.life<=0||q.y>H+10){bits.splice(i,1);continue}
      dot(q.x,q.y,q.r,Math.min(.95,q.life/25));}
  }
  /* ميل الموبايل: من -1 (شمال) لحد 1 (يمين) */
  var tilt=0,aim=0;
  function orient(e){
    if(e.gamma==null)return;
    var a=(screen.orientation&&screen.orientation.angle)||window.orientation||0,
        d=a===90?e.beta:(a===270||a===-90)?-e.beta:e.gamma;
    aim=Math.max(-1,Math.min(1,d/35));
  }
  function listenTilt(){
    var O=window.DeviceOrientationEvent;if(!O)return;
    addEventListener('deviceorientation',orient);
    /* آيفون: لازم إذن بعد لمسة */
    if(O.requestPermission)D.addEventListener('click',function(){O.requestPermission().catch(function(){})},{once:true});
  }
  function tick(now){
    var dt=last&&now?Math.min(3,(now-last)/16.67):1;last=now||0;
    g.clearRect(0,0,W,H);
    var w=cur==='winter';
    tilt+=(aim-tilt)*Math.min(1,.08*dt);
    if(w){if(!scan||performance.now()-scan>600){scan=performance.now();findSurfaces()}drawCaps(dt)}
    for(var i=0;i<P.length;i++){var p=P[i],y0=p.y;p.a+=p.s*dt;p.x+=(p.vx+Math.sin(p.a)*.4+(w?tilt*p.r*.9:0))*dt;p.y+=p.vy*dt;
      if(p.y>H+20||(w&&land(p.x,y0,p.y,p.r*.6))){P[i]=make(true);continue}
      if(p.x<-20)p.x=W+10;if(p.x>W+20)p.x=-10;
      draw(p);}
    if(w)drawBits(dt);
    raf=requestAnimationFrame(tick);
  }
  function start(){
    cancelAnimationFrame(raf);P=[];cur=reduce||lite()?'off':season();size();g.clearRect(0,0,W,H);
    bits=[];caps.clear();surf=[];scan=0;last=0;
    if(cur==='off')return;
    var snow=cur==='winter',n=Math.min(snow?170:70,Math.round(W*H/(snow?2800:7000)));if(cur==='ramadan')n=Math.round(n/2);
    for(var i=0;i<n;i++)P.push(make(false));tick();
  }
  function init(){
    D.body.appendChild(cv);listenTilt();start();
    var was=lite();new MutationObserver(function(){var n=lite();if(n!==was){was=n;start()}}).observe(H0,{attributes:true,attributeFilter:['class']});
    addEventListener('resize',function(){size();scan=0});
    D.addEventListener('pointerdown',shake,{passive:true,capture:true});
    function rescan(){surf=[];[60,350].forEach(function(t){setTimeout(function(){scan=0},t)});scan=performance.now()}
    D.addEventListener('click',rescan,true);addEventListener('popstate',rescan);addEventListener('hashchange',rescan);
    D.addEventListener('visibilitychange',function(){cancelAnimationFrame(raf);last=0;if(!D.hidden&&cur!=='off')tick()});
  }
  D.readyState==='loading'?D.addEventListener('DOMContentLoaded',init):init();
})();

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
  function off(){
    var v=null;try{v=localStorage.getItem('tb_amb')}catch(e){}
    return v==='1'?false:v==='0'?true:reduce||lite();
  }
  function season(){
    try{var t=localStorage.getItem('tb_season');if(t)return t}catch(e){} /* للمعاينة فقط */
    var n=new Date(),m=n.getMonth()+1,hm=0,hd=0;
    try{new Intl.DateTimeFormat('en-u-ca-islamic-umalqura',{month:'numeric',day:'numeric'}).formatToParts(n).forEach(function(p){if(p.type==='month')hm=+p.value;if(p.type==='day')hd=+p.value});}catch(e){}
    if(hm===9)return'ramadan';
    if((hm===10&&hd<=3)||(hm===12&&hd>=10&&hd<=13))return'eid';
    if(m===12||m<=2)return'winter';
    if(m>=3&&m<=5)return'spring';
    if(m<=8)return'summer';
    return'autumn';
  }
  var cv=D.createElement('canvas'),g=cv.getContext('2d'),W,H,P=[],cur,raf=0;
  cv.setAttribute('aria-hidden','true');
  cv.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:100000';
  var C={eid:['#f2c14e','#1a9a85','#e8785a','#7b6fd6'],spring:['#f4a9bd','#f08fab','#f7c6d0'],autumn:['#d9822b','#c4552d','#e0a82e','#9c6b30'],summer:['#f07c2e','#2f9fd8','#e45c8a','#7b6fd6']};
  function R(a,b){return a+Math.random()*(b-a)}
  function make(top){var k=cur==='ramadan',mn=k&&Math.random()<.35;return{moon:mn,x:R(0,W),y:top?-20:R(0,H),r:k?(mn?R(6,9):R(2,6)):cur==='autumn'?R(4,7):cur==='summer'?R(6,9):R(2,5),vx:R(-.3,.3),vy:k?R(.08,.3):cur==='summer'?-R(.15,.5):R(.5,1.4),a:R(0,6.28),s:R(.01,.04),c:(C[cur]||[])[Math.random()*(C[cur]||[]).length|0]}}
  function size(){var d=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=W*d;cv.height=H*d;g.setTransform(d,0,0,d,0,0)}
  function shape(g,p){
    var x=p.x,y=p.y,r=p.r,i;
    g.beginPath();
    if(cur==='winter'){g.fillStyle='rgba(255,255,255,.92)';g.shadowColor='rgba(70,120,170,.55)';g.shadowBlur=4;g.arc(x,y,r,0,7);g.fill();}
    else if(cur==='ramadan'&&p.moon){g.fillStyle='rgba(232,180,70,.97)';g.shadowColor='#f0c45a';g.shadowBlur=8;
      g.arc(x,y,r*1.6,.9,5.38);g.quadraticCurveTo(x-r*.9,y,x+r*1.6*Math.cos(.9),y+r*1.6*Math.sin(.9));g.fill();}
    else if(cur==='ramadan'){g.fillStyle='rgba(240,196,90,.95)';g.shadowColor='#f0c45a';g.shadowBlur=10;
      for(i=0;i<8;i++){var t=i*Math.PI/4,q=i%2?r*.45:r*1.5;g.lineTo(x+Math.cos(t)*q,y+Math.sin(t)*q)}g.fill();}
    else if(cur==='autumn'){g.shadowBlur=0;g.fillStyle=p.c;g.moveTo(x-r*1.6,y);g.quadraticCurveTo(x,y-r*1.4,x+r*1.6,y);g.quadraticCurveTo(x,y+r*1.4,x-r*1.6,y);g.fill();
      g.beginPath();g.strokeStyle='rgba(90,45,10,.7)';g.lineWidth=1.2;g.moveTo(x-r*2.1,y);g.lineTo(x+r,y);g.stroke();}
    else{g.shadowBlur=0;g.fillStyle=p.c;if(cur==='eid'){g.save();g.translate(x,y);g.rotate(p.a*2);g.fillRect(-r,-r/2,r*2.2,r);g.restore()}else{g.ellipse(x,y,r*1.4,r*.8,p.a,0,7);g.fill()}}
  }
  var SP={};
  function sprite(p){
    var k=cur+(p.c||'')+(p.moon?'m':'');if(SP[k])return SP[k];
    var c=D.createElement('canvas');c.width=c.height=64;var x=c.getContext('2d');
    shape(x,{x:32,y:32,r:12,a:0,c:p.c,moon:p.moon});return SP[k]=c;
  }
  function butterfly(p){
    var f=.3+.7*Math.abs(Math.sin(p.a*14)),r=p.r;
    g.save();g.translate(p.x,p.y);g.rotate(Math.sin(p.a*2)*.35);g.fillStyle=p.c;
    [-1,1].forEach(function(d){g.save();g.scale(d*f,1);g.beginPath();g.ellipse(r,-r*.35,r,r*.75,-.5,0,7);g.ellipse(r*.75,r*.55,r*.65,r*.5,.5,0,7);g.fill();g.restore()});
    g.fillStyle='#3b2f2a';g.beginPath();g.ellipse(0,0,r*.16,r*.9,0,0,7);g.fill();g.restore();
  }
  function draw(p){
    if(cur==='summer'){butterfly(p);return}
    var s=p.r*64/12;
    if(cur==='winter')g.drawImage(sprite(p),p.x-s/2,p.y-s/2,s,s);
    else if(cur==='ramadan'){g.globalAlpha=.75+.25*Math.sin(p.a*3);g.drawImage(sprite(p),p.x-s/2,p.y-s/2,s,s);g.globalAlpha=1}
    else{g.save();g.translate(p.x,p.y);g.rotate(cur==='eid'?p.a*2:p.a);g.drawImage(sprite(p),-s/2,-s/2,s,s);g.restore()}
  }
  /* الثلج: نتف ناعمة غير منتظمة، بتتراكم فوق الكروت وبتميل مع ميل الجهاز */
  var tilt=0,wind=0,last=0,frame=0,caps=[],seen=new WeakMap(),flakes=[],dark=true,STEP=6,DEEP=10;
  function flake(){
    if(flakes.length)return;
    for(var v=0;v<6;v++){var c=D.createElement('canvas');c.width=c.height=48;var x=c.getContext('2d'),i,n=9;
      x.translate(24,24);x.filter='blur(1px)';x.beginPath();
      for(i=0;i<n;i++){var t=i/n*6.283,q=R(10,19);x[i?'lineTo':'moveTo'](Math.cos(t)*q,Math.sin(t)*q*.85)}
      x.closePath();x.lineJoin='round';x.lineWidth=5;x.fillStyle=x.strokeStyle=dark?'#e4e6e8':'#a9c3da';x.fill();x.stroke();flakes.push(c)}
  }
  function snowFlake(x,y){var z=R(0,1);return{x:x===undefined?R(0,W):x,y:y===undefined?R(-H,0):y,z:z,r:1.6+z*z*3.6,a:R(0,6.28),s:R(.008,.025),vx:0,v:Math.random()*6|0}}
  function theme(){
    var e=D.elementFromPoint(3,H*.7)||D.body,c,st;while(e){st=getComputedStyle(e);c=st.backgroundImage.match(/rgb\(([^)]+)\)/);c=c?c[1].split(','):(st.backgroundColor.match(/[\d.]+/g)||[]);if(c.length===3||+c[3]>.5)break;c=[];e=e.parentElement}
    var d=c.length?(.3*c[0]+.6*c[1]+.1*c[2])<140:false;if(d!==dark){dark=d;flakes=[]}
  }
  function scan(){
    theme();caps=[];
    var all=D.body.getElementsByTagName('*'),i,e,r,st,top;
    for(i=0;i<all.length&&caps.length<3;i++){e=all[i];if(/^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName))continue;
      if(e.offsetWidth<150||e.offsetHeight<36||e.offsetHeight>240)continue;
      r=e.getBoundingClientRect();if(r.top<40||r.top>H-40)continue;
      st=getComputedStyle(e);if(parseFloat(st.borderTopLeftRadius)<8||(st.backgroundColor==='rgba(0, 0, 0, 0)'&&st.backgroundImage==='none'))continue;
      top=D.elementFromPoint(r.left+r.width/2,r.top+4);if(!top||!e.contains(top))continue;
      if(caps.some(function(c){return c.e.contains(e)}))continue;
      var o=seen.get(e);if(!o){o={e:e,h:[]};seen.set(e,o)}
      o.round=Math.min(parseFloat(st.borderTopLeftRadius),28);caps.push(o);}
  }
  function drawCaps(k){
    var slide=Math.abs(tilt)>.55;
    caps.forEach(function(o){
      var r=o.e.getBoundingClientRect(),x0=r.left+o.round*.35,w=r.width-o.round*.7,n=Math.max(2,Math.ceil(w/STEP)),h=o.h,i;
      if(!r.width)return;while(h.length<=n)h.push(0);
      for(i=0;i<3;i++){var j=Math.random()*(n+1)|0;if(h[j]<DEEP*(.7+.3*Math.sin(j*.35)*Math.sin(j*.13+2)))h[j]+=.35*k}
      for(i=1;i<n;i++)h[i]+=((h[i-1]+h[i+1])/2-h[i])*.2;
      if(slide)for(i=0;i<=n;i++)if(h[i]>.3){h[i]*=Math.pow(.95,k);if(Math.random()<.012){var f=snowFlake(x0+i*STEP,r.top-h[i]);f.drop=1;f.vx=tilt*2;P.push(f)}}
      g.beginPath();g.moveTo(x0,r.top+2);
      for(i=0;i<=n;i++){var edge=Math.min(1,Math.min(i,n-i)/4);g.lineTo(x0+Math.min(w,i*STEP),r.top+1-h[i]*Math.sqrt(edge))}
      g.lineTo(x0+w,r.top+2);g.closePath();
      g.fillStyle=dark?'#e6e8ea':'#fbfdff';g.shadowColor=dark?'rgba(0,0,0,.35)':'rgba(60,100,140,.45)';g.shadowBlur=4;g.fill();g.shadowBlur=0;
    });
  }
  function snow(){
    var now=performance.now(),k=Math.min(2.5,(now-last)/16.7||1),i,p;last=now;
    if(frame++%30===0)scan();flake();
    wind+=(tilt-wind)*.05*k;
    for(i=P.length-1;i>=0;i--){p=P[i];p.a+=p.s*k;
      var fall=.35+p.z*.9;p.vx+=(wind*(1+p.z*2.2)-p.vx)*.04*k;
      p.x+=(p.vx+Math.sin(p.a)*.3)*k;p.y+=fall*k*(p.drop?3:1);
      if(p.y>H+10){if(p.drop){P.splice(i,1);continue}p.y=-10;p.x=R(0,W)}
      if(p.x<-10)p.x=W+8;if(p.x>W+10)p.x=-8;
      var d=p.r*2.4;g.globalAlpha=.45+p.z*.5;g.save();g.translate(p.x,p.y);g.rotate(p.a);g.drawImage(flakes[p.v],-d/2,-d/2,d,d);g.restore();}
    g.globalAlpha=1;drawCaps(k);
  }
  function onTilt(e){
    if(e.gamma===null)return;
    var o=(screen.orientation&&screen.orientation.angle)||window.orientation||0,v=o===90?e.beta:(o===-90||o===270)?-e.beta:e.gamma;
    tilt=Math.max(-1.3,Math.min(1.3,v/28));
  }
  function watchTilt(){
    var O=window.DeviceOrientationEvent;if(!O)return;
    addEventListener('deviceorientation',onTilt);
    if(O.requestPermission)D.addEventListener('click',function(){O.requestPermission().catch(function(){})},{once:true});
  }
  /* كل المواسم: بتميل مع الجهاز، وورق الخريف وبتلات الربيع بيستقروا على الكروت */
  function others(){
    var now=performance.now(),k=Math.min(2.5,(now-last)/16.7||1),lands=cur==='spring'||cur==='autumn';last=now;
    if(frame++%30===0)scan();
    wind+=(tilt-wind)*.05*k;
    var rects=lands?caps.map(function(o){return{o:o,r:o.e.getBoundingClientRect()}}):[];
    for(var i=0;i<P.length;i++){var p=P[i],py=p.y;p.a+=p.s*k;p.x+=(p.vx+Math.sin(p.a)*.4+wind*1.8)*k;p.y+=p.vy*k;
      rects.forEach(function(c){var o=c.o,r=c.r;o.l=o.l||[];
        if(o.l.length<12&&py<r.top&&p.y>=r.top&&p.x>r.left+10&&p.x<r.right-10&&Math.random()<.5){o.l.push({dx:p.x-r.left,r:p.r,a:R(-.4,.4),c:p.c});p.y=H+99}});
      if(p.y>H+20||p.y<-30){P[i]=make(true);if(cur==='summer')P[i].y=H+20;continue}
      if(p.x<-20)p.x=W+10;if(p.x>W+20)p.x=-10;
      draw(p);}
    rects.forEach(function(c){var o=c.o,r=c.r;
      for(var j=o.l.length-1;j>=0;j--){var q=o.l[j];
        if(Math.abs(wind)>.55){q.dx+=wind*2.5*k;if(q.dx<0||q.dx>r.width){var f=make(true);f.x=r.left+q.dx;f.y=r.top;f.r=q.r;f.c=q.c;P.push(f);o.l.splice(j,1);continue}}
        draw({x:r.left+q.dx,y:r.top,r:q.r,a:q.a,c:q.c});}});
    var max=cur==='summer'?8:Math.min(70,Math.round(W*H/7000));if(P.length>max)P.length=max;
  }
  function tick(){
    g.clearRect(0,0,W,H);
    if(cur==='winter')snow();else others();
    raf=requestAnimationFrame(tick);
  }
  function start(){
    cancelAnimationFrame(raf);P=[];cur=off()?'off':season();size();g.clearRect(0,0,W,H);
    caps=[];seen=new WeakMap();frame=0;
    if(cur==='off')return;
    var snow=cur==='winter',n=Math.min(snow?90:70,Math.round(W*H/(snow?4200:7000)));if(cur==='ramadan')n=Math.round(n/2);if(cur==='summer')n=8;
    for(var i=0;i<n;i++)P.push(snow?snowFlake(undefined,R(0,H)):make(false));tick();
  }
  function init(){
    D.body.appendChild(cv);watchTilt();start();
    var was=off();new MutationObserver(function(){var n=off();if(n!==was){was=n;start()}}).observe(H0,{attributes:true,attributeFilter:['class']});
    /* زر «أجواء المواسم» في المظهر المتقدم */
    var btns=D.querySelectorAll('[data-amb]');
    function paint(){[].forEach.call(btns,function(b){b.setAttribute('aria-checked',String((b.getAttribute('data-amb')==='0')===off()))})}
    [].forEach.call(btns,function(b){b.addEventListener('click',function(){try{localStorage.setItem('tb_amb',b.getAttribute('data-amb'))}catch(e){}was=off();start();paint()})});
    paint();setTimeout(paint,6000);
    addEventListener('resize',size);
    D.addEventListener('visibilitychange',function(){cancelAnimationFrame(raf);if(D.hidden)return;if(!off()&&season()!==cur)start();else if(cur!=='off')tick()});
  }
  D.readyState==='loading'?D.addEventListener('DOMContentLoaded',init):init();
})();

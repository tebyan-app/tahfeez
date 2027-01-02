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
  /* المطر الظاهر له الأولوية: مفيش جزيئات موسم فوقه */
  function raining(){var b=D.body;if(b.getAttribute('data-th')==='balcony'&&b.getAttribute('data-rain')!=='off'&&(b.getAttribute('data-wx')==='rain'||b.getAttribute('data-rain')==='on'))return true;var r=D.getElementById('tbRain');return!!r&&getComputedStyle(r).display!=='none'}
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
  var tilt=0,wind=0,last=0,frame=0,caps=[],seen=new WeakMap(),flakes=[],dark=true,STEP=6,DEEP=22;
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
    for(i=0;i<all.length&&caps.length<6;i++){e=all[i];if(/^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName))continue;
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
      if(!r.width||r.top<0||r.top>H)return;
      if(!o.e.isConnected)return;if(o.e.checkVisibility&&!o.e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true}))return;
      if([.04,.25,.5,.75,.96].some(function(q){var t=D.elementFromPoint(x0+w*q,r.top+4);return !t||!o.e.contains(t)}))return;while(h.length<=n)h.push(0);
      for(i=0;i<6;i++){var j=Math.random()*(n+1)|0;if(h[j]<DEEP*(.7+.3*Math.sin(j*.35)*Math.sin(j*.13+2)))h[j]+=.7*k}
      for(i=1;i<n;i++)h[i]+=((h[i-1]+h[i+1])/2-h[i])*.2;
      if(slide)for(i=0;i<=n;i++)if(h[i]>.3){h[i]*=Math.pow(.95,k);if(Math.random()<.012){var f=snowFlake(x0+i*STEP,r.top-h[i]);f.drop=1;f.vx=tilt*2;P.push(f)}}
      g.beginPath();g.moveTo(x0,r.top+2);
      for(i=0;i<=n;i++){var edge=Math.min(1,Math.min(i,n-i)/7);g.lineTo(x0+Math.min(w,i*STEP),r.top+1-h[i]*Math.sqrt(edge))}
      g.lineTo(x0+w,r.top+2);g.closePath();
      g.fillStyle=dark?'#e6e8ea':'#fbfdff';g.shadowColor=dark?'rgba(0,0,0,.35)':'rgba(60,100,140,.45)';g.shadowBlur=4;g.fill();g.shadowBlur=0;
    });
  }
  /* v297: كور التلج — حط صباعك على التلج المتراكم، اسحب تكبر الكورة، وسيبها ترميها */
  var balls=[],held=null;
  function scoop(x,y){var got=0;caps.forEach(function(o){var r=o.e.getBoundingClientRect(),x0=r.left+o.round*.7;
    if(y<r.top-48||y>r.top+10)return;
    o.h.forEach(function(v,i){if(Math.abs(x0+i*STEP-x)<24&&v>.3){got+=v;o.h[i]=0}})});return got}
  function down(x,y){if(cur!=='winter')return false;
    for(var i=0;i<balls.length;i++){var b=balls[i];if(Math.hypot(b.x-x,b.y-y)<b.r+18){held=balls.splice(i,1)[0];break}}
    if(!held){var got=scoop(x,y);if(!got)return false;held={x:x,y:y,r:Math.min(36,14+got*.06)}}
    held.x=x;held.y=y;held.vx=held.vy=0;return true}
  function move(x,y){var got=scoop(x,y);held.r=Math.min(36,held.r+got*.03);held.vx=x-held.x;held.vy=y-held.y;held.x=x;held.y=y}
  function up(){if(!held)return;
    held.on=null;if(Math.hypot(held.vx,held.vy)<9){var top=null;balls.forEach(function(b){
      if(Math.abs(held.x-b.x)<b.r+held.r*.5&&held.y<b.y+b.r*.5&&b.y-held.y<b.r+held.r+40&&!balls.some(function(c){return c.on===b})&&(!top||b.y<top.y))top=b});held.on=top;if(top)held.r=Math.max(9,Math.min(held.r,top.r*.76))}balls.push(held);held=null;if(balls.length>12)balls.shift()}
  D.addEventListener('touchstart',function(e){var t=e.touches[0];if(down(t.clientX,t.clientY))e.stopPropagation()},{capture:true,passive:true});
  D.addEventListener('touchmove',function(e){if(!held)return;e.preventDefault();e.stopPropagation();var t=e.touches[0];move(t.clientX,t.clientY)},{capture:true,passive:false});
  D.addEventListener('touchend',function(e){if(held){e.stopPropagation();up()}},true);
  D.addEventListener('touchcancel',up,true);
  D.addEventListener('mousedown',function(e){if(down(e.clientX,e.clientY))e.preventDefault()},true);
  D.addEventListener('mousemove',function(e){if(held&&e.buttons)move(e.clientX,e.clientY)},true);
  D.addEventListener('mouseup',up,true);
  function drawBalls(k){
    for(var i=balls.length-1;i>=0;i--){var b=balls[i];if(b.on){if(balls.indexOf(b.on)>=0)continue;b.on=null}b.vy+=.5*k;b.x+=b.vx*k;b.y+=b.vy*k;
      if(b.vy>0&&Math.hypot(b.vx,b.vy)<14)caps.forEach(function(o){var c=o.e.getBoundingClientRect(),f=b.y+b.r;
        if(b.x>c.left&&b.x<c.right&&f>=c.top-4&&f-b.vy<=c.top+4){b.y=c.top-4-b.r;b.vy=0;b.vx*=.6}});
      if(b.x<b.r||b.x>W-b.r||b.y>H-b.r){
        if(Math.hypot(b.vx,b.vy)>9){for(var j=0;j<14;j++){var f=snowFlake(Math.max(4,Math.min(W-4,b.x+R(-b.r,b.r))),Math.min(H-8,b.y+R(-b.r,b.r)));f.drop=1;f.vx=R(-4,4);P.push(f)}balls.splice(i,1);continue}
        b.x=Math.max(b.r,Math.min(W-b.r,b.x));b.y=Math.min(H-b.r,b.y);b.vx*=.8;b.vy*=-.3}}
    /* v300: كورة مرمية بسرعة تفرتك اللي تخبط فيه */
    function burst(b){for(var j=0;j<16;j++){var f=snowFlake(b.x+R(-b.r,b.r),b.y+R(-b.r,b.r));f.drop=1;f.vx=R(-4,4);P.push(f)}var n=balls.indexOf(b);if(n>=0)balls.splice(n,1)}
    balls.slice().forEach(function(a){if(a.on||Math.hypot(a.vx,a.vy)<9)return;
      var hit=balls.filter(function(b){return b!==a&&Math.hypot(a.x-b.x,a.y-b.y)<a.r+b.r})[0];if(hit){burst(hit);burst(a)}});
    balls.forEach(function(b){if(b.on){b.x=b.on.x;b.y=b.on.y-(b.on.r+b.r)*.82;b.vx=b.vy=0}});
    var now=Date.now(),all=held?balls.concat(held):balls;
    function dot(x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,6.29);g.fill()}
    function line(c,w,p){g.strokeStyle=c;g.lineWidth=w;g.lineCap=g.lineJoin='round';g.beginPath();g.moveTo(p[0],p[1]);for(var i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.stroke()}
    /* كل كورة لها شكل ثابت: حواف مكعبلة وظل أزرق وحبيبات */
    function skin(){var c=D.createElement('canvas');c.width=c.height=200;var x=c.getContext('2d'),i,t;
      x.beginPath();for(i=0;i<=40;i++){t=i/40*6.283;var q=i%40?R(84,92):88;x[i?'lineTo':'moveTo'](100+Math.cos(t)*q,100+Math.sin(t)*q)}x.closePath();
      var gr=x.createRadialGradient(72,62,8,100,100,100);gr.addColorStop(0,'#fff');gr.addColorStop(.55,'#f1f6fc');gr.addColorStop(1,'#a9c0da');x.fillStyle=gr;x.fill();x.clip();
      for(i=0;i<230;i++){x.fillStyle=Math.random()<.5?'rgba(255,255,255,.95)':'rgba(120,150,190,.22)';x.beginPath();x.arc(R(12,188),R(12,188),R(1,4),0,6.29);x.fill()}
      return c}
    all.forEach(function(b){
      if(!b.img){b.img=skin();b.born=now;b.seed=R(0,6)}
      var r=b.r,x=b.x,y=b.y,pop=Math.max(0,1-(now-b.born)/450),sq=Math.sin(pop*9)*pop*.18;
      if(!b.on&&b!==held){g.fillStyle='rgba(20,35,60,.22)';g.beginPath();g.ellipse(x,y+r*.9,r*.9,r*.2,0,0,6.29);g.fill()}
      var s=r*200/176;g.drawImage(b.img,x-s*(1+sq),y-s*(1-sq),2*s*(1+sq),2*s*(1-sq))});
    balls.forEach(function(b){if(!b.on||balls.some(function(c){return c.on===b}))return;
      var r=b.r,x=b.x,y=b.y,m=b.on,t=now/1000+(b.seed||0),sway=Math.sin(t*2)*r*.08;
      [-1,1].forEach(function(d){var ax=m.x+d*m.r*.8,ay=m.y-m.r*.15,wave=d>0?Math.sin(t*5)*r*.18*(Math.sin(t*.9)>.3?1:0):0,ex=ax+d*r,ey=ay-r*.6+wave;
        line('#6b442c',Math.max(2,r*.13),[ax,ay,ex,ey]);line('#6b442c',Math.max(1.5,r*.08),[ex-d*r*.3,ey+r*.18,ex-d*r*.2,ey-r*.25]);line('#6b442c',Math.max(1.5,r*.08),[ex,ey,ex+d*r*.25,ey-r*.05])});
      /* أزرار على الجسم */
      [-.25,.2,.6].forEach(function(q){dot(m.x,m.y+m.r*q,Math.max(1.5,m.r*.09),'#2b2b30')});
      /* كوفية مخططة بتتهز */
      line('#c8453c',r*.34,[x-r*.72,y+r*.68,x,y+r*.86,x+r*.72,y+r*.68]);
      line('#c8453c',r*.32,[x+r*.34,y+r*.86,x+r*.44+sway,y+r*1.65]);
      [1.15,1.45].forEach(function(q){line('#ffd98a',r*.09,[x+r*.24+sway*(q-.9),y+r*q,x+r*.58+sway*(q-.9),y+r*q])});
      /* وش: عيون بترمش ولمعة وخدود وابتسامة فحم */
      var blink=(t%3.4)<.14;
      [-1,1].forEach(function(d){var ex=x+d*r*.32,ey=y-r*.22;
        if(blink)line('#23232a',r*.08,[ex-r*.12,ey,ex+r*.12,ey]);else{dot(ex,ey,r*.14,'#23232a');dot(ex+r*.05,ey-r*.05,r*.05,'#fff')}
        dot(x+d*r*.56,y+r*.12,r*.14,'rgba(255,120,130,.45)')});
      [-2,-1,0,1,2].forEach(function(i){dot(x+i*r*.16,y+r*(.46-i*i*.045),Math.max(1,r*.055),'#23232a')});
      g.fillStyle='#ee8322';g.beginPath();g.moveTo(x-r*.02,y-r*.08);g.quadraticCurveTo(x+r*.4,y,x+r*.85,y+r*.2);g.lineTo(x,y+r*.2);g.fill();
      /* طاقية صوف ببومبون */
      g.fillStyle='#2f6f8f';g.beginPath();g.ellipse(x,y-r*.68,r*.7,r*.62,0,3.14,6.29);g.fill();
      line('#e9eef3',r*.24,[x-r*.68,y-r*.68,x+r*.68,y-r*.68]);dot(x+sway*.6,y-r*1.34,r*.22,'#f4f7fb')})
  }
  var ground=[];
  function drawGround(k){
    var n=Math.ceil(W/STEP),i;while(ground.length<=n)ground.push(3);
    for(i=0;i<8;i++){var j=Math.random()*(n+1)|0;if(ground[j]<14+3*Math.sin(j*.21))ground[j]+=.6*k}
    for(i=1;i<n;i++)ground[i]+=((ground[i-1]+ground[i+1])/2-ground[i])*.25;
    g.beginPath();g.moveTo(0,H);for(i=0;i<=n;i++)g.lineTo(i*STEP,H-ground[i]);g.lineTo(W,H);g.closePath();
    g.fillStyle=dark?'#e6e8ea':'#fbfdff';g.fill();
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
    g.globalAlpha=1;drawGround(k);drawCaps(k);drawBalls(k);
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
  function tick(t){
    if(D.hidden||t-last<30){raf=requestAnimationFrame(tick);return}
    g.clearRect(0,0,W,H);
    if(cur==='winter')snow();else others();
    raf=requestAnimationFrame(tick);
  }
  function start(){
    cancelAnimationFrame(raf);P=[];cur=off()||raining()?'off':season();size();g.clearRect(0,0,W,H);
    caps=[];seen=new WeakMap();frame=0;balls=[];held=null;
    if(cur==='off')return;
    var snow=cur==='winter',n=Math.min(snow?90:70,Math.round(W*H/(snow?4200:7000)));if(cur==='ramadan')n=Math.round(n/2);if(cur==='summer')n=8;
    for(var i=0;i<n;i++)P.push(snow?snowFlake(undefined,R(0,H)):make(false));tick();
  }
  function init(){
    D.addEventListener('click',function(e){if(e.target.closest&&e.target.closest('.seg-tab')){caps=[];frame=1}},true);
    D.body.appendChild(cv);watchTilt();start();
    var was=off();new MutationObserver(function(){var n=off();if(n!==was){was=n;start()}}).observe(H0,{attributes:true,attributeFilter:['class']});
    var wet=raining(),mo=new MutationObserver(function(){var r=raining();if(r!==wet){wet=r;start()}});
    mo.observe(D.body,{attributes:true,attributeFilter:['class','data-rain','data-th','data-wx','data-winter']});
    var rn=D.getElementById('tbRain');if(rn)mo.observe(rn,{attributes:true,attributeFilter:['class']});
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

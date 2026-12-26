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
  function size(){var d=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=W*d;cv.height=H*d;g.setTransform(d,0,0,d,0,0)}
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
  function tick(){
    g.clearRect(0,0,W,H);
    for(var i=0;i<P.length;i++){var p=P[i];p.a+=p.s;p.x+=p.vx+Math.sin(p.a)*.4;p.y+=p.vy;
      if(p.y>H+20){P[i]=make(true);continue}
      if(p.x<-20)p.x=W+10;if(p.x>W+20)p.x=-10;
      draw(p);}
    raf=requestAnimationFrame(tick);
  }
  function start(){
    cancelAnimationFrame(raf);P=[];cur=reduce||lite()?'off':season();size();g.clearRect(0,0,W,H);
    if(cur==='off')return;
    var snow=cur==='winter',n=Math.min(snow?170:70,Math.round(W*H/(snow?2800:7000)));if(cur==='ramadan')n=Math.round(n/2);
    for(var i=0;i<n;i++)P.push(make(false));tick();
  }
  function init(){
    D.body.appendChild(cv);start();
    var was=lite();new MutationObserver(function(){var n=lite();if(n!==was){was=n;start()}}).observe(H0,{attributes:true,attributeFilter:['class']});
    addEventListener('resize',size);
    D.addEventListener('visibilitychange',function(){cancelAnimationFrame(raf);if(!D.hidden&&cur!=='off')tick()});
  }
  D.readyState==='loading'?D.addEventListener('DOMContentLoaded',init):init();
})();

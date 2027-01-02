/* v347: صف واحد للأجواء + انتقال واضح بين الصفحات */
(function(){
  var D=document,amb=D.querySelector('[data-amb]'),rain=D.querySelector('[data-mx^="rain:"]');
  if(amb&&rain){
    var a=amb.closest('.mx-line'),r=rain.closest('.mx-line'),row=D.createElement('div');
    var O=[['الموسم','1','off'],['مطر دائمًا','0','on'],['مطر حسب الطقس','0','auto'],['بدون','0','off']];
    row.className='mx-line';
    row.innerHTML='<span class="mx-lbl">أجواء الشاشة</span><div class="mx-btns" role="radiogroup" aria-label="أجواء الشاشة" style="flex-wrap:wrap">'+O.map(function(o,i){return '<button type="button" class="secondary" role="radio" data-sky="'+i+'">'+o[0]+'</button>'}).join('')+'</div>';
    a.parentNode.insertBefore(row,a);a.style.display=r.style.display='none';
    var pick=function(i){D.querySelector('[data-amb="'+O[i][1]+'"]').click();D.querySelector('[data-mx="rain:'+O[i][2]+'"]').click();
      [].forEach.call(row.querySelectorAll('[data-sky]'),function(b){b.setAttribute('aria-checked',String(+b.dataset.sky===i))})};
    row.addEventListener('click',function(e){var b=e.target.closest('[data-sky]');if(b)pick(+b.dataset.sky)});
    var v=null,m=null;try{v=localStorage.getItem('tb_amb');m=localStorage.getItem('quran_platform_mx_rain_v1')}catch(e){}
    pick(m==='on'?1:v==='0'?(m==='off'?3:2):0);
  }
  var last=D.querySelector('.seg-tab.active');
  D.addEventListener('click',function(e){var t=e.target.closest&&e.target.closest('.seg-tab');
    if(!t||t===last||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
    var all=[].slice.call(D.querySelectorAll('.seg-tab')),dir=all.indexOf(t)>all.indexOf(last)?-1:1;last=t;
    setTimeout(function(){var p=D.getElementById(t.dataset.tab);if(!p||!p.animate)return;
      D.documentElement.style.overflowX='hidden';
      p.animate([{transform:'translateX('+dir*100+'vw)'},{transform:'none'}],{duration:380,easing:'cubic-bezier(.22,.8,.3,1)'}).onfinish=function(){D.documentElement.style.overflowX=''};},0);},true);
})();

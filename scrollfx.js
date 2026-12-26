/* v260: حركات التمرير */
(function(){
  const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
  const css=document.createElement('style');
  css.textContent='html:is(.tb-lite,.tb-perf) :is(.tk-row .tk-card,.qp-card,#fxTitle){transition:transform .2s,opacity .2s,translate .25s!important}html:is(.tb-lite,.tb-perf) .tk-row.peek .tk-card{animation:tkPeek 1.6s ease 2!important;transform:none}html:is(.tb-lite,.tb-perf) .tk-undo i{animation:tkTime 5s linear forwards!important}html:is(.tb-lite,.tb-perf) .tk-under.spin b{animation:qpSpin .45s linear!important}'+'#fxTitle{position:fixed;top:8px;left:50%;translate:-50% -90px;z-index:60;padding:7px 18px;border-radius:99px;background:var(--surface,#fff);color:var(--text,#123);box-shadow:0 3px 12px rgba(0,0,0,.2);font-weight:800;font-size:15px;white-space:nowrap;transition:translate .25s;pointer-events:none}#fxTitle.on{translate:-50% 0}';
  document.head.append(css);
  const seen=new WeakSet(), counted=new Set();
  const FX=[
    ['.hm-card,.td-card',[{opacity:.35,transform:'translateY(24px)'},{opacity:1,transform:'none'}]]
  ];
  const AR='٠١٢٣٤٥٦٧٨٩';
  function count(el){
    const w=document.createTreeWalker(el,4); let n; while((n=w.nextNode())&&!/[0-9٠-٩]/.test(n.data));
    if(!n) return;
    const full=n.data, m=full.match(/[0-9٠-٩]+/)[0], to=+m.replace(/[٠-٩]/g,d=>AR.indexOf(d)), key=(el.id||el.className)+full;
    if(to<2||counted.has(key)) return; counted.add(key);
    const fmt=v=>/[٠-٩]/.test(m)?String(v).replace(/\d/g,d=>AR[d]):String(v);
    let t0, last=full;
    requestAnimationFrame(function step(t){
      t0=t0||t; if(n.data!==last) return;
      const p=Math.min((t-t0)/800,1); last=n.data=full.replace(m,fmt(Math.round(to*p)));
      if(p<1) requestAnimationFrame(step);
    });
  }
  const io=new IntersectionObserver(es=>es.forEach(e=>{
    if(!e.isIntersecting) return; const el=e.target; io.unobserve(el); if(calm()) return;
    const f=FX.find(x=>el.matches(x[0]));
    if(f) el.animate(f[1],{duration:450,easing:'cubic-bezier(.2,.8,.2,1)'}); else count(el);
  }),{threshold:.2});
  let scanTimer=0;
  const scan=()=>{ if(document.hidden) return; document.querySelectorAll('.hm-card,.td-card,#hmTasksN,.stat-pill').forEach(el=>{ if(!seen.has(el)){seen.add(el);io.observe(el);} }); };
  const title=document.createElement('div'); title.id='fxTitle'; title.setAttribute('aria-hidden','true'); document.body.append(title);
  let wait=false;
  function scroll(){
    wait=false;
    if(document.hidden) return;
    const h=document.querySelector('#tasksZone.active .tk-title,#recitationPlan.active h2');
    const gone=h&&h.getBoundingClientRect().bottom<10;
    if(gone) title.textContent=h.textContent.trim();
    title.classList.toggle('on',!!gone);
    const heroes=document.querySelectorAll('.hm-hero,.stu-hero');
    const k=calm()?0:Math.min(Math.max(scrollY/260,0),1);
    const sc=k?String(1-k*.22):'', op=k?String(1-k*.35):'';
    heroes.forEach(x=>{ if(!x.offsetParent&&scrollY>0) return; if(x.style.scale!==sc) x.style.scale=sc; if(x.style.opacity!==op) x.style.opacity=op; });
  }
  addEventListener('scroll',()=>{ if(!wait){wait=true;requestAnimationFrame(scroll);} },{passive:true,capture:true});
  new MutationObserver(()=>{ if(scanTimer) return; scanTimer=setTimeout(()=>{ scanTimer=0; scan(); },180); }).observe(document.body,{childList:true,subtree:true});
  scan();
})();

/* تحسينات الموبايل: زرار الرجوع، النوافذ من تحت، مفتاح اهتزاز اللمس */
(function () {
  'use strict';
  var KEY = 'tbHap', real = navigator.vibrate && navigator.vibrate.bind(navigator);
  function hapOn() { try { return localStorage.getItem(KEY) !== '0'; } catch (e) { return true; } }
  /* يوقف نبضات اللمس القصيرة فقط؛ تنبيهات المواعيد الطويلة تفضل شغالة */
  if (real) try { navigator.vibrate = function (p) { var t = [].concat(p).reduce(function (a, b) { return a + b; }, 0); return (!hapOn() && t < 100) ? false : real(p); }; } catch (e) {}

  var css = document.createElement('style');
  css.textContent = '@media (max-width:640px){'
    + '.water-modal-backdrop,.px-ov,.qb-ov,[data-tbsheet]{align-items:flex-end!important;justify-content:center!important;padding:0!important}'
    + '[data-tbcard]{width:100%!important;max-width:560px!important;max-height:88dvh!important;overflow:auto;border-radius:24px 24px 0 0!important;padding-bottom:calc(20px + env(safe-area-inset-bottom,0px))!important;animation:tbUp .34s cubic-bezier(.22,1.12,.36,1)}'
    + '[data-tbcard]::before,.cal-sheet::before,.bn-sheet::before{content:"";display:block;flex:none;width:44px;height:5px;border-radius:9px;margin:0 auto 10px;background:currentColor;opacity:.3}}'
    + '@keyframes tbUp{from{transform:translateY(100%)}to{transform:none}}'
    + '@media (prefers-reduced-motion:reduce){[data-tbcard]{animation:none}}';
  document.head.appendChild(css);

  function $(s) { return document.querySelector(s); }
  function shown(e) { return e && !e.hidden && getComputedStyle(e).display !== 'none'; }
  function click(e) { if (e) e.click(); }
  function cancel(ov) {
    var b = [].filter.call(ov.querySelectorAll('button'), function (x) { return /إلغاء|إغلاق|رجوع|✕/.test(x.textContent + (x.getAttribute('aria-label') || '')); }).pop();
    click(b || ov);
  }
  function list() {
    var out = [];
    function add(ov, card, close) { if (shown(ov)) out.push({ ov: ov, card: card || ov, close: close }); }
    var w = $('#waterModalBackdrop'); add(w, w && w.querySelector('.water-modal'), function () { click($('#waterModalClose')); });
    add($('#bnSheet'), null, function () { click($('#bnBackdrop')); });
    add($('#qaMenu'), null, function () { click($('#qaBack')); });
    [['.px-ov', '.px-dlg'], ['.qb-ov', '.qb-box'], ['.cal-ov', '.cal-sheet']].forEach(function (p) {
      var o = $(p[0]); add(o, o && o.querySelector(p[1]), function () { p[0] === '.cal-ov' ? click(o.querySelector('.cal-close')) : cancel(o); });
    });
    [].forEach.call(document.querySelectorAll('body > div > .modal-card'), function (c) { var o = c.parentNode; add(o, c, function () { cancel(o); }); });
    return out.sort(function (a, b) { return (+getComputedStyle(a.ov).zIndex || 0) - (+getComputedStyle(b.ov).zIndex || 0); });
  }

  var armed = false, leaving = false, queued = false;
  function sync() {
    queued = false;
    var l = list();
    l.forEach(function (x) {
      if (/bnSheet|qaMenu/.test(x.ov.id) || x.card.classList.contains('cal-sheet')) return;
      if (!x.card.hasAttribute('data-tbcard')) { x.card.setAttribute('data-tbcard', ''); x.ov.setAttribute('data-tbsheet', ''); }
    });
    if (leaving) return;
    if (l.length && !armed) { armed = true; history.pushState({ tbOv: 1 }, ''); }
    else if (!l.length && armed) { armed = false; if (history.state && history.state.tbOv) { leaving = true; history.back(); } }
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(sync); } }
  addEventListener('popstate', function () {
    if (leaving) { leaving = false; return queue(); }
    if (!armed) return;
    armed = false;
    var top = list().pop(); if (top) top.close();
    queue();
  });

  /* السحب لتحت من أعلى النافذة (أول ٤٤ بكسل) يقفلها */
  var d = null;
  addEventListener('touchstart', function (e) {
    d = null;
    var top = list().pop(); if (!top || !top.card.contains(e.target) || e.target.closest('button,input,select,textarea')) return;
    var y = e.touches[0].clientY;
    if (y - top.card.getBoundingClientRect().top < 44) { d = { s: top, y: y, dy: 0 }; addEventListener('touchmove', move, { passive: false, capture: true }); }
  }, { passive: true });
  function move(e) {
    if (!d) return;
    e.preventDefault(); e.stopPropagation();
    d.dy = Math.max(0, e.touches[0].clientY - d.y);
    d.s.card.style.animation = 'none'; d.s.card.style.transform = 'translateY(' + d.dy + 'px)';
  }
  function end() {
    removeEventListener('touchmove', move, { capture: true });
    if (!d) return;
    var c = d.s.card, x = d; d = null;
    c.style.transition = 'transform .2s'; c.style.transform = '';
    if (x.dy > 90) x.s.close();
    setTimeout(function () { c.style.transition = ''; c.style.animation = ''; }, 220);
  }
  addEventListener('touchend', end); addEventListener('touchcancel', end);

  function start() {
    /* نراقب النوافذ نفسها فقط، مش كل حركة في الصفحة */
    var attr = new MutationObserver(queue), seen = new WeakSet();
    function watch(n) {
      if (!n || n.nodeType !== 1 || seen.has(n) || !n.matches('#waterModalBackdrop,#bnSheet,#qaMenu,.px-ov,.qb-ov,.cal-ov')) return;
      seen.add(n); attr.observe(n, { attributes: true, attributeFilter: ['class', 'hidden', 'style'] });
    }
    [].forEach.call(document.querySelectorAll('#waterModalBackdrop,#bnSheet,#qaMenu,.px-ov,.qb-ov,.cal-ov'), watch);
    new MutationObserver(function (ms) {
      ms.forEach(function (m) { [].forEach.call(m.addedNodes, watch); });
      queue();
    }).observe(document.body, { childList: true });
    var sh = $('#bnSheet');
    if (sh && real) {
      var b = document.createElement('button'); b.type = 'button'; b.id = 'tbHapBtn'; b.className = 'secondary';
      b.style.cssText = 'width:100%;margin-top:10px';
      var label = function () { b.textContent = '📳 اهتزاز اللمس: ' + (hapOn() ? 'شغّال' : 'متوقف'); };
      b.onclick = function () { try { localStorage.setItem(KEY, hapOn() ? '0' : '1'); } catch (e) {} label(); navigator.vibrate(15); };
      label(); sh.appendChild(b);
    }
    queue();
  }
  document.readyState === 'loading' ? addEventListener('DOMContentLoaded', start) : start();
})();

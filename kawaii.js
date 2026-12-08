/* تِبيان — حزمة الشخصيات (كاواي/سحاب): شخصيات SVG مرسومة بالكود، مشتركة بين التطبيق وركن الطالب */
(function (w) {
  'use strict';
  var INK = '#4a2a3a';
  var COLORS = ['#ff8fb8', '#ffb84d', '#7cc4ff', '#b48cff', '#6fd6a8'];
  var AV = [['bunny', 'أرنب'], ['cat', 'قطة'], ['bear', 'دب'], ['star', 'نجمة'], ['panda', 'باندا'], ['duck', 'بطة'], ['puppy', 'جرو'], ['fox', 'ثعلب'], ['penguin', 'بطريق'], ['unicorn', 'وحيد قرن'], ['chick', 'كتكوت'], ['hen', 'دجاجة']];
  /* حيوانات المجموعات: [النوع، اسم البيضة، اسم الصغير، اسم الكبير، لون البقع] */
  var PETS = [['chick', 'بيضة', 'كتكوت', 'دجاجة', '#ffb84d'], ['bunny', 'بيضة', 'أرنوب', 'أرنب كبير', '#ff8fb8'], ['duck', 'بيضة', 'بطوط', 'بطة', '#ffc94d'], ['puppy', 'بيضة', 'جرو صغير', 'كلب كبير', '#c99467'], ['panda', 'بيضة', 'باندا صغير', 'باندا كبير', '#666'], ['fox', 'بيضة', 'ثعلب صغير', 'ثعلب كبير', '#ff9f55'], ['penguin', 'بيضة', 'بطريق صغير', 'بطريق كبير', '#6f8fc8'], ['cat', 'بيضة', 'قطة صغيرة', 'قطة كبيرة', '#f0b366']];
  var RANKS = { f: ['نجمة صغيرة', 'قارئة مجتهدة', 'حافظة متقنة'], m: ['نجم صغير', 'قارئ مجتهد', 'حافظ متقن'] };

  function svg(inner, size, extra) { return '<svg class="tbk-svg" viewBox="0 0 100 100" width="' + size + '" height="' + size + '" aria-hidden="true"' + (extra || '') + '>' + inner + '</svg>'; }
  var SHADOW = '<ellipse cx="50" cy="93" rx="27" ry="4" fill="#000" opacity=".1"/>';
  function body(f, s, o) { o = o || {}; return '<ellipse cx="50" cy="' + (o.cy || 58) + '" rx="' + (o.rx || 33) + '" ry="' + (o.ry || 31) + '" fill="' + f + '" stroke="' + s + '" stroke-width="3"/>'; }
  function feet(c) { return '<rect x="36" y="85" width="6" height="9" rx="3" fill="' + c + '"/><rect x="58" y="85" width="6" height="9" rx="3" fill="' + c + '"/>'; }

  /* وجه موحّد: مزاج happy / sad (زعلان) / sleep */
  function face(m, o) {
    o = o || {}; var y = o.y || 0, ex = o.ex || 10, eye = o.eye || INK, hl = o.hl || '#fff', s = '';
    if (m === 'sleep') s += '<path d="M' + (50 - ex - 4) + ' ' + (52 + y) + 'q4 4 8 0M' + (50 + ex - 4) + ' ' + (52 + y) + 'q4 4 8 0" stroke="' + INK + '" stroke-width="2.2" fill="none" stroke-linecap="round"/>';
    else {
      s += '<circle cx="' + (50 - ex) + '" cy="' + (52 + y) + '" r="3.4" fill="' + eye + '"/><circle cx="' + (50 + ex) + '" cy="' + (52 + y) + '" r="3.4" fill="' + eye + '"/>';
      s += '<circle cx="' + (50 - ex + 1.2) + '" cy="' + (50.8 + y) + '" r="1.1" fill="' + hl + '"/><circle cx="' + (50 + ex + 1.2) + '" cy="' + (50.8 + y) + '" r="1.1" fill="' + hl + '"/>';
    }
    if (m === 'sad') {
      s += '<path d="M' + (50 - ex - 5) + ' ' + (47 + y) + 'L' + (50 - ex + 4) + ' ' + (43.5 + y) + 'M' + (50 + ex + 5) + ' ' + (47 + y) + 'L' + (50 + ex - 4) + ' ' + (43.5 + y) + '" stroke="' + INK + '" stroke-width="2.2" stroke-linecap="round"/>';
      s += '<path d="M' + (50 - ex - 3) + ' ' + (57 + y) + 'q-3 5 0 7q3-2 0-7z" fill="#8fd0ff"/>';
    }
    if (!o.nomouth) s += m === 'sad' ? '<path d="M45 ' + (64 + y) + 'q5-4 10 0" stroke="' + INK + '" stroke-width="2" fill="none" stroke-linecap="round"/>' : '<path d="M45 ' + (60 + y) + 'q5 4.5 10 0" stroke="' + INK + '" stroke-width="2" fill="none" stroke-linecap="round"/>';
    if (!o.noblush) s += '<ellipse cx="' + (50 - ex - 8) + '" cy="' + (58 + y) + '" rx="4.5" ry="3" fill="#ff9fbd" opacity=".65"/><ellipse cx="' + (50 + ex + 8) + '" cy="' + (58 + y) + '" rx="4.5" ry="3" fill="#ff9fbd" opacity=".65"/>';
    return s;
  }
  function beak(c) { return '<path d="M45.5 57h9L50 64z" fill="' + (c || '#ff9a3c') + '" stroke="#e8801f" stroke-width="1" stroke-linejoin="round"/>'; }

  var DRAW = {
    chick: function (m) {
      return SHADOW + feet('#ff9a3c') + '<path d="M19 60Q8 52 14 45Q26 47 28 62z" fill="#ffd54a" stroke="#f0c419" stroke-width="2.5" stroke-linejoin="round"/><path d="M81 60Q92 52 86 45Q74 47 72 62z" fill="#ffd54a" stroke="#f0c419" stroke-width="2.5" stroke-linejoin="round"/>' +
        body('#ffe066', '#f0c419') + '<path d="M44 28Q39 18 46 15M54 28Q55 17 62 18" stroke="#f0c419" stroke-width="3" fill="none" stroke-linecap="round"/>' + face(m, { nomouth: 1 }) + beak();
    },
    hen: function (m) {
      return SHADOW + feet('#ff9a3c') + '<circle cx="42" cy="27" r="6.5" fill="#ff6f91"/><circle cx="51" cy="23" r="7.5" fill="#ff6f91"/><circle cx="60" cy="27" r="6.5" fill="#ff6f91"/>' +
        '<path d="M19 60Q8 52 14 45Q26 47 28 62z" fill="#ffe3ee" stroke="#f3c5d6" stroke-width="2.5" stroke-linejoin="round"/><path d="M81 60Q92 52 86 45Q74 47 72 62z" fill="#ffe3ee" stroke="#f3c5d6" stroke-width="2.5" stroke-linejoin="round"/>' +
        body('#fff', '#f0dde5') + face(m, { nomouth: 1 }) + beak() + '<ellipse cx="50" cy="68" rx="3" ry="4" fill="#ff6f91"/>';
    },
    bunny: function (m) {
      var ear = function (cx, rot) { return '<ellipse cx="' + cx + '" cy="22" rx="8" ry="20" fill="#fff" stroke="#ffc2da" stroke-width="3" transform="rotate(' + rot + ' ' + cx + ' 22)"/><ellipse cx="' + cx + '" cy="24" rx="3.5" ry="12" fill="#ffc2da" transform="rotate(' + rot + ' ' + cx + ' 24)"/>'; };
      return SHADOW + ear(35, -8) + ear(65, 8) + body('#fff', '#ffc2da') + face(m);
    },
    cat: function (m) {
      return SHADOW + '<path d="M21 46L24 14L47 31z" fill="#ffd9a8" stroke="#f0b366" stroke-width="3" stroke-linejoin="round"/><path d="M79 46L76 14L53 31z" fill="#ffd9a8" stroke="#f0b366" stroke-width="3" stroke-linejoin="round"/><path d="M29 34L29 23L38 30z" fill="#ffb3c6"/><path d="M71 34L71 23L62 30z" fill="#ffb3c6"/>' +
        body('#ffd9a8', '#f0b366') + '<path d="M50 28v7M43 30l2 6M57 30l-2 6" stroke="#f0b366" stroke-width="2.2" stroke-linecap="round"/><path d="M13 56l14 2M13 64l14-2M87 56l-14 2M87 64l-14-2" stroke="#f0b366" stroke-width="2" stroke-linecap="round"/>' + face(m);
    },
    bear: function (m) {
      return SHADOW + '<circle cx="26" cy="32" r="11" fill="#e2b98c" stroke="#cf9f6e" stroke-width="3"/><circle cx="74" cy="32" r="11" fill="#e2b98c" stroke="#cf9f6e" stroke-width="3"/><circle cx="26" cy="32" r="5" fill="#f5d9bd"/><circle cx="74" cy="32" r="5" fill="#f5d9bd"/>' +
        body('#e8c49a', '#cf9f6e') + face(m, { nomouth: 1 }) + '<ellipse cx="50" cy="63" rx="11" ry="8" fill="#fff0dd"/><ellipse cx="50" cy="59.5" rx="3.6" ry="2.5" fill="#7a4a35"/><path d="M50 62v3M45.5 66q4.5 3.5 9 0" stroke="#7a4a35" stroke-width="1.8" fill="none" stroke-linecap="round"/>';
    },
    star: function (m) {
      var p = []; for (var i = 0; i < 10; i++) { var r = i % 2 ? 22 : 45, a = (-90 + i * 36) * Math.PI / 180; p.push((50 + r * Math.cos(a)).toFixed(1) + ',' + (55 + r * Math.sin(a)).toFixed(1)); }
      return '<ellipse cx="50" cy="94" rx="22" ry="3.5" fill="#000" opacity=".08"/><polygon points="' + p.join(' ') + '" fill="#ffe35c" stroke="#f2c200" stroke-width="3.5" stroke-linejoin="round"/>' + face(m, { y: 1, ex: 8 });
    },
    panda: function (m) {
      return SHADOW + '<circle cx="26" cy="30" r="12" fill="#3a3238"/><circle cx="74" cy="30" r="12" fill="#3a3238"/>' + body('#fff', '#ddd2d8') +
        '<ellipse cx="37" cy="53" rx="8.5" ry="10.5" fill="#3a3238" transform="rotate(-20 37 53)"/><ellipse cx="63" cy="53" rx="8.5" ry="10.5" fill="#3a3238" transform="rotate(20 63 53)"/>' +
        face(m, { eye: '#fff', hl: '#3a3238', nomouth: 1 }) + '<ellipse cx="50" cy="60" rx="4" ry="2.8" fill="#3a3238"/><path d="M50 62.5v2.5M45.5 66q4.5 3.5 9 0" stroke="#3a3238" stroke-width="1.8" fill="none" stroke-linecap="round"/>';
    },
    duck: function (m) {
      return SHADOW + feet('#ff9a3c') + '<path d="M19 62Q8 56 13 48Q26 49 28 64z" fill="#ffd54a" stroke="#f0c419" stroke-width="2.5" stroke-linejoin="round"/><path d="M81 62Q92 56 87 48Q74 49 72 64z" fill="#ffd54a" stroke="#f0c419" stroke-width="2.5" stroke-linejoin="round"/>' +
        body('#ffe680', '#f0c419') + '<path d="M47 28Q44 20 51 19Q56 19 54 25" stroke="#f0c419" stroke-width="3" fill="none" stroke-linecap="round"/>' + face(m, { nomouth: 1 }) + '<ellipse cx="50" cy="61" rx="11" ry="5.5" fill="#ff9a3c" stroke="#e8801f" stroke-width="1.2"/><path d="M42 61h16" stroke="#e8801f" stroke-width="1.2"/>';
    },
    puppy: function (m) {
      return SHADOW + '<ellipse cx="21" cy="50" rx="10" ry="19" fill="#b9825a" stroke="#9d6a45" stroke-width="2.5" transform="rotate(12 21 50)"/><ellipse cx="79" cy="50" rx="10" ry="19" fill="#b9825a" stroke="#9d6a45" stroke-width="2.5" transform="rotate(-12 79 50)"/>' +
        body('#fff1dc', '#e6cba8') + '<ellipse cx="63" cy="50" rx="10" ry="9" fill="#d9a77a" opacity=".85"/>' + face(m, { nomouth: 1 }) + '<ellipse cx="50" cy="59" rx="4.2" ry="3" fill="' + INK + '"/><path d="M50 62v3M45 66q5 4 10 0" stroke="' + INK + '" stroke-width="1.8" fill="none" stroke-linecap="round"/>' + (m === 'sad' ? '' : '<ellipse cx="50" cy="69" rx="3" ry="2.2" fill="#ff8fa3"/>');
    },
    fox: function (m) {
      return SHADOW + '<path d="M20 46L22 13L46 30z" fill="#ff9f55" stroke="#e58433" stroke-width="3" stroke-linejoin="round"/><path d="M80 46L78 13L54 30z" fill="#ff9f55" stroke="#e58433" stroke-width="3" stroke-linejoin="round"/><path d="M23 24L22 14L31 21z" fill="#7a3d1e"/><path d="M77 24L78 14L69 21z" fill="#7a3d1e"/>' +
        body('#ffa95c', '#e58433') + '<path d="M18 62Q36 55 50 76Q30 78 18 62z" fill="#fff"/><path d="M82 62Q64 55 50 76Q70 78 82 62z" fill="#fff"/>' + face(m, { nomouth: 1, noblush: 1 }) + '<ellipse cx="50" cy="61" rx="3.4" ry="2.5" fill="' + INK + '"/><path d="M50 63.5v2.5M46 67q4 3 8 0" stroke="' + INK + '" stroke-width="1.8" fill="none" stroke-linecap="round"/>';
    },
    penguin: function (m) {
      return SHADOW + '<ellipse cx="17" cy="62" rx="7" ry="14" fill="#46628f" transform="rotate(14 17 62)"/><ellipse cx="83" cy="62" rx="7" ry="14" fill="#46628f" transform="rotate(-14 83 62)"/><ellipse cx="40" cy="91" rx="8" ry="3.5" fill="#ff9a3c"/><ellipse cx="60" cy="91" rx="8" ry="3.5" fill="#ff9a3c"/>' +
        body('#5b7bb5', '#46628f', { cy: 56, ry: 34 }) + '<ellipse cx="50" cy="66" rx="22" ry="24" fill="#fff"/><path d="M29 51Q50 36 71 51Q71 70 50 72Q29 70 29 51z" fill="#fff"/>' + face(m, { nomouth: 1 }) + beak();
    },
    unicorn: function (m) {
      return SHADOW + '<circle cx="24" cy="42" r="9" fill="#ffb3d1"/><circle cx="18" cy="56" r="9" fill="#c9a8ff"/><circle cx="24" cy="70" r="8" fill="#9fd4ff"/>' + '<path d="M36 28L31 14L45 24z" fill="#fff" stroke="#e6d9f5" stroke-width="2.5" stroke-linejoin="round"/>' +
        body('#fff', '#e6d9f5') + '<path d="M50 3L43 28L57 28z" fill="#ffd966" stroke="#f0b429" stroke-width="2" stroke-linejoin="round"/><path d="M46 17l8-2M45 23l10-2" stroke="#f0b429" stroke-width="1.5"/>' + face(m);
    }
  };

  function char(type, mood, size) { var f = DRAW[type] || DRAW.bunny; return svg(f(mood || 'happy'), size || 64); }

  function egg(size, color, crack, sad) {
    var c = color || '#ffb84d';
    return svg((sad ? '<g class="tbk-wob">' : '') + SHADOW + '<path d="M50 10C70 10 82 46 82 66C82 84 68 93 50 93C32 93 18 84 18 66C18 46 30 10 50 10z" fill="#fff8ec" stroke="#ecd5b0" stroke-width="3"/>' + (sad ? '<circle cx="30" cy="80" r="3.5" fill="' + c + '" opacity=\".7\"/>' : '<circle cx="39" cy="44" r="4" fill="' + c + '" opacity=".7"/><circle cx="60" cy="58" r="4.5" fill="' + c + '" opacity=".7"/><circle cx="43" cy="74" r="3.5" fill="' + c + '" opacity=".7"/>') + '' +
      (sad ? '<circle cx="39" cy="54" r="4" fill="' + INK + '"/><circle cx="61" cy="54" r="4" fill="' + INK + '"/><circle cx="40.4" cy="52.6" r="1.4" fill="#fff"/><circle cx="62.4" cy="52.6" r="1.4" fill="#fff"/><path d="M32 48L44 43M68 48L56 43" stroke="' + INK + '" stroke-width="2.4" stroke-linecap="round"/><path d="M36 62q-3.5 6 0 8.5q3.5-2.5 0-8.5z" fill="#8fd0ff"/><path d="M44 70q6-5 12 0" stroke="' + INK + '" stroke-width="2.2" fill="none" stroke-linecap="round"/><ellipse cx="29" cy="63" rx="4.5" ry="3" fill="#ff9fbd" opacity=".6"/><ellipse cx="71" cy="63" rx="4.5" ry="3" fill="#ff9fbd" opacity=".6"/>' : '') + (crack && !sad ? '<path d="M28 64L39 56L48 65L58 55L72 65" stroke="#d9bf96" stroke-width="3" fill="none" stroke-linejoin="round" stroke-linecap="round"/>' : '') + (sad ? '</g>' + cloud() : ''), size || 80);
  }
  function cloud() { return '<g class="tbk-cl"><ellipse cx="72" cy="14" rx="15" ry="7" fill="#c9d6ea"/><ellipse cx="62" cy="15" rx="8" ry="6" fill="#c9d6ea"/><ellipse cx="82" cy="15" rx="7" ry="5" fill="#c9d6ea"/><path d="M66 24v4M74 24v5M82 24v4" stroke="#8fb6e8" stroke-width="2" stroke-linecap="round"/></g>'; }
  function bow() { return '<g transform="translate(72 30) rotate(18)"><path d="M0 0L-11-7V7z" fill="#ff7aa8"/><path d="M0 0L11-7V7z" fill="#ff7aa8"/><circle r="3.2" fill="#ff4f8a"/></g>'; }
  /* مرحلة الحيوان: 0 بيضة، 1 صغير، 2 كبير بفيونكة ولمعة */
  function pet(type, stage, mood, size) {
    var p = PETS.filter(function (x) { return x[0] === type; })[0] || PETS[0];
    if (stage <= 0) return egg(size, p[4], mood === 'sad', mood === 'sad');
    if (stage === 1) return svg('<g transform="translate(14 22) scale(.72)">' + DRAW[type](mood) + '</g>' + (mood === 'sad' ? cloud() : ''), size);
    var t = type === 'chick' ? 'hen' : type;
    return svg(DRAW[t](mood) + (mood === 'sad' ? cloud() : '') + bow() + '<path d="M14 18l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM86 12l1.6 4 4 1.6-4 1.6-1.6 4-1.6-4-4-1.6 4-1.6z" fill="#ffd54a"/>', size);
  }
  function petInfo(type) { return PETS.filter(function (x) { return x[0] === type; })[0] || PETS[0]; }

  function star(on, size) { return '<svg viewBox="0 0 24 24" width="' + size + '" height="' + size + '" aria-hidden="true"><path d="M12 2l3 6.5 7 .9-5.2 4.8 1.4 7L12 17.8 5.8 21.2l1.4-7L2 9.4l7-.9z" fill="' + (on ? '#ffcf3f' : '#f1dfe6') + '" stroke="' + (on ? '#e8a800' : '#e3cbd4') + '" stroke-width="1.4" stroke-linejoin="round"/></svg>'; }
  function stars(n, max, size) { var s = ''; for (var i = 0; i < (max || 3); i++) s += star(i < n, size || 16); return '<span class="tbk-stars">' + s + '</span>'; }
  function heart(on, size) { return '<svg viewBox="0 0 24 24" width="' + size + '" height="' + size + '" aria-hidden="true"><path d="M12 21s-8-5.6-8-11a4.6 4.6 0 0 1 8-3 4.6 4.6 0 0 1 8 3c0 5.4-8 11-8 11z" fill="' + (on ? '#ff6f9f' : '#f9d6e3') + '"/></svg>'; }
  function hearts(n, max, size) { var s = ''; for (var i = 0; i < (max || 5); i++) s += heart(i < n, size || 18); return '<span class="tbk-hearts">' + s + '</span>'; }
  function chest(size) { return svg('<ellipse cx="50" cy="90" rx="34" ry="4" fill="#000" opacity=".1"/><rect x="14" y="44" width="72" height="42" rx="8" fill="#e9a23b" stroke="#b9741a" stroke-width="3"/><path d="M14 56Q50 28 86 56" fill="#f2b552" stroke="#b9741a" stroke-width="3"/><rect x="43" y="52" width="14" height="18" rx="4" fill="#ffe27a" stroke="#b9741a" stroke-width="2.5"/><path d="M20 22l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM80 16l1.6 4 4 1.6-4 1.6-1.6 4-1.6-4-4-1.6 4-1.6z" fill="#ffd54a"/>', size || 64); }


  /* خريطة الرحلة: done = عدد الأجزاء المنجزة (٠–٣٠)، تعرض صفحة من ٨ محطات حول الجزء الحالي */
  var PT = [[290, 500], [200, 455], [110, 400], [190, 345], [270, 290], [160, 235], [90, 180], [190, 125]];
  function ar(n) { return Number(n).toLocaleString('ar-EG'); }
  function journey(done, av, co, g) {
    done = Math.max(0, Math.min(30, done | 0)); var cur = Math.min(30, done + 1), pg = Math.floor((cur - 1) / 8), base = pg * 8, n = Math.min(8, 30 - base), c = co || '#ff8fb8';
    var d = 'M' + PT[0][0] + ' ' + PT[0][1], i, s = '';
    for (i = 1; i < n; i++) { var a = PT[i - 1], b = PT[i], my = (a[1] + b[1]) / 2; d += 'C' + a[0] + ' ' + my + ' ' + b[0] + ' ' + my + ' ' + b[0] + ' ' + b[1]; }
    s += '<path d="' + d + '" stroke="#fff" stroke-width="30" fill="none" stroke-linecap="round" opacity=".95"/><path d="' + d + '" stroke="#ffb3cc" stroke-width="4" fill="none" stroke-dasharray="2 12" stroke-linecap="round"/>';
    var last = base + n >= 30, ft = PT[n - 1];
    s += '<g transform="translate(' + (ft[0] + 34) + ' ' + (ft[1] - 74) + ')"><rect x="0" y="0" width="5" height="60" fill="#b9823a"/><path d="M5 2L50 14L5 28z" fill="#ff7aa8" stroke="#e0568b" stroke-width="2" stroke-linejoin="round"/></g>';
    for (i = 0; i < n; i++) {
      var num = base + i + 1, x = PT[i][0], y = PT[i][1], ok = num <= done, isCur = num === cur && done < 30;
      s += '<g>' + (ok ? '<circle cx="' + x + '" cy="' + y + '" r="24" fill="#fff"/><circle cx="' + x + '" cy="' + y + '" r="21" fill="' + c + '"/><text x="' + x + '" y="' + (y + 7) + '" text-anchor="middle" font-size="20" font-weight="800" fill="#fff">' + ar(num) + '</text><path transform="translate(' + (x + 14) + ' ' + (y - 36) + ')" d="M10 0l3 6.5 7 .9-5.2 4.8 1.4 7L10 15.8 3.8 19.2l1.4-7L0 7.4l7-.9z" fill="#ffcf3f" stroke="#e8a800" stroke-width="1.2" stroke-linejoin="round"/>' :
        isCur ? '<circle cx="' + x + '" cy="' + y + '" r="27" fill="none" stroke="' + c + '" stroke-width="4" stroke-dasharray="6 5"/><circle cx="' + x + '" cy="' + y + '" r="21" fill="#fff" fill-opacity=".85"/><text x="' + x + '" y="' + (y + 7) + '" text-anchor="middle" font-size="20" font-weight="800" fill="#c2447a">' + ar(num) + '</text><g transform="translate(' + (x - 26) + ' ' + (y - 76) + ')">' + char(av || 'bunny', 'happy', 52).replace('<svg class="tbk-svg"', '<svg class="tbk-svg tbk-bob"') + '</g>' :
          '<circle cx="' + x + '" cy="' + y + '" r="22" fill="#eaf3ff" stroke="#c4dbf5" stroke-width="3" stroke-dasharray="5 4"/><text x="' + x + '" y="' + (y + 7) + '" text-anchor="middle" font-size="19" font-weight="800" fill="#9bb4d6">' + ar(num) + '</text>') + '</g>';
    }
    var svgs = '<svg viewBox="0 0 360 560" width="100%" aria-hidden="true"><ellipse cx="60" cy="40" rx="46" ry="16" fill="#fff" opacity=".8"/><ellipse cx="310" cy="95" rx="40" ry="13" fill="#fff" opacity=".8"/><ellipse cx="45" cy="330" rx="36" ry="12" fill="#fff" opacity=".7"/>' + s + '</svg>';
    return '<div class="tbk-jmap"><div class="tbk-jflag">' + (last ? 'الجزء ٣٠ ★ ختمة!' : 'الجزء ' + ar(base + n)) + '</div>' + svgs + '</div><div class="tbk-jcard"><div class="px-head"><b style="font-size:19px;color:var(--th-text,#c2447a)">' + (done >= 30 ? 'ختمة كاملة! 🎉' : 'الجزء ' + ar(cur) + ' من ٣٠') + '</b><span class="tbk-pill" style="background:#eaf3ff;color:#3f78b8">' + (done === 0 ? (g === 'm' ? 'ابدأ رحلتك' : 'ابدئي رحلتك') : (done === 1 ? 'جزء واحد' : done === 2 ? 'جزءان' : ar(done) + (done <= 10 ? ' أجزاء' : ' جزءًا')) + (g === 'm' ? ' أنجزت' : ' أنجزتِ')) + '</span></div><div class="tbk-bar"><i style="width:' + Math.round(done / 30 * 100) + '%"></i></div></div>';
  }
  /* احتفال: قلوب ونجوم وقصاصات تتطاير لثوانٍ */
  function confetti() {
    if (!document.body || document.getElementById('tbkConf')) return;
    var box = document.createElement('div'); box.id = 'tbkConf'; box.setAttribute('aria-hidden', 'true'); var em = ['💖', '⭐', '🎀', '✨', '💗', '🌸'], h = '';
    for (var i = 0; i < 36; i++) h += '<i style="left:' + Math.round(Math.random() * 100) + '%;animation-delay:' + (Math.random() * .8).toFixed(2) + 's;font-size:' + (16 + Math.round(Math.random() * 16)) + 'px">' + em[i % em.length] + '</i>';
    box.innerHTML = h; document.body.appendChild(box); setTimeout(function () { box.remove(); }, 3200);
  }

  /* تحدي المجموعة (مشترك): c = {goal,name,tot,tg,left,month,per:[[اسم,نقاط,شخصية,لون]]} */
  function challenge(c) {
    var pct = Math.min(100, Math.round(c.tot / Math.max(1, c.tg) * 100)), fill = Math.round(pct / 5), sl = '', i;
    for (i = 0; i < 20; i++) sl += '<i' + (i < fill ? ' class="f"' : '') + '></i>';
    return '<div class="tbk-ch">' + chest(56) + '<div><b>تحدي ' + (c.month ? 'الشهر' : 'الأسبوع') + ': ' + esc(c.goal || '') + '</b><span class="px-sub">' + esc(c.name || '') + ' ♡</span></div></div><div class="tbk-slots">' + sl + '</div>' +
      '<div class="px-head"><b style="font-size:20px">' + ar(c.tot) + ' <small>/ ' + ar(c.tg) + ' نقطة</small></b><span class="tbk-pill">' + (c.left ? 'باقي ' + ar(c.left) + (c.left <= 2 ? ' يوم' : ' أيام') : 'آخر يوم') + '</span></div>' +
      '<div class="tbk-contrib">' + (c.per || []).map(function (x) { var l = look(x[0], x[2], x[3]); return '<div style="--c:' + l.co + '"><div class="tbk-av" style="width:50px;height:50px;margin:auto">' + char(l.av, 'happy', 42) + '</div>' + esc(x[0]) + ' ' + ar(x[1]) + '</div>'; }).join('') + '</div>' +
      '<div class="tbk-win">' + (c.tot >= c.tg ? '🎉 وصلتم للهدف! ' : 'عند الوصول للهدف: ') + esc(c.goal || 'بطاقة تهنئة للمجموعة كلها') + ' ✿</div>';
  }
  /* سلّم الرتب: يبيّن الرتب الثلاث والحالية مميّزة، وشريط التقدم للرتبة التالية */
  function ladder(stage, pct, txt, g, co) {
    var rk = rankOf(stage), t = '';
    for (var i = 0; i < 3; i++) t += '<div class="tbk-rk r' + i + (i === rk ? ' now' : '') + (i > rk ? ' lock' : '') + '">' + stars(i + 1, 3, 20) + rankName(i, g) + '</div>';
    return '<div class="tbk-ranks">' + t + '</div><div class="tbk-bar" style="--c:' + (co || '#ff6f9f') + '"><i style="width:' + Math.max(0, Math.min(100, pct | 0)) + '%"></i></div><div class="px-sub" style="margin-top:4px">' + esc(txt || '') + '</div>';
  }
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function hash(s) { var h = 5381; s = String(s || ''); for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h; }
  /* شكل الطالب: اختيار المعلم لو موجود، وإلا شخصية ولون ثابتان من الاسم */
  function look(name, av, co) {
    var h = hash(name), ok = AV.some(function (a) { return a[0] === av; });
    return { av: ok ? av : AV[h % AV.length][0], co: COLORS.indexOf(co) >= 0 ? co : COLORS[(h >> 3) % COLORS.length] };
  }
  function rankName(i, g) { return (RANKS[g === 'm' ? 'm' : 'f'] || RANKS.f)[Math.max(0, Math.min(2, i))]; }
  function rankOf(stage) { return stage >= 3 ? 2 : stage === 2 ? 1 : 0; }
  function on() { var b = document.body; if (!b) return false; var t = b.getAttribute('data-th'); return t === 'kawaii' || t === 'clouds' || b.getAttribute('data-chars') === 'on'; }
  function picker(cur, ccur) {
    return '<div class="tbk-lbl">اختاري الشخصية</div><div class="tbk-avs">' + AV.map(function (a) { return '<button type="button" class="tbk-avb' + (a[0] === cur ? ' on' : '') + '" data-tbkav="' + a[0] + '" aria-label="' + a[1] + '">' + char(a[0], 'happy', 38) + '</button>'; }).join('') + '</div>' +
      '<div class="tbk-lbl">اختاري اللون</div><div class="tbk-cols">' + COLORS.map(function (c) { return '<button type="button" class="tbk-col' + (c === ccur ? ' on' : '') + '" data-tbkco="' + c + '" style="background:' + c + '" aria-label="لون"></button>'; }).join('') + '</div>';
  }
  function petPicker(cur, gid) {
    return '<div class="tbk-pets">' + PETS.map(function (p) { return '<button type="button" class="tbk-avb' + (p[0] === cur ? ' on' : '') + '" data-gpet="' + gid + '|' + p[0] + '" aria-label="' + p[2] + '">' + char(p[0] === 'chick' ? 'chick' : p[0], 'happy', 34) + '</button>'; }).join('') + '</div>';
  }

  var css = '.tbk-svg{display:block}.tbk-av{flex:none;border-radius:50%;background:#fff;border:3px solid var(--c,#ff8fb8);display:grid;place-items:center;overflow:hidden}' +
    '.tbk-ranks{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:0 0 10px}.tbk-rk{background:var(--surface,#fff);border:3px solid var(--border-strong,#ffc2da);border-radius:20px;padding:8px 4px;text-align:center;font-size:12.5px;font-weight:800;color:var(--th-text,#c2447a);display:flex;flex-direction:column;align-items:center;gap:3px}.tbk-rk.r2{border-color:#ffe08a;color:#a97800}' +
    '.tbk-gen{display:flex;gap:6px;justify-content:center;margin:0 0 10px;font-size:12.5px}.tbk-gen button{flex:0 1 auto;padding:5px 12px;border-radius:999px;border:2px solid var(--border-strong,#ffc2da);background:var(--surface,#fff);color:var(--th-text,#c2447a);font:inherit;font-weight:700;cursor:pointer}.tbk-gen button.on{background:var(--accent,#ff8fb8);color:#fff;border-color:var(--accent,#ff8fb8)}' +
    '.tbk-row{display:flex;gap:12px;align-items:center;cursor:pointer;border:3px solid var(--border-strong,#ffc2da)!important;border-radius:26px!important}.tbk-rmain{flex:1;min-width:0}.tbk-rtop{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:3px}.tbk-rstars{display:flex;align-items:center;justify-content:space-between;gap:6px;margin-bottom:6px}.tbk-stars,.tbk-hearts{display:inline-flex;gap:2px;align-items:center}' +
    '.tbk-pill{background:var(--accent-soft,#ffe3ee);color:var(--th-text,#c2447a);padding:2px 10px;border-radius:999px;font-size:12px;font-weight:800;white-space:nowrap}' +
    '.tbk-bar{height:14px;border-radius:999px;background:var(--accent-soft,#ffe3ee);overflow:hidden}.tbk-bar i{display:block;height:100%;border-radius:999px;background:linear-gradient(90deg,var(--accent,#ff8fb8),var(--c,#ff6f9f))}' +
    '.tbk-pet{text-align:center}.tbk-pet-img{width:150px;height:150px;margin:6px auto;border-radius:50%;background:radial-gradient(circle at 50% 40%,#fff6c9,#ffe9a6);display:grid;place-items:center}.tbk-pet h4{margin:4px 0;font-size:18px;color:var(--th-text,#c2447a)}.tbk-sp{display:flex;align-items:center;justify-content:center;gap:8px;margin:6px 0;flex-wrap:wrap;font-size:13px}' +
    '.tbk-bubble{display:inline-block;background:var(--surface,#fff);border:3px solid var(--border-strong,#ffc2da);border-radius:999px;padding:4px 14px;font-weight:800;font-size:13px;color:var(--th-text,#c2447a);margin-bottom:6px}' +
    '.tbk-pets,.tbk-avs{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;margin:8px 0}.tbk-avb{padding:3px!important;width:48px;height:48px;border-radius:16px!important;border:3px solid var(--border,#ffd9e8)!important;background:#fff!important;box-shadow:none!important;display:grid;place-items:center;cursor:pointer}.tbk-avb.on{border-color:var(--accent,#ff8fb8)!important;background:var(--accent-soft,#ffe3ee)!important}' +
    '.tbk-cols{display:flex;gap:10px;justify-content:center;margin:8px 0}.tbk-col{width:34px;height:34px;padding:0!important;border-radius:50%!important;border:3px solid #fff!important;box-shadow:0 0 0 2px #e8d5dd!important;cursor:pointer}.tbk-col.on{box-shadow:0 0 0 4px var(--c,#ff8fb8)!important}.tbk-lbl{font-weight:800;font-size:13px;color:var(--th-text,#c2447a);margin-top:8px}' +
    '.tbk-ch{display:flex;gap:10px;align-items:center;margin-top:12px;padding-top:12px;border-top:2px dotted var(--border-strong,#ffc2da)}.tbk-ch b{display:block;color:var(--th-text,#c2447a)}.tbk-slots{display:grid;grid-template-columns:repeat(20,1fr);gap:3px;margin:10px 0}.tbk-slots i{height:20px;border-radius:999px;background:#dbeaff;border:2px solid #c9defa}.tbk-slots i.f{background:linear-gradient(180deg,#ffa4c4,#ff7aa8);border-color:#ff7aa8}' +
    '.tbk-contrib{display:flex;gap:10px;justify-content:space-around;flex-wrap:wrap;margin-top:8px}.tbk-contrib div{text-align:center;font-size:12.5px;font-weight:700}.tbk-win{margin-top:10px;background:linear-gradient(180deg,#fffdf6,#fff6dc);border-radius:22px;padding:10px;text-align:center;color:#c2447a;font-weight:800}' +
    '.tbk-my{border:3px solid #ffd9a8!important;border-radius:26px!important;background:linear-gradient(180deg,#fff,#fff5e6)!important;text-align:center}.tbk-my h3{margin:6px 0 2px;color:var(--c,#c2773a)}.tbk-meta{display:flex;gap:14px;justify-content:center;flex-wrap:wrap;font-size:13px;opacity:.85;margin-top:6px}';
   css += '.tbk-wob{transform-origin:50px 90px;animation:tbkwob 2.2s ease-in-out infinite}@keyframes tbkwob{25%{transform:rotate(-3deg)}75%{transform:rotate(3deg)}}.tbk-seg{display:flex;gap:6px;justify-content:center;margin:8px 0;font-size:12.5px;align-items:center;flex-wrap:wrap}.tbk-seg button{padding:4px 12px;border-radius:999px;border:2px solid var(--border-strong,#ffc2da);background:#fff;color:var(--th-text,#c2447a);font:inherit;font-weight:700;cursor:pointer}.tbk-seg button.on{background:var(--accent,#ff8fb8);color:#fff;border-color:var(--accent,#ff8fb8)}.tbk-rk.now{border-color:var(--accent,#ff8fb8);box-shadow:0 0 0 3px var(--accent-soft,#ffe3ee);transform:scale(1.04)}.tbk-rk.lock{opacity:.5;filter:grayscale(.6)}.tbk-jmap{position:relative;background:linear-gradient(180deg,#ffd9cf,#ffe9d6 35%,#e3efff 70%,#d6e8ff);border-radius:26px;padding:8px;margin-top:12px;overflow:hidden}.tbk-jflag{position:absolute;top:14px;right:16px;font-weight:800;font-size:14px;color:#c2447a;z-index:1}.tbk-jcard{background:#fff;border-radius:22px;padding:10px 14px;margin-top:8px;text-align:right}.tbk-jc{display:flex;gap:8px;justify-content:center;align-items:center;margin-top:8px}.tbk-jc button{padding:6px 14px;border-radius:999px;font-weight:800}.tbk-bob{animation:tbkbob 1.6s ease-in-out infinite}@keyframes tbkbob{50%{transform:translateY(-4px)}}#tbkConf{position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:99999}#tbkConf i{position:absolute;top:-30px;font-style:normal;animation:tbkfall 2.4s linear forwards}@keyframes tbkfall{to{transform:translateY(110vh) rotate(360deg)}}@media(prefers-reduced-motion:reduce){#tbkConf{display:none}.tbk-bob{animation:none}}';
  var st = document.createElement('style'); st.id = 'tbkCss'; st.textContent = css; (document.head || document.documentElement).appendChild(st);

  w.TBK = { AV: AV, PETS: PETS, COLORS: COLORS, char: char, egg: egg, pet: pet, petInfo: petInfo, star: star, stars: stars, heart: heart, hearts: hearts, chest: chest, look: look, rankName: rankName, rankOf: rankOf, on: on, picker: picker, petPicker: petPicker, hash: hash, challenge: challenge, ladder: ladder, journey: journey, confetti: confetti };
})(window);

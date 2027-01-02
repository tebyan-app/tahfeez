
const DAYS = ['السبت','الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة'];
const DAY_ICS = { 'السبت': 'SA', 'الأحد': 'SU', 'الاثنين': 'MO', 'الثلاثاء': 'TU', 'الأربعاء': 'WE', 'الخميس': 'TH', 'الجمعة': 'FR' };
let dsSelectedDay = '';
const MODES = ['أون لاين','أوف لاين'];
const APPT_TYPES = ['حفظ عادي','حفظ بالإجازة'];
const APPT_STATUS = ['مؤكد','بانتظار التأكيد','تم','مؤجّل','ملغي','غائب'];
const MATERIAL_KINDS = ['أساسي','ماضي قريب','ماضي بعيد','متن'];
const RECITE_STATES = ['سمّع','لم يسمّع','إعادة'];
const MASTERY_LEVELS = ['حافظ','مش حافظ','إعادة'];
const SCORE_SCALE = ['1','2','3','4','5'];
const ATTEND_STATES = ['حاضر','غائب بعذر','غائب بدون عذر','اعتذار'];

const APPT_FIELDS = [
  ['text', 'اسم الطالب'],
  ['select', MODES, 'نظام الحضور'],
  ['select', APPT_TYPES, 'نوع الحفظ'],
  ['select', DAYS, 'اليوم'],
  ['date', 'التاريخ'],
  ['time', 'من الساعة'],
  ['time', 'إلى الساعة'],
  ['select', APPT_STATUS, 'حالة الموعد'],
  ['text', 'ملاحظات']
];

const PLAN_FIELDS = [
  ['text', 'اسم الطالب'],
  ['date', 'التاريخ'],
  ['select', MATERIAL_KINDS, 'النوع (قرآن / متن)'],
  ['text', 'المقرر اليوم (سورة / آيات / اسم المتن والأبيات)'],
  ['select', RECITE_STATES, 'حالة التسميع'],
  ['select', MASTERY_LEVELS, 'نتيجة / إتقان'],
  ['select', SCORE_SCALE, 'تقييم الحفظ (1-5)'],
  ['select', SCORE_SCALE, 'تقييم التجويد (1-5)'],
  ['number', 'عدد مرات الغياب'],
  ['text', 'ملاحظات الأخطاء / إعادة']
];

const PLAN_LABELS = [
  'اسم الطالب',
  'التاريخ',
  'نوع المقرر',
  'المقرر اليوم (السورة / الآيات / المتن)',
  'حالة التسميع',
  'الإتقان (حافظ / مش حافظ / إعادة)',
  'تقييم الحفظ (من 1 إلى 5)',
  'تقييم التجويد (من 1 إلى 5)',
  'عدد مرات الغياب (يتحسب تلقائي)',
  'ملاحظات الأخطاء / إعادة'
];
const SCORE_WORDS = { '1': '1 — يحتاج تأسيسًا', '2': '2 — ضعيف', '3': '3 — متوسط', '4': '4 — جيد جدًا', '5': '5 — متقن' };

const quickFilter = { appt: 'all', plan: 'all', att: 'all' };
let toastTimer = null;
let currentDateStr = getTodayISO();

// تخزين آمن يعمل حتى في بيئات تقييد localStorage
const memoryStore = {};
function safeStorageGet(key) {
  try {
    return window.localStorage.getItem(key);
  } catch (e) {
    return Object.prototype.hasOwnProperty.call(memoryStore, key) ? memoryStore[key] : null;
  }
}
function safeStorageSet(key, value) {
  try {
    window.localStorage.setItem(key, value);
    tbMarkDirty(key);
    return true;
  } catch (e) {
    memoryStore[key] = value;
    if (!window.__tbStoreWarned && typeof showToast === 'function') {
      window.__tbStoreWarned = true;
      showToast('تعذّر الحفظ على هذا الجهاز (قد تكون المساحة ممتلئة أو التصفح خاص). احفظ نسخة احتياطية الآن.');
    }
    return false;
  }
}
/* v122: عدّاد تعديلات منذ آخر نسخة احتياطية (يُحفظ مباشرة ولا يدخل النسخة) */
function tbMarkDirty(key) {
  try {
    if (!key || key.indexOf('quran_platform_') !== 0) return;
    if (/water|theme_v1|pin_v1|ptcache|last_backup|dirty_v1|backup_nag|keymig|drive_fileid/.test(key)) return;
    const n = (Number(window.localStorage.getItem('quran_platform_dirty_v1')) || 0) + 1;
    window.localStorage.setItem('quran_platform_dirty_v1', String(n));
    if (n === 15 && typeof tbOnDirtyLimit === 'function') tbOnDirtyLimit();
  } catch (e) {}
}

function getTodayISO(refDate = new Date()) {
  const y = refDate.getFullYear();
  const m = String(refDate.getMonth() + 1).padStart(2, '0');
  const d = String(refDate.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getArabicDayName(dateStr) {
  if (!dateStr) return '';
  const parts = String(dateStr).split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return '';
  const dt = new Date(parts[0], parts[1] - 1, parts[2], 12, 0, 0);
  if (Number.isNaN(dt.getTime())) return '';
  const arabicMap = ['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
  return arabicMap[dt.getDay()];
}

function getNextDateForDayName(dayName, refDate = new Date()) {
  const names = ['الأحد','الاثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'];
  const target = names.indexOf(dayName);
  if (target < 0) return getTodayISO(refDate);
  const d = new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate(), 12, 0, 0);
  d.setDate(d.getDate() + ((target - d.getDay() + 7) % 7));
  return getTodayISO(d);
}

function getStartOfCurrentWeekISO(refDate = new Date()) {
  const d = new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate(), 12, 0, 0);
  const diff = (d.getDay() + 1) % 7;
  d.setDate(d.getDate() - diff);
  return getTodayISO(d);
}

function isAbsentStatus(val) {
  return val === 'غائب' || val === 'غائب بعذر' || val === 'غائب بدون عذر';
}


const QURAN_VERSES = [
  '﴿ وَرَتِّلِ الْقُرْآنَ تَرْتِيلًا ﴾',
  '﴿ إِنَّ هَٰذَا الْقُرْآنَ يَهْدِي لِلَّتِي هِيَ أَقْوَمُ ﴾',
  '﴿ وَإِذَا قُرِئَ الْقُرْآنُ فَاسْتَمِعُوا لَهُ وَأَنصِتُوا لَعَلَّكُمْ تُرْحَمُونَ ﴾',
  '﴿ كِتَابٌ أَنزَلْنَاهُ إِلَيْكَ مُبَارَكٌ لِّيَدَّبَّرُوا آيَاتِهِ ﴾',
  '﴿ فَاقْرَءُوا مَا تَيَسَّرَ مِنَ الْقُرْآنِ ﴾'
];
let verseIdx = 0;
let lastVerseTick = -1;

function updateLiveDateAndTime() {
  const secTick = Math.floor(Date.now() / 12000);
  if (secTick !== lastVerseTick) {
    lastVerseTick = secTick;
    const vEl = document.getElementById('quranVerseBanner');
    if (vEl) vEl.textContent = QURAN_VERSES[verseIdx % QURAN_VERSES.length];
    verseIdx += 1;
  }
  const now = new Date();
  const todayISO = getTodayISO(now);
  const dayName = getArabicDayName(todayISO);

  const dateText = now.toLocaleDateString('ar-EG', {
    weekday: 'long',
    day: 'numeric',
    month: 'long'
  });
  const timeText = now.toLocaleTimeString('ar-EG', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });

  const dateEl = document.getElementById('liveDateBanner');
  const timeEl = document.getElementById('liveTimeBanner');
  if (dateEl && !window.__tbHdrSub) dateEl.textContent = dateText;
  if (timeEl) timeEl.textContent = timeText;

  if (todayISO !== currentDateStr) {
    currentDateStr = todayISO;
    const apptBody = getTable('appt').tBodies[0];
    [...apptBody.rows].forEach(tr => {
      const controls = getRowControls(tr);
      const hasName = normalizeStudentName(controls[0]?.value).length > 0;
      if (!hasName && controls[4]) {
        controls[4].value = todayISO;
        if (controls[3] && dayName) controls[3].value = dayName;
      }
    });
    saveData('appt');
  }
}


/* ===== v118: نوافذ داخلية بدل رسائل المتصفح (من غير ظهور رابط الموقع) ===== */
function tbDialog(o) {
  return new Promise(resolve => {
    const ov = document.createElement('div');
    ov.style.cssText = 'position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:16px';
    const card = document.createElement('div');
    card.className = 'modal-card';
    card.dir = document.documentElement.dir || 'rtl';
    card.style.cssText = 'background:var(--surface);color:var(--text);width:100%;max-width:400px;padding:18px;display:flex;flex-direction:column;gap:12px;max-height:90vh;overflow:auto';
    if (o.title) { const h = document.createElement('h3'); h.textContent = o.title; h.style.margin = '0'; card.appendChild(h); }
    if (o.message) { const m = document.createElement('div'); m.textContent = o.message; m.style.cssText = 'white-space:pre-line;line-height:1.8;font-weight:700'; card.appendChild(m); }
    let inp = null;
    if (o.input) {
      inp = document.createElement('input');
      inp.type = o.input === 'pin' ? 'password' : 'text';
      if (o.input === 'pin') inp.inputMode = 'numeric';
      card.appendChild(inp);
    }
    (o.nodes || []).forEach(n => card.appendChild(n));
    const row = document.createElement('div');
    row.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px';
    const cancelVal = ('cancel' in o) ? o.cancel : null;
    const done = v => { ov.remove(); document.removeEventListener('keydown', onKey, true); resolve(v); };
    const onKey = e => {
      if (e.key === 'Escape') { e.preventDefault(); done(cancelVal); }
      else if (e.key === 'Enter' && inp && document.activeElement === inp) { e.preventDefault(); done(inp.value); }
    };
    const btnEls = [];
    (o.buttons || []).forEach(b => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = b.label;
      if (b.cls) btn.className = b.cls;
      btn.addEventListener('click', () => { const v = typeof b.value === 'function' ? b.value(inp) : b.value; if (v === undefined) return; done(v); });
      row.appendChild(btn);
      btnEls.push(btn);
    });
    card.appendChild(row);
    ov.addEventListener('click', e => { if (e.target === ov) done(cancelVal); });
    document.addEventListener('keydown', onKey, true);
    ov.appendChild(card);
    document.body.appendChild(ov);
    if (inp) inp.focus();
    if (o.onReady) o.onReady(btnEls, card, inp);
  });
}
function tbConfirm(message, okLabel) {
  return tbDialog({ message, cancel: false, buttons: [{ label: okLabel || 'تأكيد', value: true }, { label: 'إلغاء', cls: 'secondary', value: false }] });
}
function tbPrompt(message, kind) {
  return tbDialog({ message, input: kind || 'text', cancel: null, buttons: [{ label: 'تأكيد', value: i => i.value }, { label: 'إلغاء', cls: 'secondary', value: null }] });
}

/* ===== v118: تعارض المواعيد ===== */
function timesOverlap(f1, t1, f2, t2) { return !!(f1 && t1 && f2 && t2) && f1 < t2 && f2 < t1; }
function fmtSlot(f, t) { return (typeof formatTime12Ar === 'function' ? formatTime12Ar(f) + ' - ' + formatTime12Ar(t) : f + ' - ' + t); }

function findWeeklyConflicts(name, dayTimes) {
  const mapObj = readWeeklyScheduleMap();
  const me = studentKey(name);
  const hiddenSet = new Set(readHiddenRosterNames()); /* v160: الطالب المحذوف لا يُحسب في التعارض */
  const res = [];
  Object.keys(mapObj).forEach(k => {
    const it = mapObj[k];
    if (!it || k === me || !Array.isArray(it.days) || !normalizeStudentName(it.name)) return;
    const ik = studentKey(it.name);
    if (ik === me || hiddenSet.has(ik)) return;
    Object.keys(dayTimes).forEach(d => {
      if (!it.days.includes(d)) return;
      const sl = getDaySlot(it, d);
      if (!timesOverlap(dayTimes[d].from, dayTimes[d].to, sl.from, sl.to)) return;
      const g = it.groups && it.groups[d];
      const same = sl.from === dayTimes[d].from && sl.to === dayTimes[d].to;
      if (g && same && mapObj[me] && mapObj[me].groups && mapObj[me].groups[d] === g) return;
      res.push({ day: d, key: k, name: normalizeStudentName(it.name), from: sl.from, to: sl.to });
    });
  });
  return res;
}

async function askConflict(lines, canGroup) {
  const buttons = [];
  if (canGroup) buttons.push({ label: '👥 أضيفه معه كمجموعة', value: 'group' });
  buttons.push({ label: 'احفظ رغم التعارض', cls: 'secondary', value: 'keep' });
  buttons.push({ label: 'تعديل الوقت', cls: 'secondary', value: 'edit' });
  return tbDialog({ title: 'تعارض في المواعيد', message: lines.join('\n'), cancel: 'edit', buttons });
}

let apptConflictTimer = null;
const apptConflictAsked = new Set();
function scheduleApptConflictCheck(tr) {
  clearTimeout(apptConflictTimer);
  apptConflictTimer = setTimeout(() => checkApptConflict(tr), 900);
}
async function checkApptConflict(tr) {
  if (!tr || !tr.isConnected) return;
  const c = getRowControls(tr);
  const name = normalizeStudentName(c[0]?.value), date = c[4]?.value, f = c[5]?.value, t = c[6]?.value, st = c[7]?.value;
  const inactive = ['ملغي', 'مؤجّل', 'غائب', 'تم'];
  if (!name || !date || !f || !t || t <= f || inactive.includes(st)) return;
  const hits = [];
  [...getTable('appt').tBodies[0].rows].forEach(o => {
    if (o === tr) return;
    const oc = getRowControls(o);
    const on = normalizeStudentName(oc[0]?.value);
    if (!on || studentKey(on) === studentKey(name) || oc[4]?.value !== date || inactive.includes(oc[7]?.value)) return;
    if (!timesOverlap(f, t, oc[5]?.value, oc[6]?.value)) return;
    const grouped = (c[8]?.value || '').includes('👥') && (oc[8]?.value || '').includes('👥') && oc[5].value === f && oc[6].value === t;
    if (grouped) return;
    hits.push({ row: o, name: on, from: oc[5].value, to: oc[6].value });
  });
  if (!hits.length) return;
  const sig = [name, date, f, t, hits.map(h => h.name).join(',')].join('|');
  if (apptConflictAsked.has(sig)) return;
  apptConflictAsked.add(sig);
  const lines = ['«' + name + '» (' + fmtSlot(f, t) + ') يتعارض مع:'].concat(hits.map(h => '• «' + h.name + '» (' + fmtSlot(h.from, h.to) + ')'));
  const choice = await askConflict(lines, true);
  if (choice === 'group') {
    const h0 = hits[0];
    c[5].value = h0.from; c[6].value = h0.to;
    const tag = '👥 مجموعة مع ' + h0.name;
    c[8].value = ((c[8].value || '').replace(/👥[^|]*$/, '').trim() + ' ' + tag).trim();
    const oc = getRowControls(h0.row);
    if (!(oc[8].value || '').includes('👥')) oc[8].value = ((oc[8].value || '') + ' 👥 مجموعة مع ' + name).trim();
    saveData('appt'); filterRows('appt');
    showToast('تمت إضافته مع «' + h0.name + '» كمجموعة');
  } else if (choice === 'edit') {
    c[5].focus();
  }
}

function showToast(msg) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

function storageKey(kind) {
  return kind === 'appt' ? 'quran_platform_appt_v1' : 'quran_platform_plan_v1';
}

function getTable(kind) {
  return document.getElementById(kind === 'appt' ? 'apptTable' : 'planTable');
}

function getRowControls(tr) {
  return [...tr.querySelectorAll('input, select, textarea')];
}

function readRows(kind) {
  const table = getTable(kind);
  return [...table.tBodies[0].rows].map(tr =>
    getRowControls(tr).map(el => el.value)
  );
}

function normalizeStudentName(name) {
  return String(name ?? '').trim().replace(/\s+/g, ' ');
}

function studentKey(name) {
  return normalizeStudentName(name)
    .replace(/[\u064B-\u0652\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
    .toLowerCase();
}

function escapeHTML(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function refreshStudentsDatalist() {
  const dl = document.getElementById('studentsList');
  if (!dl) return;
  const names = new Set();
  const hiddenDl = new Set(readHiddenRosterNames());
  readRows('appt').forEach(r => {
    const n = normalizeStudentName(r[0]);
    if (n) names.add(n);
  });
  readRows('plan').forEach(r => {
    const n = normalizeStudentName(r[0]);
    if (n) names.add(n);
  });
  readAbsenceLog().forEach(x => {
    const n = normalizeStudentName(x.name);
    if (n) names.add(n);
  });
  readRosterStudents().forEach(x => {
    const n = normalizeStudentName(x.name);
    if (n) names.add(n);
  });
  dl.innerHTML = [...names].filter(n => !hiddenDl.has(studentKey(n))).map(n => `<option value="${escapeHTML(n)}"></option>`).join('');
}

function pullStudentsFromAppt() {
  const hiddenPull = new Set(readHiddenRosterNames());
  const apptNames = [...new Set(
    readRows('appt').map(r => normalizeStudentName(r[0])).filter(n => n && !hiddenPull.has(studentKey(n)))
  )];
  if (!apptNames.length) {
    showToast('سجّل اسم طالب في المواعيد أولًا');
    return;
  }
  const todayISO = getTodayISO();
  const existing = new Set(
    readRows('plan').filter(r => r[1] === todayISO).map(r => studentKey(r[0])).filter(Boolean)
  );
  let added = 0;
  tbBatch(() => apptNames.forEach(name => {
    if (!existing.has(studentKey(name))) {
      addRow('plan', [name, todayISO, 'أساسي', '', '', '', '', '', getStudentAbsenceCount(name), ''], false);
      added += 1;
    }
  }));
  if (added > 0) {
    saveData('plan');
    showToast(`تمت إضافة ${added} طالب إلى تسميع اليوم`);
  } else {
    showToast('جميع طلاب المواعيد مضافون بالفعل');
  }
}

function saveData(kind) {
  const serialized = JSON.stringify(readRows(kind));
  const persisted = safeStorageSet(storageKey(kind), serialized);
  const statusEl = document.getElementById('saveStatus');
  if (statusEl) {
    if (persisted) {
      statusEl.textContent = 'تم الحفظ تلقائيًا.';
      statusEl.style.color = 'var(--muted)';
    } else {
      statusEl.textContent = 'تنبيه: المتصفح يقيّد التخزين المحلي؛ استخدم «تحميل نسخة JSON» من تبويب النسخ والتصدير للاحتفاظ بالبيانات.';
      statusEl.style.color = 'var(--warn)';
    }
  }
  refreshAllViews();
}

function tbBatch(fn) {
  window.__tbBatch = (window.__tbBatch || 0) + 1;
  try { fn(); } finally {
    window.__tbBatch--;
    if (!window.__tbBatch && window.__tbPending) { window.__tbPending = false; refreshAllViews(); }
  }
}
function refreshAllViews() {
  if (window.__tbBatch) { window.__tbPending = true; return; }
  renderWeeklyScheduleTable();
  renderDailySchedule();
  refreshStudentsDatalist();
  updateRowHighlight('appt');
  updateRowHighlight('plan');
  updateStats('appt');
  updateStats('plan');
  updateCount('appt');
  updateCount('plan');
  renderConfirmedAppointmentsTable();
  renderAttendanceHub();
  updateBackupStats();
  renderAbsenceLog();
  renderStudentsTotalTable();
  renderTrash();
  renderHisnSection();
  updateBackupNudge();
  fillStudentSelects();
  try { renderHome(); } catch (e) {}
  try { renderPoints(); } catch (e) {}
  try { renderTasks(); } catch (e) {}
}

function updateRowHighlight(kind) {
  const table = getTable(kind);
  [...table.tBodies[0].rows].forEach(tr => {
    tr.classList.remove('status-done', 'status-bad', 'status-warn');
    const controls = getRowControls(tr);
    const confirmBtn = tr.querySelector('.confirm-btn');

    if (kind === 'appt') {
      const st = controls[7]?.value || '';
      const isOk = st === 'مؤكد' || st === 'تم';
      if (isOk) tr.classList.add('status-done');
      else if (isAbsentStatus(st) || st === 'ملغي') tr.classList.add('status-bad');
      else if (st === 'بانتظار التأكيد' || st === 'مؤجّل') tr.classList.add('status-warn');

      if (confirmBtn) {
        confirmBtn.classList.toggle('confirmed', isOk);
        confirmBtn.textContent = isOk ? '✅ مؤكد' : 'تأكيد';
      }
    } else {
      const st = controls[4]?.value || '';
      const att = controls[8]?.value || '';
      const isDone = st === 'سمّع';
      if (isDone) tr.classList.add('status-done');
      else if (st === 'لم يسمّع' || st === 'إعادة' || isAbsentStatus(att)) tr.classList.add('status-bad');
      

      if (confirmBtn) {
        confirmBtn.classList.toggle('confirmed', isDone);
        confirmBtn.textContent = isDone ? '✅ سمّع' : 'تأكيد';
      }
    }
  });
}

function updateStats(kind) {
  const rows = readRows(kind);
  const el = document.getElementById(kind === 'appt' ? 'statsAppt' : 'statsPlan');
  if (!el) return;

  if (kind === 'appt') {
    const validRows = rows.filter(r => normalizeStudentName(r[0]).length > 0);
    const confirmed = validRows.filter(r => r[7] === 'مؤكد' || r[7] === 'تم').length;
    el.innerHTML =
      `<span class="stat-pill">إجمالي المواعيد: ${validRows.length}</span>` +
      `<span class="stat-pill ok">مؤكد / تم: ${confirmed}</span>`;
  } else {
    const validRows = rows.filter(r => normalizeStudentName(r[0]).length > 0);
    const asasiCnt = validRows.filter(r => r[2] === 'أساسي' || r[2] === 'قرآن').length;
    const nearCnt = validRows.filter(r => r[2] === 'ماضي قريب').length;
    const farCnt = validRows.filter(r => r[2] === 'ماضي بعيد').length;
    const matnCnt = validRows.filter(r => r[2] === 'متن').length;
    el.innerHTML =
      `<span class="stat-pill">المسجل: ${validRows.length}</span>` +
      `<span class="stat-pill">أساسي: ${asasiCnt} | ماضي قريب: ${nearCnt} | ماضي بعيد: ${farCnt} | متن: ${matnCnt}</span>`;
  }
}

function createFieldControl(field, initialValue) {
  const [typeOrKind, optionsOrPlaceholder, ariaLabelText] = field;
  if (typeOrKind === 'select') {
    const sel = document.createElement('select');
    sel.setAttribute('aria-label', ariaLabelText || 'اختيار');
    sel.add(new Option('— اختر —', ''));
    const isScore = optionsOrPlaceholder === SCORE_SCALE;
    optionsOrPlaceholder.forEach(v => sel.add(new Option(isScore ? (SCORE_WORDS[v] || v) : v, v)));
    if (initialValue !== undefined && initialValue !== null) {
      sel.value = String(initialValue);
    }
    return sel;
  }

  const inp = document.createElement('input');
  inp.type = typeOrKind;
  inp.placeholder = optionsOrPlaceholder || '';
  inp.setAttribute('aria-label', optionsOrPlaceholder || 'إدخال');
  if (typeOrKind === 'number') {
    inp.min = '0';
    inp.step = '1';
    const numVal = Number(initialValue);
    inp.value = String(Number.isFinite(numVal) && numVal >= 0 ? Math.floor(numVal) : 0);
  } else if (initialValue !== undefined && initialValue !== null) {
    inp.value = String(initialValue);
  }
  return inp;
}

function addRow(kind, values = [], focusFirst = false) {
  const table = getTable(kind);
  const fields = kind === 'appt' ? APPT_FIELDS : PLAN_FIELDS;
  const tr = table.tBodies[0].insertRow();

  const rowVals = Array.isArray(values) ? [...values] : [];
  const todayISO = getTodayISO();

  if (rowVals.length === 0) {
    if (kind === 'appt') {
      rowVals[3] = getArabicDayName(todayISO);
      rowVals[4] = todayISO;
      rowVals[7] = 'مؤكد';
    } else {
      rowVals[1] = todayISO;
      rowVals[2] = 'أساسي';
      rowVals[4] = '';
    }
  }

  fields.forEach((field, idx) => {
    const td = tr.insertCell();
    if (kind === 'plan' && PLAN_LABELS[idx]) td.dataset.label = PLAN_LABELS[idx];
    const ctrl = createFieldControl(field, rowVals[idx]);
    if (idx === 0) {
      ctrl.setAttribute('list', 'studentsList');
    }

    const handleChange = () => {
      if (field[0] === 'number' && Number(ctrl.value) < 0) {
        ctrl.value = '0';
      }
      if (kind === 'appt' && idx === 0 && normalizeStudentName(ctrl.value)) unhideRosterStudent(ctrl.value);
      if (kind === 'appt' && idx === 3 && ctrl.value) {
        const dateInp = tr.cells[4]?.querySelector('input');
        if (dateInp) dateInp.value = getNextDateForDayName(ctrl.value);
      }
      if (kind === 'appt' && idx === 4 && ctrl.value) {
        const daySel = tr.cells[3]?.querySelector('select');
        const arabicDay = getArabicDayName(ctrl.value);
        if (daySel && arabicDay) daySel.value = arabicDay;
      }
      if (kind === 'plan' && idx === 0) {
        const absInp = tr.cells[8]?.querySelector('input');
        if (absInp) {
          absInp.value = String(getStudentAbsenceCount(ctrl.value));
        }
      }
      if (kind === 'plan' && idx === 4) tr.dataset.keepOpen = '1';
      saveData(kind);
      filterRows(kind);
      if (kind === 'appt' && idx >= 3 && idx <= 7) scheduleApptConflictCheck(tr);
    };

    ctrl.addEventListener('change', () => { clearTimeout(ctrl._t); handleChange(); });
    if (ctrl.tagName === 'INPUT') {
      ctrl.addEventListener('input', () => { clearTimeout(ctrl._t); ctrl._t = setTimeout(handleChange, 250); });
    }
    td.appendChild(ctrl);
  });

  // عمود تأكيد / حذف
  const tdAction = tr.insertCell();
  const group = document.createElement('div');
  group.className = 'action-group';

  const confirmBtn = document.createElement('button');
  confirmBtn.type = 'button';
  confirmBtn.className = 'confirm-btn';
  confirmBtn.textContent = 'تأكيد';

  confirmBtn.addEventListener('click', () => {
    const controls = getRowControls(tr);
    const studentName = normalizeStudentName(controls[0]?.value);
    if (!studentName) {
      showToast('اكتب اسم الطالب أولًا ثم اضغط تأكيد');
      controls[0]?.focus();
      return;
    }

    if (kind === 'appt') {
      if (controls[7]) {
        controls[7].value = (controls[7].value === 'مؤكد') ? 'تم' : 'مؤكد';
      }
      saveData('appt');
      filterRows('appt');
      showToast(`تم تأكيد موعد «${studentName}»`);
    } else {
      const needed = [[5, 'الإتقان'], [6, 'تقييم الحفظ'], [7, 'تقييم التجويد']];
      const missing = needed.find(([i]) => controls[i] && !controls[i].value);
      if (missing) {
        showToast('اختر «' + missing[1] + '» أولًا، ثم اضغط «تأكيد»');
        controls[missing[0]].focus();
        return;
      }
      const prevState = controls[4] ? controls[4].value : '';
      if (controls[4]) controls[4].value = 'سمّع';
      delete tr.dataset.keepOpen;
      saveData('plan');
      filterRows('plan');
      showToast(`تم تأكيد تسميع «${studentName}» واختفى من القائمة`);
      showActionPill('↩ تراجع عن تأكيد «' + studentName + '»', () => {
        if (controls[4]) controls[4].value = prevState;
        tr.dataset.keepOpen = '1';
        saveData('plan'); filterRows('plan');
        showToast('رجع التسميع للقائمة');
      });
    }
  });

  const delBtn = document.createElement('button');
  delBtn.type = 'button';
  delBtn.className = 'danger';
  delBtn.textContent = 'حذف';

  delBtn.addEventListener('click', async () => {
    const nm = normalizeStudentName(getRowControls(tr)[0]?.value);
    if (nm && !(await tbConfirm('حذف سجل «' + nm + '»؟ يمكنك التراجع بعدها لمدة 8 ثوانٍ.', 'حذف'))) return;
    if (kind === 'plan' && nm) markAutoPlanRemoved(nm, getRowControls(tr)[1]?.value);
    const vals = getRowControls(tr).map(c => c.value);
    tr.remove();
    let cascade = null;
    if (kind === 'appt' && nm && ['مؤكد', 'بانتظار التأكيد', ''].includes(vals[7] || '')) {
      const k = studentKey(nm);
      const stillHas = readRows('appt').some(r => studentKey(r[0]) === k);
      if (!stillHas) cascade = purgeStudentSchedule(nm, false);
    }
    let trashId = null;
    if (nm || vals.some(v => v)) {
      const dTxt = kind === 'appt' ? vals[4] : vals[1];
      trashId = addToTrash(kind, (kind === 'appt' ? 'موعد: ' : 'تسميع: ') + (nm || 'بدون اسم') + (dTxt ? ' — ' + dTxt : ''), { kind, vals, cascade });
    }
    showActionPill('↩ تراجع عن حذف «' + (nm || 'السجل') + '»', () => { if (cascade) restoreStudentSchedule(cascade); addRow(kind, vals, false); saveData(kind); if (trashId) dropTrash(trashId); refreshAllViews(); showToast('تم استرجاع السجل'); });
    saveData(kind);
    showToast('تم حذف السجل (موجود في المحذوفات)');
  });

  group.appendChild(confirmBtn);
  if (kind === 'plan') {
    const extraBtn = document.createElement('button');
    extraBtn.type = 'button';
    extraBtn.className = 'secondary';
    extraBtn.textContent = '＋ مقرر إضافي اليوم';
    extraBtn.title = 'إضافة أو تعديل (أساسي / ماضي قريب / ماضي بعيد / متن) في نفس صف الطالب';
    extraBtn.addEventListener('click', () => {
      togglePlanPartsPanel(tr);
    });
    group.appendChild(extraBtn);
  }
  group.appendChild(delBtn);
  tdAction.appendChild(group);

  refreshAllViews();

  if (focusFirst) {
    const firstInput = tr.querySelector('input[type="text"]');
    if (firstInput) {
      setTimeout(() => firstInput.focus(), 10);
    }
  }
}


const DAILY_PLAN_TYPES = ['أساسي', 'ماضي قريب', 'ماضي بعيد', 'متن'];

function planPartsStorageKey() {
  return 'quran_platform_plan_parts_v1';
}

function readPlanPartsMap() {
  try {
    const raw = safeStorageGet(planPartsStorageKey());
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (e) {
    return {};
  }
}

function writePlanPartsMap(mapObj) {
  safeStorageSet(planPartsStorageKey(), JSON.stringify(mapObj));
}

function getPlanRowKey(tr) {
  if (!tr.dataset.planUid) {
    tr.dataset.planUid = 'p_' + Math.random().toString(36).slice(2, 10);
  }
  const ctrls = getRowControls(tr);
  const nameKey = studentKey(ctrls[0]?.value);
  const dateKey = ctrls[1]?.value || '';
  if (nameKey && dateKey) {
    return `${nameKey}__${dateKey}`;
  }
  return tr.dataset.planUid;
}

function composeCombinedPlanText(partsObj, primaryType, primaryText) {
  const cleanPrimary = String(primaryText || '').trim();
  const segments = [];
  DAILY_PLAN_TYPES.forEach(t => {
    const val = String(partsObj[t] || '').trim();
    if (val) {
      segments.push(`${t}: ${val}`);
    }
  });
  if (segments.length > 0) {
    return segments.join(' + ');
  }
  if (cleanPrimary && primaryType) {
    return `${primaryType}: ${cleanPrimary}`;
  }
  return cleanPrimary;
}

function attachInlinePlanPartsUI(tr) {
  const topicTd = tr.cells[3];
  if (!topicTd || topicTd.querySelector('.plan-parts-panel')) return;

  const mainTopicInp = topicTd.querySelector('input');
  if (!mainTopicInp) return;

  const summaryChip = document.createElement('div');
  summaryChip.className = 'plan-parts-summary-chip';

  const panel = document.createElement('div');
  panel.className = 'plan-parts-panel';

  const mapObj = readPlanPartsMap();
  const rowKey = getPlanRowKey(tr);
  const savedParts = (mapObj[rowKey] && typeof mapObj[rowKey] === 'object') ? mapObj[rowKey] : {};

  const ctrls = getRowControls(tr);
  const initialType = ctrls[2]?.value || 'أساسي';
  const partsState = {
    'أساسي': savedParts['أساسي'] || (initialType === 'أساسي' ? mainTopicInp.value : ''),
    'ماضي قريب': savedParts['ماضي قريب'] || (initialType === 'ماضي قريب' ? mainTopicInp.value : ''),
    'ماضي بعيد': savedParts['ماضي بعيد'] || (initialType === 'ماضي بعيد' ? mainTopicInp.value : ''),
    'متن': savedParts['متن'] || (initialType === 'متن' ? mainTopicInp.value : '')
  };

  const inputsByType = {};

  function syncAll() {
    const currentCtrls = getRowControls(tr);
    const activeType = currentCtrls[2]?.value || 'أساسي';
    const combined = composeCombinedPlanText(partsState, activeType, mainTopicInp.value);

    const activeTypesList = DAILY_PLAN_TYPES.filter(t => String(partsState[t] || '').trim().length > 0);
    if (activeTypesList.length > 0) {
      mainTopicInp.value = combined;
      summaryChip.textContent = `مشمول اليوم: ${activeTypesList.join(' + ')}`;
      summaryChip.style.display = 'block';
    } else {
      summaryChip.textContent = '';
      summaryChip.style.display = 'none';
    }

    const latestKey = getPlanRowKey(tr);
    const latestMap = readPlanPartsMap();
    latestMap[latestKey] = { ...partsState };
    writePlanPartsMap(latestMap);
    saveData('plan');
    filterRows('plan');
  }

  DAILY_PLAN_TYPES.forEach(typeName => {
    const rowDiv = document.createElement('div');
    rowDiv.className = 'plan-part-row';

    const tag = document.createElement('span');
    tag.className = 'plan-part-tag';
    tag.textContent = typeName;

    const pInp = document.createElement('input');
    pInp.type = 'text';
    pInp.placeholder = `مقرر ${typeName}...`;
    pInp.value = partsState[typeName] || '';
    pInp.addEventListener('input', () => {
      partsState[typeName] = pInp.value;
      if (!mainTopicInp.value.trim() && pInp.value.trim() && currentCtrls2Value(tr) === typeName) {
        mainTopicInp.value = pInp.value;
      }
      syncAll();
    });

    inputsByType[typeName] = pInp;
    rowDiv.appendChild(tag);
    rowDiv.appendChild(pInp);
    panel.appendChild(rowDiv);
  });

  function currentCtrls2Value(rowEl) {
    return getRowControls(rowEl)[2]?.value || 'أساسي';
  }

  // Keep primary type input synced if user types directly in mainTopicInp
  mainTopicInp.addEventListener('input', () => {
    const activeType = currentCtrls2Value(tr);
    const hasMulti = DAILY_PLAN_TYPES.some(t => t !== activeType && String(partsState[t] || '').trim().length > 0);
    if (!hasMulti && DAILY_PLAN_TYPES.includes(activeType)) {
      partsState[activeType] = mainTopicInp.value;
      if (inputsByType[activeType]) {
        inputsByType[activeType].value = mainTopicInp.value;
      }
      const latestKey = getPlanRowKey(tr);
      const latestMap = readPlanPartsMap();
      latestMap[latestKey] = { ...partsState };
      writePlanPartsMap(latestMap);
    }
  });

  topicTd.appendChild(summaryChip);
  topicTd.appendChild(panel);

  const activeTypesList = DAILY_PLAN_TYPES.filter(t => String(partsState[t] || '').trim().length > 0);
  if (activeTypesList.length > 0) {
    summaryChip.textContent = `مشمول اليوم: ${activeTypesList.join(' + ')}`;
    summaryChip.style.display = 'block';
  } else {
    summaryChip.style.display = 'none';
  }
}

function togglePlanPartsPanel(tr) {
  attachInlinePlanPartsUI(tr);
  const panel = tr.querySelector('.plan-parts-panel');
  if (!panel) return;
  const willOpen = !panel.classList.contains('open');
  panel.classList.toggle('open', willOpen);
  if (willOpen) {
    const firstPartInp = panel.querySelector('input');
    if (firstPartInp) setTimeout(() => firstPartInp.focus(), 10);
  }
}

function weeklyScheduleStorageKey() {
  return 'quran_platform_weekly_schedule_v1';
}

function readWeeklyScheduleMap() {
  try {
    const raw = safeStorageGet(weeklyScheduleStorageKey());
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch (e) {
    return {};
  }
}

function writeWeeklyScheduleMap(mapObj) {
  safeStorageSet(weeklyScheduleStorageKey(), JSON.stringify(mapObj));
}

function toggleStudentWeeklyDay(studentName, dayName) {
  const clean = normalizeStudentName(studentName);
  if (!clean || !DAYS.includes(dayName)) return;
  const mapObj = readWeeklyScheduleMap();
  const key = studentKey(clean);
  const cur = mapObj[key] || { name: clean, days: [], time: '', confirmed: false };
  const currentDays = Array.isArray(cur.days) ? [...cur.days] : [];
  const exists = currentDays.includes(dayName);
  const nextDays = exists ? currentDays.filter(d => d !== dayName) : [...currentDays, dayName];
  mapObj[key] = {
    ...cur,
    name: clean,
    days: nextDays,
    confirmed: false
  };
  writeWeeklyScheduleMap(mapObj);
  renderWeeklyScheduleTable();
}

function setStudentWeeklyTime(studentName, timeVal, field = 'time') {
  const clean = normalizeStudentName(studentName);
  if (!clean) return;
  const mapObj = readWeeklyScheduleMap();
  const key = studentKey(clean);
  const cur = mapObj[key] || { name: clean, days: [], time: '', endTime: '', confirmed: false };
  mapObj[key] = {
    ...cur,
    name: clean,
    [field]: timeVal || '',
    confirmed: false
  };
  writeWeeklyScheduleMap(mapObj);
  renderWeeklyScheduleTable();
}

const DEFAULT_SESSION_MIN = 30;
function addMinutesToTime(t, mins = DEFAULT_SESSION_MIN) {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(t || ''));
  if (!m) return '';
  const total = (Number(m[1]) * 60 + Number(m[2]) + mins) % 1440;
  return String(Math.floor(total / 60)).padStart(2, '0') + ':' + String(total % 60).padStart(2, '0');
}

function formatTime12Ar(time24) {
  if (!time24 || !time24.includes(':')) return '';
  const parts = time24.split(':');
  let h = parseInt(parts[0], 10);
  const m = parts[1] || '00';
  if (Number.isNaN(h)) return time24;
  const period = h >= 12 ? 'م' : 'ص';
  h = h % 12;
  if (h === 0) h = 12;
  return `${h}:${m} ${period}`;
}

function getDaySlot(item, day) {
  const o = item && item.dayTimes && item.dayTimes[day];
  return { from: (o && o.from) || (item && item.time) || '', to: (o && o.to) || (item && item.endTime) || '' };
}

function getSortedDays(item) {
  const days = Array.isArray(item && item.days) ? item.days : [];
  return DAYS.filter(d => days.includes(d));
}

function validateStudentSlots(item) {
  const days = getSortedDays(item);
  if (!days.length) return 'اختر يومًا واحدًا على الأقل';
  for (const d of days) {
    const sl = getDaySlot(item, d);
    if (!sl.from || !sl.to) return `حدّد «من» و«إلى» ليوم ${d}`;
    if (sl.to <= sl.from) return `وقت النهاية لازم يكون بعد البداية في يوم ${d}`;
  }
  return '';
}

function setStudentDayTime(studentName, day, field, val) {
  const clean = normalizeStudentName(studentName);
  if (!clean) return;
  const mapObj = readWeeklyScheduleMap();
  const key = studentKey(clean);
  const cur = mapObj[key] || { name: clean, days: [], time: '', endTime: '', confirmed: false };
  const dayTimes = { ...(cur.dayTimes || {}) };
  dayTimes[day] = { ...(dayTimes[day] || {}), [field]: val || '' };
  if (!dayTimes[day].from && !dayTimes[day].to) delete dayTimes[day];
  mapObj[key] = { ...cur, name: clean, dayTimes, confirmed: false };
  writeWeeklyScheduleMap(mapObj);
  renderWeeklyScheduleTable();
  const cur2 = dayTimes[day];
  if (cur2 && cur2.from && cur2.to && cur2.to > cur2.from) {
    const cf = findWeeklyConflicts(clean, { [day]: cur2 });
    if (cf.length) {
      askConflict(['«' + clean + '» يوم ' + day + ' يتعارض مع:'].concat(cf.map(c => '• «' + c.name + '» (' + fmtSlot(c.from, c.to) + ')')), true).then(ch => {
        if (ch !== 'group') return;
        const m2 = readWeeklyScheduleMap();
        const gid = ((m2[cf[0].key] || {}).groups || {})[day] || ('g' + Date.now().toString(36));
        m2[key].dayTimes[day] = { from: cf[0].from, to: cf[0].to };
        m2[key].groups = { ...(m2[key].groups || {}), [day]: gid };
        m2[cf[0].key].groups = { ...(m2[cf[0].key].groups || {}), [day]: gid };
        writeWeeklyScheduleMap(m2); renderWeeklyScheduleTable();
        registerGroupMembers(gid, [cf[0].name, clean], day, { from: cf[0].from, to: cf[0].to });
        showToast('تمت إضافته مع «' + cf[0].name + '» كمجموعة');
      });
    }
  }
}

function describeStudentSchedule(item) {
  return getSortedDays(item).map(d => {
    const sl = getDaySlot(item, d);
    return sl.from ? `${d} ${formatTime12Ar(sl.from)}${sl.to ? ' - ' + formatTime12Ar(sl.to) : ''}` : d;
  }).join('، ');
}

function confirmStudentWeeklySlot(studentName, chosenTime, chosenEnd) {
  const clean = normalizeStudentName(studentName);
  if (!clean) return;
  unhideRosterStudent(clean);
  const mapObj = readWeeklyScheduleMap();
  const key = studentKey(clean);
  const cur = mapObj[key] || { name: clean, days: [], time: '', confirmed: false };
  const daysArr = Array.isArray(cur.days) ? [...cur.days] : [];
  const firstSlot = daysArr[0] ? getDaySlot(cur, daysArr[0]) : { from: cur.time || '', to: cur.endTime || '' };
  const targetTime = firstSlot.from || chosenTime || '';
  const targetEnd = firstSlot.to || chosenEnd || '';

  mapObj[key] = {
    ...cur,
    name: clean,
    days: daysArr,
    time: targetTime,
    endTime: targetEnd,
    confirmed: true
  };
  writeWeeklyScheduleMap(mapObj);

  const daysLabel = daysArr.length ? daysArr.join('، ') : (getArabicDayName(getTodayISO()) || 'اليوم');
  const apptRows = readRows('appt');
  const existingIdx = apptRows.findIndex(r => studentKey(r[0]) === key);
  const dateForDay = daysArr[0] ? getNextDateForDayName(daysArr[0]) : getTodayISO();
  const notesText = `المواعيد: ${describeStudentSchedule({ ...cur, days: daysArr }) || daysLabel}`;

  if (existingIdx >= 0) {
    apptRows[existingIdx][3] = daysArr[0] || apptRows[existingIdx][3] || '';
    if (daysArr[0]) apptRows[existingIdx][4] = dateForDay;
    if (targetTime) {
      apptRows[existingIdx][5] = targetTime;
      apptRows[existingIdx][6] = targetEnd;
    }
    apptRows[existingIdx][7] = 'مؤكد';
    apptRows[existingIdx][8] = notesText;
  } else {
    apptRows.push([clean, '', 'حفظ عادي', daysArr[0] || '', dateForDay, targetTime, targetEnd, 'مؤكد', notesText]);
  }
  safeStorageSet(storageKey('appt'), JSON.stringify(apptRows));
  loadKind('appt'); // v340: الجدول لازم يتحدّث، وإلا أي حفظ بعده بيمسح الموعد الجديد

  refreshAllViews();
  showToast(`تم تأكيد مواعيد «${clean}»: ${describeStudentSchedule({ ...cur, days: daysArr }) || daysLabel}`);
}

/* v160: يمسح كل نسخ موعد الطالب من الجدول الأسبوعي مهما كان شكل المفتاح (كان يمسح المفتاح المطابق فقط فيبقى «شبح» يسبّب تعارضًا) */
function purgeWeeklyKeys(mapObj, key, backup) {
  Object.keys(mapObj).forEach(k => {
    const it = mapObj[k];
    if (k === key || studentKey((it && it.name) || k) === key) {
      if (backup && !backup.mapEntry && it) backup.mapEntry = it;
      delete mapObj[k];
    }
  });
}
/* v160: تنظيف مرة عند فتح التطبيق: أي موعد أسبوعي لطالب محذوف (مخفي) ولا يظهر في الكشف يُمسح */
function healWeeklyGhosts() {
  try {
    const hidden = new Set(readHiddenRosterNames());
    if (!hidden.size) return 0;
    const mapObj = readWeeklyScheduleMap();
    let n = 0;
    Object.keys(mapObj).forEach(k => {
      const it = mapObj[k];
      if (hidden.has(studentKey((it && it.name) || k))) { delete mapObj[k]; n++; }
    });
    if (n) writeWeeklyScheduleMap(mapObj);
    return n;
  } catch (e) { return 0; }
}

function purgeStudentSchedule(studentName, removeUpcomingAppts) {
  const clean = normalizeStudentName(studentName);
  const key = studentKey(clean);
  const backup = { name: clean, mapEntry: null, rosterItem: null, wasHidden: false, apptRows: [] };

  const mapObj = readWeeklyScheduleMap();
  if (mapObj[key]) backup.mapEntry = mapObj[key];
  purgeWeeklyKeys(mapObj, key, backup);
  writeWeeklyScheduleMap(mapObj);

  const roster = readRosterStudents();
  backup.rosterItem = roster.find(x => studentKey(x.name) === key) || null;
  writeRosterStudents(roster.filter(x => studentKey(x.name) !== key));

  const hidden = readHiddenRosterNames();
  backup.wasHidden = hidden.includes(key);
  if (!backup.wasHidden) { hidden.push(key); writeHiddenRosterNames(hidden); }

  if (removeUpcomingAppts) {
    const tbody = getTable('appt').tBodies[0];
    [...tbody.rows].forEach(tr => {
      const vals = getRowControls(tr).map(c => c.value);
      if (studentKey(vals[0]) === key && ['مؤكد', 'بانتظار التأكيد', ''].includes(vals[7] || '')) {
        backup.apptRows.push(vals);
        tr.remove();
      }
    });
  }
  return backup;
}

function restoreStudentSchedule(backup) {
  const key = studentKey(backup.name);
  if (backup.mapEntry) {
    const mapObj = readWeeklyScheduleMap();
    mapObj[key] = backup.mapEntry;
    writeWeeklyScheduleMap(mapObj);
  }
  if (backup.rosterItem) {
    const roster = readRosterStudents().filter(x => studentKey(x.name) !== key);
    roster.push(backup.rosterItem);
    writeRosterStudents(roster);
  }
  if (!backup.wasHidden) unhideRosterStudent(backup.name);
  backup.apptRows.forEach(v => addRow('appt', v, false));
  saveData('appt');
}

async function removeStudentWeeklyRow(studentName) {
  const clean = normalizeStudentName(studentName);
  if (!clean) return;
  if (!(await tbConfirm('إزالة «' + clean + '» من جدول الأيام والمواعيد القادمة؟ سجل الحضور والتسميع القديم يفضل محفوظ.', 'إزالة'))) return;
  const backup = purgeStudentSchedule(clean, true);
  const trashId = addToTrash('student', clean, backup);
  saveData('appt');
  showActionPill('↩ تراجع عن إزالة «' + clean + '»', () => { restoreStudentFromBackup(backup); dropTrash(trashId); refreshAllViews(); showToast('تم استرجاع الطالب'); });
  showToast(`تمت إزالة «${clean}» من الجدول والمواعيد (موجود في المحذوفات)`);
}

function openAddStudentDialog() {
  if (document.getElementById('addStudentOverlay')) return;
  const ov = document.createElement('div');
  ov.id = 'addStudentOverlay';
  ov.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:16px';
  const card = document.createElement('div');
  card.className = 'modal-card';
  card.dir = document.documentElement.dir || 'rtl';
  card.style.cssText = 'background:var(--surface);color:var(--text);width:100%;max-width:420px;padding:18px;display:flex;flex-direction:column;gap:12px;max-height:90vh;overflow:auto';

  const title = document.createElement('h3');
  title.textContent = 'إضافة طالب وتحديد موعده';
  title.style.margin = '0';
  card.appendChild(title);

  const grpBtn = document.createElement('button');
  grpBtn.type = 'button';
  grpBtn.className = 'secondary';
  grpBtn.textContent = '👥 مجموعة طلاب (اختر أو أنشئ)';
  grpBtn.addEventListener('click', () => { ov.remove(); chooseGroupForSchedule(); });
  card.appendChild(grpBtn);

  const nameInp = document.createElement('input');
  nameInp.type = 'text';
  nameInp.placeholder = 'اسم الطالب';
  nameInp.setAttribute('list', 'studentsList');
  card.appendChild(nameInp);
  const modeInp = document.createElement('select');
  modeInp.setAttribute('aria-label', 'نظام الحضور');
  modeInp.add(new Option('نظام الحضور', ''));
  MODES.forEach(m => modeInp.add(new Option(m, m)));
  card.appendChild(modeInp);
  const tzInp = document.createElement('select');
  tzInp.setAttribute('aria-label', 'بلد الطالب');
  tzInp.add(new Option('بلد الطالب (إن كان خارج مصر)', ''));
  TB_TZ.forEach(([v, l]) => tzInp.add(new Option(l, v)));
  card.appendChild(tzInp);
  const lgInp = document.createElement('select');
  lgInp.setAttribute('aria-label', 'لغة رسائل الطالب');
  lgInp.add(new Option('لغة الرسائل', '')); lgInp.add(new Option('عربي', 'ar')); lgInp.add(new Option('English', 'en'));
  lgInp.value = tbDefaultLang();
  card.appendChild(lgInp);

  const startLbl = document.createElement('div');
  startLbl.textContent = 'أول يوم اشتراك:';
  startLbl.style.color = 'var(--muted)';
  card.appendChild(startLbl);
  const startInp = document.createElement('input');
  startInp.type = 'date';
  startInp.setAttribute('aria-label', 'أول يوم اشتراك');
  startInp.value = getTodayISO();
  card.appendChild(startInp);
  const prefillStart = () => { const sd = getStudentStartDate(nameInp.value); if (sd) startInp.value = sd; const old = readRosterStudents().find(i => studentKey(i.name) === studentKey(nameInp.value)); if (old && old.mode) modeInp.value = old.mode; };
  nameInp.addEventListener('change', prefillStart);

  const daysLbl = document.createElement('div');
  daysLbl.textContent = 'أيام الحضور:';
  daysLbl.style.color = 'var(--muted)';
  card.appendChild(daysLbl);

  const selected = new Set();
  const chips = document.createElement('div');
  chips.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px';
  DAYS.forEach(d => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'secondary';
    b.textContent = d;
    b.addEventListener('click', () => {
      if (selected.has(d)) { selected.delete(d); b.className = 'secondary'; }
      else { selected.add(d); b.className = ''; }
    });
    chips.appendChild(b);
  });
  card.appendChild(chips);

  const timesBox = document.createElement('div');
  timesBox.style.cssText = 'display:flex;flex-direction:column;gap:8px';
  card.appendChild(timesBox);
  const dayInputs = {};
  const renderTimesBox = () => {
    const keep = {};
    Object.keys(dayInputs).forEach(d => { keep[d] = { from: dayInputs[d].from.value, to: dayInputs[d].to.value }; delete dayInputs[d]; });
    timesBox.innerHTML = '';
    const ds = DAYS.filter(d => selected.has(d));
    if (!ds.length) return;
    const lbl = document.createElement('div');
    lbl.textContent = 'ساعة كل يوم (من - إلى):';
    lbl.style.color = 'var(--muted)';
    timesBox.appendChild(lbl);
    ds.forEach((d, i) => {
      const r = document.createElement('div');
      r.style.cssText = 'display:flex;align-items:center;gap:8px';
      const nm = document.createElement('b');
      nm.textContent = d;
      nm.style.cssText = 'flex:0 0 64px';
      const f = document.createElement('input'); f.type = 'time';
      const t = document.createElement('input'); t.type = 'time';
      f.style.cssText = t.style.cssText = 'flex:1;min-width:0';
      if (keep[d]) { f.value = keep[d].from; t.value = keep[d].to; }
      r.appendChild(nm); r.appendChild(f); r.appendChild(t);
      timesBox.appendChild(r);
      dayInputs[d] = { from: f, to: t };
      if (i === 0) {
        f.addEventListener('change', () => { ds.slice(1).forEach(x => { if (!dayInputs[x].from.value) dayInputs[x].from.value = f.value; }); });
        t.addEventListener('change', () => { ds.slice(1).forEach(x => { if (!dayInputs[x].to.value) dayInputs[x].to.value = t.value; }); });
      }
    });
  };
  chips.querySelectorAll('button').forEach(b => b.addEventListener('click', renderTimesBox));

  const row = document.createElement('div');
  row.style.cssText = 'display:flex;gap:8px;justify-content:flex-start';
  const save = document.createElement('button');
  save.type = 'button';
  save.textContent = 'حفظ وتأكيد';
  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.className = 'secondary';
  cancel.textContent = 'إلغاء';
  row.appendChild(save); row.appendChild(cancel);
  card.appendChild(row);

  const close = () => ov.remove();
  cancel.addEventListener('click', close);
  ov.addEventListener('click', e => { if (e.target === ov) close(); });
  save.addEventListener('click', async () => {
    const clean = normalizeStudentName(nameInp.value);
    if (!clean) { showToast('اكتب اسم الطالب أولًا'); nameInp.focus(); return; }
    if (hasCombinedName(clean)) {
      const parts = splitCombinedNames(clean);
      if (await tbConfirm('كتبت ' + parts.length + ' أسماء (' + parts.join('، ') + '). أأجعلهم مجموعة، ولكل طالب تسميعه وحضوره وغيابه؟', 'أنشئ مجموعة')) {
        parts.forEach(n => ensureRosterStudent(n));
        const gl = readGroups(); const gid = 'g' + Date.now().toString(36);
        gl.push({ id: gid, name: parts.slice(0, 2).join(' + ') + (parts.length > 2 ? ' …' : ''), members: parts, days: [], dayTimes: {} });
        writeGroups(gl);
        ov.remove(); refreshAllViews(); groupScheduleFlow(gid);
      }
      return;
    }
    if (!selected.size) { showToast('اختر يومًا واحدًا على الأقل'); return; }
    const dayTimes = {};
    for (const d of DAYS.filter(x => selected.has(x))) {
      const f = dayInputs[d]?.from.value, t = dayInputs[d]?.to.value;
      if (!f || !t) { showToast(`حدّد «من» و«إلى» ليوم ${d}`); return; }
      if (t <= f) { showToast(`وقت النهاية لازم يكون بعد البداية في يوم ${d}`); return; }
      dayTimes[d] = { from: f, to: t };
    }
    const firstDay = DAYS.find(x => selected.has(x));
    const conflicts = findWeeklyConflicts(clean, dayTimes);
    const newGroups = {};
    const otherGroups = {};
    if (conflicts.length) {
      const lines = ['«' + clean + '» يتعارض مع:'].concat(conflicts.map(c => '• يوم ' + c.day + ': «' + c.name + '» (' + fmtSlot(c.from, c.to) + ')'));
      const choice = await askConflict(lines, true);
      if (choice === 'edit') return;
      if (choice === 'group') {
        const done = {};
        conflicts.forEach(c => {
          if (done[c.day]) return;
          done[c.day] = true;
          const gid = (readWeeklyScheduleMap()[c.key]?.groups || {})[c.day] || ('g' + Date.now().toString(36) + c.day.length);
          dayTimes[c.day] = { from: c.from, to: c.to };
          newGroups[c.day] = gid;
          (otherGroups[c.key] = otherGroups[c.key] || {})[c.day] = gid;
        });
      }
    }
    unhideRosterStudent(clean);
    if (startInp.value) setStudentSubscriptionDetails(clean, { startDate: startInp.value }, true);
    if (modeInp.value) setStudentSubscriptionDetails(clean, { mode: modeInp.value }, true);
    if (tzInp.value || lgInp.value) setStudentSubscriptionDetails(clean, { tz: tzInp.value, lang: lgInp.value }, true);
    const mapObj = readWeeklyScheduleMap();
    const key = studentKey(clean);
    const cur = mapObj[key] || {};
    mapObj[key] = { ...cur, name: clean, days: DAYS.filter(d => selected.has(d)), time: dayTimes[firstDay].from, endTime: dayTimes[firstDay].to, dayTimes, groups: { ...(cur.groups || {}), ...newGroups }, confirmed: false };
    Object.keys(otherGroups).forEach(k => { if (mapObj[k]) mapObj[k].groups = { ...(mapObj[k].groups || {}), ...otherGroups[k] }; });
    writeWeeklyScheduleMap(mapObj);
    Object.keys(newGroups).forEach(d => { const o = conflicts.find(c => c.day === d); if (o) registerGroupMembers(newGroups[d], [o.name, clean], d, dayTimes[d]); });
    confirmStudentWeeklySlot(clean, dayTimes[firstDay].from, dayTimes[firstDay].to);
    close();
  });

  ov.appendChild(card);
  document.body.appendChild(ov);
  nameInp.focus();
}

function syncWeeklyScheduleForToday() {
  const todayISO = getTodayISO();
  const todayDay = getArabicDayName(todayISO);
  const mapObj = readWeeklyScheduleMap();
  const matching = Object.values(mapObj)
    .filter(item => item && normalizeStudentName(item.name) && Array.isArray(item.days) && item.days.includes(todayDay))
    .map(item => normalizeStudentName(item.name));

  if (!matching.length) {
    showToast(`لا يوجد طلاب مجدولون ليوم ${todayDay || 'اليوم'}`);
    return;
  }

  const existingNames = new Set(
    readRows('appt').map(r => studentKey(r[0])).filter(Boolean)
  );
  let added = 0;
  tbBatch(() => matching.forEach(name => {
    if (!existingNames.has(studentKey(name))) {
      const slotObj = getDaySlot(mapObj[studentKey(name)], todayDay);
      const slotTime = slotObj.from;
      const slotEnd = slotObj.to;
      const noteStr = slotTime
        ? `من جدول يوم ${todayDay} (الساعة ${formatTime12Ar(slotTime)})`
        : `من جدول يوم ${todayDay}`;
      addRow('appt', [name, '', 'حفظ عادي', todayDay, todayISO, slotTime, slotEnd, 'مؤكد', noteStr], false);
      added += 1;
    }
  }));
  if (added > 0) {
    saveData('appt');
    showToast(`تم تحميل ${added} طالب من جدول يوم ${todayDay} إلى المواعيد`);
  } else {
    showToast(`طلاب يوم ${todayDay} موجودون بالفعل في المواعيد`);
  }
}

function renderWeeklyScheduleTable() {
  const tbody = document.getElementById('weeklyScheduleBody');
  if (!tbody) return;

  const mapObj = readWeeklyScheduleMap();
  const hiddenSet = new Set(readHiddenRosterNames());
  const namesMap = new Map();

  Object.values(mapObj).forEach(item => {
    const clean = normalizeStudentName(item?.name);
    if (clean && !hiddenSet.has(studentKey(clean))) {
      namesMap.set(studentKey(clean), {
        name: clean,
        days: Array.isArray(item.days) ? item.days : [],
        time: item.time || '',
        endTime: item.endTime || '',
        dayTimes: item.dayTimes || {},
        confirmed: Boolean(item.confirmed)
      });
    }
  });

  readRosterStudents().forEach(item => {
    const clean = normalizeStudentName(item?.name);
    if (clean && !hiddenSet.has(studentKey(clean)) && !namesMap.has(studentKey(clean))) {
      namesMap.set(studentKey(clean), { name: clean, days: [], time: '', confirmed: false });
    }
  });

  readRows('appt').forEach(r => {
    const clean = normalizeStudentName(r[0]);
    if (clean && !hiddenSet.has(studentKey(clean)) && !namesMap.has(studentKey(clean))) {
      namesMap.set(studentKey(clean), {
        name: clean,
        days: r[3] ? [r[3]] : [],
        time: r[5] || '',
        endTime: r[6] || '',
        confirmed: (r[7] === 'مؤكد' || r[7] === 'تم')
      });
    }
  });

  const rowsList = [...namesMap.values()];
  tbody.innerHTML = '';

  if (rowsList.length === 0) {
    const tr = tbody.insertRow();
    tr.innerHTML = `<td colspan="10" style="padding:10px">${tibyanEmptyCardHtml("لا يوجد طلاب في جدول الأيام بعد", "اضغط «＋ إضافة طالب» في الأعلى أو أضف طلابًا من كشف الطلاب.")}</td>`;
    return;
  }

  rowsList.forEach(st => {
    const tr = tbody.insertRow();
    const nameTd = tr.insertCell();
    nameTd.className = 'wk-name';
    nameTd.innerHTML = `<div class="readonly-name">${escapeHTML(st.name)}</div>`;

    DAYS.forEach(day => {
      const td = tr.insertCell();
      td.className = 'wk-day';
      td.dataset.label = day;
      const active = st.days.includes(day);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = active ? 'day-toggle-btn active' : 'day-toggle-btn';
      btn.textContent = active ? '✓' : '—';
      btn.setAttribute('aria-label', `${st.name} - ${day}`);
      btn.dataset.day = day;
      btn.addEventListener('click', () => toggleStudentWeeklyDay(st.name, day));
      td.appendChild(btn);
    });

    const timeTd = tr.insertCell();
    timeTd.className = 'wk-time';
    const timeWrap = document.createElement('div');
    timeWrap.style.display = 'flex';
    timeWrap.style.alignItems = 'center';
    timeWrap.style.justifyContent = 'center';
    timeWrap.style.gap = '6px';

    timeWrap.style.flexWrap = 'wrap';
    const mkTime = (val, label, field) => {
      const inp = document.createElement('input');
      inp.type = 'time';
      inp.title = label;
      inp.setAttribute('aria-label', `${label} لـ ${st.name}`);
      inp.value = val || '';
      inp.addEventListener('change', () => setStudentWeeklyTime(st.name, inp.value, field));
      const lbl = document.createElement('label');
      lbl.style.cssText = 'display:flex;flex-direction:column;gap:2px;font-size:12px;color:var(--muted)';
      lbl.textContent = label;
      lbl.appendChild(inp);
      timeWrap.appendChild(lbl);
      return inp;
    };
    const timePick = mkTime(st.time, 'من', 'time');
    const endPick = mkTime(st.endTime, 'إلى', 'endTime');

    if (st.confirmed && st.time) {
      const badge = document.createElement('span');
      badge.className = 'badge ok';
      badge.textContent = `✅ ${formatTime12Ar(st.time)}${st.endTime ? ' – ' + formatTime12Ar(st.endTime) : ''}`;
      timeWrap.appendChild(badge);
    }
    timeTd.appendChild(timeWrap);

    const actDays = DAYS.filter(d => st.days.includes(d));
    if (actDays.length) {
      const det = document.createElement('details');
      det.className = 'day-times';
      const sm = document.createElement('summary');
      sm.textContent = 'وقت مختلف لكل يوم';
      det.appendChild(sm);
      actDays.forEach(d => {
        const sl = getDaySlot(st, d);
        const hasOverride = Boolean(st.dayTimes && st.dayTimes[d]);
        const row = document.createElement('div');
        row.className = 'day-time-row';
        const nm = document.createElement('span');
        nm.className = 'dt-name';
        nm.textContent = d;
        row.appendChild(nm);
        [['من', 'from'], ['إلى', 'to']].forEach(([lab, f]) => {
          const inp = document.createElement('input');
          inp.type = 'time';
          inp.value = (st.dayTimes && st.dayTimes[d] && st.dayTimes[d][f]) || '';
          inp.setAttribute('aria-label', `${lab} ${d} لـ ${st.name}`);
          inp.title = `${lab} (فارغ = الوقت العام نفسه)`;
          inp.addEventListener('change', () => setStudentDayTime(st.name, d, f, inp.value));
          const l = document.createElement('label');
          l.textContent = lab;
          l.appendChild(inp);
          row.appendChild(l);
        });
        det.appendChild(row);
        if (hasOverride) det.open = true;
      });
      const note = document.createElement('div');
      note.className = 'dt-note';
      note.textContent = 'اترك الخانة فارغة ليأخذ اليوم الوقت العام أعلاه.';
      det.appendChild(note);
      timeTd.appendChild(det);
    }

    const actTd = tr.insertCell();
    actTd.className = 'wk-act';
    const grp = document.createElement('div');
    grp.className = 'action-group';

    const confirmBtn = document.createElement('button');
    confirmBtn.type = 'button';
    confirmBtn.className = st.confirmed ? 'confirm-btn confirmed' : 'confirm-btn';
    confirmBtn.textContent = st.confirmed ? '✅ مؤكد' : 'تأكيد';
    confirmBtn.addEventListener('click', () => {
      const fresh = readWeeklyScheduleMap()[studentKey(st.name)] || { days: [], time: timePick.value, endTime: endPick.value };
      const merged = { ...fresh, time: timePick.value || fresh.time || '', endTime: endPick.value || fresh.endTime || '' };
      const err = validateStudentSlots(merged);
      if (err) { showToast(err); return; }
      confirmStudentWeeklySlot(st.name, merged.time, merged.endTime);
    });

    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'danger';
    delBtn.textContent = 'إزالة';
    delBtn.addEventListener('click', () => removeStudentWeeklyRow(st.name));

    grp.appendChild(confirmBtn);
    grp.appendChild(delBtn);
    actTd.appendChild(grp);
  });
}

function getConfirmedWeeklyList() {
  const hiddenSet = new Set(readHiddenRosterNames());
  return Object.values(readWeeklyScheduleMap())
    .filter(it => it && it.confirmed && normalizeStudentName(it.name) && !hiddenSet.has(studentKey(it.name)))
    .map(it => ({
      name: normalizeStudentName(it.name),
      slots: getSortedDays(it).map(d => ({ day: d, ...getDaySlot(it, d) }))
    }));
}

function renderConfirmedAppointmentsTable() {
  const tbody = document.getElementById('confirmedApptBody');
  const countPill = document.getElementById('confirmedApptCount');
  if (!tbody || !countPill) return;

  const list = getConfirmedWeeklyList();
  countPill.textContent = `الطلاب المؤكدون: ${list.length}`;
  tbody.innerHTML = '';

  if (list.length === 0) {
    const tr = tbody.insertRow();
    tr.innerHTML = `<td colspan="3" style="padding:10px">${tibyanEmptyCardHtml("لا توجد مواعيد مؤكدة بعد", "اضغط «إضافة طالب» أو أكّد موعد طالب من الجدول.")}</td>`;
    return;
  }

  list.forEach(st => {
    const tr = tbody.insertRow();
    tr.classList.add('status-done');
    const slotsHtml = st.slots.map(sl => {
      const t = sl.from ? `${formatTime12Ar(sl.from)} إلى ${sl.to ? formatTime12Ar(sl.to) : '—'}` : 'غير محدد';
      return `<div class="cf-slot"><b>${escapeHTML(sl.day)}</b> <span>${escapeHTML(t)}</span></div>`;
    }).join('') || '—';
    tr.innerHTML =
      `<td class="cf-name"><div class="readonly-name">${escapeHTML(st.name)}</div></td>` +
      `<td data-label="الأيام والأوقات">${slotsHtml}</td>` +
      `<td data-label="الحالة"><span class="badge ok">✅ مؤكد</span></td>`;
  });
}

function renderAttendanceHub() {
  const tbody = document.getElementById('attTableBody');
  const statsEl = document.getElementById('statsAtt');
  if (!tbody || !statsEl) return;

  const apptRows = readRows('appt');
  const planRows = readRows('plan');
  const weekStartISO = getStartOfCurrentWeekISO();
  const todayISO = getTodayISO();

  const map = new Map();
  const hiddenAtt = new Set(readHiddenRosterNames());

  function getOrCreate(rawName) {
    const clean = normalizeStudentName(rawName);
    if (!clean) return null;
    const key = studentKey(clean);
    if (hiddenAtt.has(key)) return null; // طالب محذوف من الكشف: يختفي من الحضور (والسجل القديم يفضل محفوظ)
    if (!map.has(key)) {
      map.set(key, {
        name: clean,
        apptCount: 0,
        planCount: 0,
        heardCount: 0,
        weeklyHeardCount: 0,
        absentDays: 0,
        absentDates: new Set(),
        explicitAbs: 0,
        heardToday: false,
        reciteToday: '',
        memScores: [],
        tajScores: [],
        todayApptStatus: '',
        latestApptStatus: '',
        todayMaterial: '',
        latestMaterial: '',
        latestReciteStatus: '',
        latestNote: ''
      });
    }
    return map.get(key);
  }

  readAbsenceLog().forEach(entry => {
    const st = getOrCreate(entry.name);
    if (!st) return;
    st.absentDates.add(entry.date || ('log-' + (entry.id || st.absentDates.size)));
    if (!st.todayApptStatus && entry.date === todayISO) st.todayApptStatus = entry.status || 'غائب';
    if (!st.latestApptStatus) st.latestApptStatus = entry.status || 'غائب';
    if (entry.note) st.latestNote = entry.note;
  });

  apptRows.forEach(r => {
    const st = getOrCreate(r[0]);
    if (!st) return;
    st.apptCount += 1;
    const apptDate = r[4] || '';
    const status = r[7] || '';
    if (status) st.latestApptStatus = status;
    if (apptDate === todayISO && status) st.todayApptStatus = status;
    if (isAbsentStatus(status)) st.absentDates.add(apptDate || ('appt-' + st.apptCount));
    if (r[8]) st.latestNote = r[8];
  });

  planRows.forEach(r => {
    const st = getOrCreate(r[0]);
    if (!st) return;
    st.planCount += 1;
    const pDate = r[1] || '';
    const mKind = r[2] || '';
    const topic = r[3] || '';
    const recState = r[4] || '';
    const mastery = r[5] || '';
    const memScore = Number(r[6]);
    const tajScore = Number(r[7]);
    const explicitAbs = Math.max(0, parseInt(r[8], 10) || 0);
    const note = r[9] || '';

    if (r[6] !== '' && Number.isFinite(memScore) && memScore >= 1 && memScore <= 5) {
      st.memScores.push(memScore);
    }
    if (r[7] !== '' && Number.isFinite(tajScore) && tajScore >= 1 && tajScore <= 5) {
      st.tajScores.push(tajScore);
    }

    const formattedTopic = [mKind ? `[${mKind}]` : '', topic].filter(Boolean).join(' ');
    if (formattedTopic) {
      st.latestMaterial = formattedTopic;
      if (pDate === todayISO) st.todayMaterial = formattedTopic;
    }

    if (pDate === todayISO && recState) {
      st.reciteToday = mastery ? `${recState} (${mastery})` : recState;
      if (recState === 'سمّع') st.heardToday = true;
    }

    if (recState === 'سمّع') {
      st.heardCount += 1;
      if (pDate && pDate >= weekStartISO) {
        st.weeklyHeardCount += 1;
      }
    }

    if (recState) {
      st.latestReciteStatus = mastery ? `${recState} (${mastery})` : recState;
    }

    if (note) st.latestNote = note;

    st.explicitAbs = Math.max(st.explicitAbs, explicitAbs);
  });

  map.forEach(st => { st.absentDays = Math.max(st.absentDates.size, st.explicitAbs); });
  const list = [...map.values()];
  const heardStudents = list.filter(s => s.heardToday).length;
  const notHeardStudents = list.length - heardStudents;
  const absentStudents = list.filter(s => s.absentDays > 0).length;

  statsEl.innerHTML =
    `<span class="stat-pill">عدد الطلاب: ${list.length}</span>` +
    `<span class="stat-pill ok">سمّعوا اليوم: ${heardStudents}</span>` +
    `<span class="stat-pill warn">لم يسمّعوا بعد: ${notHeardStudents}</span>` +
    `<span class="stat-pill bad">لديهم غياب: ${absentStudents}</span>`;

  tbody.innerHTML = '';

  if (list.length === 0) {
    const tr = tbody.insertRow();
    tr.innerHTML = `<td colspan="9" style="padding:10px">${tibyanEmptyCardHtml("لا توجد بيانات طلاب بعد", "ابدأ بتسجيل موعد أو تسميع ليظهر ملخص الطالب هنا تلقائيًا.")}</td>`;
    filterAttendanceTable();
    return;
  }

  list.forEach(s => {
    const tr = tbody.insertRow();
    const isHeard = s.heardToday;
    const reciteText = s.reciteToday || 'لم يسمّع بعد';
    const materialText = s.todayMaterial || s.latestMaterial || 'لم يُحدّد بعد';

    const avgMem = s.memScores.length
      ? (s.memScores.reduce((a, b) => a + b, 0) / s.memScores.length).toFixed(1)
      : '—';
    const avgTaj = s.tajScores.length
      ? (s.tajScores.reduce((a, b) => a + b, 0) / s.tajScores.length).toFixed(1)
      : '—';

    let dayAttLabel = 'لا يوجد سجل لليوم';
    let dayAttBadge = 'neutral';
    if (s.todayApptStatus) {
      dayAttLabel = s.todayApptStatus;
      if (s.todayApptStatus === 'مؤكد' || s.todayApptStatus === 'تم') dayAttBadge = 'ok';
      else if (isAbsentStatus(s.todayApptStatus) || s.todayApptStatus === 'ملغي') dayAttBadge = 'bad';
      else dayAttBadge = 'warn';
    } else if (s.latestApptStatus) {
      dayAttLabel = `آخر موعد: ${s.latestApptStatus}`;
      if (isAbsentStatus(s.latestApptStatus) || s.latestApptStatus === 'ملغي') dayAttBadge = 'bad';
      else if (s.latestApptStatus === 'مؤكد' || s.latestApptStatus === 'تم') dayAttBadge = 'ok';
      else dayAttBadge = 'warn';
    }

    tr.dataset.recited = isHeard ? 'سمّع' : 'لم يسمّع';
    tr.dataset.absent = s.absentDays > 0 ? 'غاب' : 'لا';
    tr.dataset.searchText = `${s.name} ${dayAttLabel} ${materialText} ${reciteText} ${s.latestNote || ''} ${s.absentDays > 0 ? 'غاب غياب' : ''}`.toLowerCase();

    tr.innerHTML =
      `<td><div class="readonly-name">${escapeHTML(s.name)}</div></td>` +
      `<td><span class="badge ${dayAttBadge}">${escapeHTML(dayAttLabel)}</span></td>` +
      `<td>${escapeHTML(materialText)}</td>` +
      `<td><span class="badge ${isHeard ? 'ok' : (s.reciteToday ? 'warn' : 'neutral')}">${escapeHTML(reciteText)}</span></td>` +
      `<td><span class="badge neutral">حفظ: ${avgMem} | تجويد: ${avgTaj}</span></td>` +
      `<td><span class="num-box">${s.weeklyHeardCount}</span></td>` +
      `<td><span class="num-box" style="color:${s.absentDays > 0 ? 'var(--bad)' : 'inherit'}">${s.absentDays}</span></td>` +
      `<td><span class="badge neutral">${s.apptCount} موعد / ${s.planCount} تسميع</span></td>` +
      `<td>${escapeHTML(s.latestNote || '—')}</td>`;
  });

  filterAttendanceTable();
}


function absenceLogKey() {
  return 'quran_platform_absence_log_v1';
}

function readAbsenceLog() {
  try {
    const raw = safeStorageGet(absenceLogKey());
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

function writeAbsenceLog(list) {
  safeStorageSet(absenceLogKey(), JSON.stringify(list));
}

function recordQuickAbsence() {
  const nameInp = document.getElementById('quickAbsentName');
  const typeSel = document.getElementById('quickAbsentType');
  const reasonInp = document.getElementById('quickAbsentReason');

  const studentName = normalizeStudentName(nameInp?.value);
  if (!studentName) {
    showToast('اكتب اسم الطالب أولًا لتسجيل الغياب');
    nameInp?.focus();
    return;
  }

  unhideRosterStudent(studentName); // لو الاسم كان محذوف من الكشف، التسجيل الجديد يرجّعه عشان ما يختفيش
  const absType = typeSel?.value || 'غائب';
  const reason = (reasonInp?.value || '').trim();
  const now = new Date();
  const todayISO = getTodayISO(now);
  const timeShort = now.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', hour12: true });

  const currentLog = readAbsenceLog();
  currentLog.unshift({
    id: String(Date.now()) + '_' + Math.random().toString(36).slice(2, 6),
    name: studentName,
    status: absType,
    date: todayISO,
    time: timeShort,
    note: reason || 'تسجيل غياب سريع'
  });
  writeAbsenceLog(currentLog);

  if (nameInp) nameInp.value = '';
  if (reasonInp) reasonInp.value = '';

  refreshAllViews();
  showToast(`تم تسجيل غياب «${studentName}» وربطه بسجل الغياب`);
}

function renderAbsenceLog() {
  const tbody = document.getElementById('absenceLogBody');
  const countPill = document.getElementById('absenceLogCount');
  if (!tbody || !countPill) return;

  const logList = readAbsenceLog();
  const apptRows = readRows('appt');
  const planRows = readRows('plan');

  // Merge manual absence log + any row marked absent in appointments/plan for complete view
  const combined = [];
  const hiddenAbs = new Set(readHiddenRosterNames());
  logList.forEach(item => {
    if (normalizeStudentName(item.name)) {
      combined.push({
        isManual: true,
        id: item.id,
        name: normalizeStudentName(item.name),
        status: item.status || 'غائب',
        date: item.date || getTodayISO(),
        time: item.time || '—',
        note: item.note || '—'
      });
    }
  });

  apptRows.forEach(r => {
    const nm = normalizeStudentName(r[0]);
    if (nm && isAbsentStatus(r[7])) {
      combined.push({
        isManual: false,
        id: null,
        name: nm,
        status: r[7],
        date: r[4] || getTodayISO(),
        time: r[5] || '—',
        note: r[8] || 'من جدول المواعيد'
      });
    }
  });

  planRows.forEach(r => {
    const nm = normalizeStudentName(r[0]);
    if (nm && isAbsentStatus(r[8])) {
      combined.push({
        isManual: false,
        id: null,
        name: nm,
        status: r[8],
        date: r[1] || getTodayISO(),
        time: '—',
        note: r[10] || 'من تسميع اليوم'
      });
    }
  });

  for (let i = combined.length - 1; i >= 0; i--) {
    if (hiddenAbs.has(studentKey(combined[i].name))) combined.splice(i, 1);
  }
  countPill.textContent = `إجمالي حالات الغياب المسجلة: ${combined.length}`;
  tbody.innerHTML = '';

  if (combined.length === 0) {
    const tr = tbody.insertRow();
    tr.innerHTML = `<td colspan="6" style="padding:10px">${tibyanEmptyCardHtml("لا توجد حالات غياب مسجلة بعد", "سيظهر هنا أي غياب يتم تسجيله في الحضور أو المتابعة.")}</td>`;
    return;
  }

  combined.forEach(entry => {
    const tr = tbody.insertRow();
    tr.classList.add('status-bad');

    const delCell = tr.insertCell();
    if (entry.isManual && entry.id) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'danger';
      btn.textContent = 'حذف';
      btn.addEventListener('click', () => {
        const old = readAbsenceLog().find(x => x.id === entry.id);
        const updated = readAbsenceLog().filter(x => x.id !== entry.id);
        writeAbsenceLog(updated);
        let trashId = null;
        if (old) trashId = addToTrash('absence', 'غياب: ' + entry.name + (entry.date ? ' — ' + entry.date : ''), old);
        refreshAllViews();
        if (trashId) showActionPill('↩ تراجع عن حذف الغياب', () => { restoreTrashItem(trashId); });
        showToast('تم حذف سجل الغياب (موجود في المحذوفات)');
      });
      delCell.appendChild(btn);
    } else {
      delCell.innerHTML = `<span class="badge neutral">مرتبط</span>`;
    }

    // Reorder cells so first child is student name (sticky right) and last is delete/status
    const nameTd = tr.insertCell();
    nameTd.innerHTML = `<div class="readonly-name">${escapeHTML(entry.name)}</div>`;

    const stTd = tr.insertCell();
    stTd.innerHTML = `<span class="badge bad">${escapeHTML(entry.status)}</span>`;

    const dateTd = tr.insertCell();
    dateTd.textContent = entry.date;

    const timeTd = tr.insertCell();
    timeTd.textContent = entry.time;

    const noteTd = tr.insertCell();
    noteTd.textContent = entry.note;

    // Move nameTd to index 0 and delCell to end
    tr.insertBefore(nameTd, tr.firstChild);
    tr.appendChild(delCell);
  });
}



function rosterStorageKey() {
  return 'quran_platform_roster_v1';
}

function hiddenRosterStorageKey() {
  return 'quran_platform_hidden_roster_v1';
}

function readHiddenRosterNames() {
  try {
    const raw = safeStorageGet(hiddenRosterStorageKey());
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(n => studentKey(n)).filter(Boolean) : [];
  } catch (e) {
    return [];
  }
}

function writeHiddenRosterNames(list) {
  const unique = Array.from(new Set(list.map(n => studentKey(n)).filter(Boolean)));
  safeStorageSet(hiddenRosterStorageKey(), JSON.stringify(unique));
}

function unhideRosterStudent(studentName) {
  const key = studentKey(studentName);
  if (!key) return;
  const hidden = readHiddenRosterNames().filter(x => x !== key);
  writeHiddenRosterNames(hidden);
}


/* ===== سجل المحذوفات (v86) ===== */
const TRASH_KEY = 'quran_platform_trash_v1';
const TRASH_DAYS = 30;
let trashFilter = 'all';

function readTrash() {
  let list = [];
  try {
    const raw = safeStorageGet(TRASH_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    list = Array.isArray(parsed) ? parsed : [];
  } catch (e) { list = []; }
  const limit = Date.now() - TRASH_DAYS * 86400000;
  const kept = list.filter(it => it && it.deletedAt >= limit);
  if (kept.length !== list.length) writeTrash(kept);
  return kept;
}
function writeTrash(list) { safeStorageSet(TRASH_KEY, JSON.stringify(list)); }

function addToTrash(type, label, payload) {
  const id = String(Date.now()) + '_' + Math.random().toString(36).slice(2, 6);
  const list = readTrash();
  list.unshift({ id, type, label, deletedAt: Date.now(), payload });
  writeTrash(list);
  return id;
}
function dropTrash(id) { writeTrash(readTrash().filter(it => it.id !== id)); }

function trashTypeLabel(it) {
  if (it.type === 'student') return 'طالب';
  if (it.type === 'absence') return 'غياب';
  if (it.type === 'appt') return 'موعد';
  if (it.type === 'plan') return 'تسميع';
  return 'عنصر';
}
function trashGroup(it) { return it.type === 'student' ? 'student' : it.type === 'absence' ? 'absence' : 'row'; }

function renderTrash() {
  const box = document.getElementById('trashList');
  const stats = document.getElementById('statsTrash');
  if (!box || !stats) return;
  const all = readTrash();
  const q = (document.getElementById('searchTrash')?.value || '').trim().toLowerCase();
  const list = all.filter(it => (trashFilter === 'all' || trashGroup(it) === trashFilter) && (!q || String(it.label).toLowerCase().includes(q)));
  stats.innerHTML = `<span class="stat-pill ${all.length ? 'warn' : ''}">المحذوفات: ${all.length}</span>`;
  box.innerHTML = '';
  if (!list.length) {
    box.innerHTML = tibyanEmptyCardHtml('لا توجد عناصر محذوفة', 'يظهر هنا أي طالب أو غياب أو موعد تحذفه، ويمكنك استرجاعه.');
    return;
  }
  list.forEach(it => {
    const left = Math.max(0, Math.ceil((it.deletedAt + TRASH_DAYS * 86400000 - Date.now()) / 86400000));
    const when = new Date(it.deletedAt).toLocaleString('ar-EG', { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' });
    const card = document.createElement('div');
    card.className = 'trash-card';
    card.innerHTML =
      `<div class="tc-top"><span class="tc-name">${escapeHTML(it.label)}</span><span class="badge neutral">${trashTypeLabel(it)}</span></div>` +
      `<div class="tc-meta">حُذف: ${escapeHTML(when)} — يتبقى ${left} يوم قبل المسح التلقائي</div>`;
    const act = document.createElement('div');
    act.className = 'tc-actions';
    const rb = document.createElement('button');
    rb.type = 'button'; rb.textContent = '↩ استرجاع';
    rb.addEventListener('click', () => restoreTrashItem(it.id));
    const db = document.createElement('button');
    db.type = 'button'; db.className = 'danger'; db.textContent = 'حذف نهائي';
    db.addEventListener('click', async () => {
      if (!(await tbConfirm('حذف «' + it.label + '» نهائيًا؟ لا يمكن التراجع عن ذلك.', 'حذف نهائي'))) return;
      dropTrash(it.id); renderTrash(); showToast('تم الحذف نهائيًا');
    });
    act.appendChild(rb); act.appendChild(db);
    card.appendChild(act);
    box.appendChild(card);
  });
}

function restoreStudentFromBackup(b) {
  const key = studentKey(b.name);
  if (b.mapEntry) {
    const mapObj = readWeeklyScheduleMap();
    mapObj[key] = b.mapEntry;
    writeWeeklyScheduleMap(mapObj);
  }
  if (b.rosterItem) {
    const roster = readRosterStudents().filter(x => studentKey(x.name) !== key);
    roster.push(b.rosterItem);
    writeRosterStudents(roster);
  }
  if (!b.wasHidden) unhideRosterStudent(b.name);
  if ((b.groups || []).length) {
    const gl = readGroups();
    b.groups.forEach(sg => {
      const g = gl.find(x => x.id === sg.id);
      if (g) { if (!isInGroup(g, b.name)) g.members.push(b.name); }
      else gl.push(sg);
    });
    writeGroups(gl);
  }
  (b.apptRows || []).forEach(v => addRow('appt', v, false));
  (b.planRows || []).forEach(v => addRow('plan', v, false));
  if ((b.apptRows || []).length) saveData('appt');
  if ((b.planRows || []).length) saveData('plan');
}

async function restoreTrashItem(id) {
  const it = readTrash().find(x => x.id === id);
  if (!it) return;
  const pl = it.payload || {};
  if (it.type === 'student') {
    const key = studentKey(pl.name);
    const exists = readRosterStudents().some(x => studentKey(x.name) === key) && !readHiddenRosterNames().includes(key);
    if (exists && !(await tbConfirm('فيه طالب بنفس الاسم حاليًا. استبداله ببيانات المحذوف؟', 'استبدال'))) return;
    restoreStudentFromBackup(pl);
  } else if (it.type === 'absence') {
    const log = readAbsenceLog();
    if (!log.some(x => x.id === pl.id)) log.unshift(pl);
    writeAbsenceLog(log);
  } else if (it.type === 'appt' || it.type === 'plan') {
    if (pl.cascade) restoreStudentFromBackup(pl.cascade);
    addRow(pl.kind, pl.vals, false);
    saveData(pl.kind);
  }
  dropTrash(id);
  refreshAllViews();
  showToast('تم استرجاع «' + it.label + '»');
}

async function emptyTrash() {
  const n = readTrash().length;
  if (!n) { showToast('سجل المحذوفات فارغ'); return; }
  if (!(await tbConfirm('مسح كل المحذوفات (' + n + ') نهائيًا؟ لا يمكن التراجع عن ذلك.', 'مسح الكل'))) return;
  writeTrash([]); renderTrash(); showToast('تم تفريغ المحذوفات');
}

function planRowHasResult(v) {
  // صف تسميع «فيه نتيجة» = اتسجل فيه حالة/إتقان/تقييم/ملاحظات (يعني سجل تاريخي مش مجرد صف مجهّز)
  return [4, 5, 6, 7, 9].some(i => String(v[i] || '').trim());
}

/* يشيل الطالب من كل مكان مرتبط بيه: الكشف + الجدول الأسبوعي + المجموعات + المواعيد + التسميع.
   keepHistory=true: يسيب صفوف التسميع/المواعيد القديمة اللي فيها نتيجة (سجل تاريخي) ويشيل الباقي. */
function purgeStudentEverywhere(clean, keepHistory) {
  const key = studentKey(clean);
  const todayISO = getTodayISO();
  const backup = {
    name: clean, rosterItem: null, mapEntry: null, wasHidden: false,
    apptRows: [], planRows: [], groups: []
  };

  // الكشف
  const roster = readRosterStudents();
  backup.rosterItem = roster.find(x => studentKey(x.name) === key) || null;
  writeRosterStudents(roster.filter(x => studentKey(x.name) !== key));

  // الجدول الأسبوعي (ده اللي كان بيرجّع الطالب في تسميع اليوم تلقائيًا)
  const mapObj = readWeeklyScheduleMap();
  if (mapObj[key]) backup.mapEntry = mapObj[key];
  purgeWeeklyKeys(mapObj, key, backup);
  writeWeeklyScheduleMap(mapObj);

  // المجموعات
  try {
    const groups = readGroups();
    let changed = false;
    groups.forEach(g => {
      if (isInGroup(g, clean)) {
        backup.groups.push(JSON.parse(JSON.stringify(g)));
        g.members = g.members.filter(m => studentKey(m) !== key);
        changed = true;
      }
    });
    if (changed) writeGroups(groups.filter(g => g.members.length));
  } catch (e) {}

  // الإخفاء
  const hidden = readHiddenRosterNames();
  backup.wasHidden = hidden.includes(key);
  if (!backup.wasHidden) { hidden.push(key); writeHiddenRosterNames(hidden); }

  // المواعيد
  [...getTable('appt').tBodies[0].rows].forEach(tr => {
    const vals = getRowControls(tr).map(c => c.value);
    if (studentKey(vals[0]) !== key) return;
    const upcoming = ['مؤكد', 'بانتظار التأكيد', ''].includes(vals[7] || '') && (!vals[4] || vals[4] >= todayISO);
    if (!keepHistory || upcoming) { backup.apptRows.push(vals); tr.remove(); }
  });

  // التسميع
  [...getTable('plan').tBodies[0].rows].forEach(tr => {
    const vals = getRowControls(tr).map(c => c.value);
    if (studentKey(vals[0]) !== key) return;
    if (!keepHistory || !planRowHasResult(vals)) { backup.planRows.push(vals); tr.remove(); }
  });

  saveData('appt');
  saveData('plan');
  return backup;
}

async function removeStudentFromRoster(studentName) {
  const clean = normalizeStudentName(studentName);
  if (!clean) return;
  const key = studentKey(clean);
  const hasHistory = readRows('plan').some(r => studentKey(r[0]) === key && planRowHasResult(r)) ||
    readRows('appt').some(r => studentKey(r[0]) === key && !['مؤكد', 'بانتظار التأكيد', ''].includes(r[7] || ''));

  let keepHistory = true;
  if (hasHistory) {
    const choice = await tbDialog({
      message: 'حذف «' + clean + '» من كشف الطلاب؟\nهيتشال تلقائيًا من الجدول الأسبوعي والمجموعات والمواعيد القادمة وتسميع اليوم.\nتحب تفضل سجلات التسميع والحضور القديمة محفوظة؟',
      cancel: null,
      buttons: [
        { label: 'حذف وأبقي السجل القديم', value: 'keep' },
        { label: 'حذف كل شيء عنه', cls: 'danger', value: 'all' },
        { label: 'إلغاء', cls: 'secondary', value: null }
      ]
    });
    if (!choice) return;
    keepHistory = choice === 'keep';
  } else if (!(await tbConfirm('حذف «' + clean + '» من كشف الطلاب والتسميع والمواعيد؟', 'حذف'))) {
    return;
  }

  const backup = purgeStudentEverywhere(clean, keepHistory);
  const trashId = addToTrash('student', clean, backup);

  refreshAllViews();
  showActionPill('↩ تراجع عن حذف «' + clean + '»', () => { const t = readTrash().find(x => x.id === trashId); if (t) { restoreStudentFromBackup(t.payload); dropTrash(trashId); refreshAllViews(); showToast('تم استرجاع الطالب'); } });
  showToast(`تمت إزالة «${clean}» من الكشف والتسميع والمواعيد (موجود في المحذوفات)`);
}

function readRosterStudents() {
  try {
    const raw = safeStorageGet(rosterStorageKey());
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    return [];
  }
}

function writeRosterStudents(list) {
  safeStorageSet(rosterStorageKey(), JSON.stringify(list));
}

const SUBSCRIPTION_MONTHS = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
  'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
];

function getDefaultSubscriptionMonth() {
  const mIdx = new Date().getMonth();
  return SUBSCRIPTION_MONTHS[mIdx] || 'نوفمبر';
}

function setStudentSubscriptionDetails(studentName, patch = {}, silentToast = false) {
  const clean = normalizeStudentName(studentName);
  if (!clean) return;
  const list = readRosterStudents();
  const idx = list.findIndex(item => studentKey(item.name) === studentKey(clean));
  const cur = idx >= 0 ? list[idx] : {
    name: clean,
    mode: '',
    paid: 'لم يدفع',
    paidMonth: getDefaultSubscriptionMonth(),
    paidDate: '',
    paidConfirmed: false
  };

  const nextPaid = patch.paid !== undefined ? patch.paid : (cur.paid || 'لم يدفع');
  let nextMonth = patch.paidMonth !== undefined ? patch.paidMonth : (cur.paidMonth || getDefaultSubscriptionMonth());
  let nextDate = patch.paidDate !== undefined ? patch.paidDate : (cur.paidDate || '');
  let nextConfirmed = patch.paidConfirmed !== undefined ? Boolean(patch.paidConfirmed) : Boolean(cur.paidConfirmed);

  if (patch.paid === 'مدفوع') {
    if (!nextMonth) nextMonth = getDefaultSubscriptionMonth();
    if (!nextDate) nextDate = getTodayISO();
  } else if (patch.paid === 'لم يدفع') {
    nextDate = '';
    nextConfirmed = false;
  }

  if (patch.paidMonth !== undefined && patch.paidMonth !== cur.paidMonth) {
    nextConfirmed = false;
  }

  const updatedEntry = {
    ...cur,
    name: clean,
    paid: nextPaid,
    paidMonth: nextMonth,
    paidDate: nextDate,
    paidConfirmed: nextPaid === 'مدفوع' ? nextConfirmed : false,
    startDate: patch.startDate !== undefined ? patch.startDate : (cur.startDate || ''),
    mode: patch.mode !== undefined ? patch.mode : (cur.mode || ''),
    tz: patch.tz !== undefined ? patch.tz : (cur.tz || ''),
    lang: patch.lang !== undefined ? patch.lang : (cur.lang || ''),
    phone: patch.phone !== undefined ? patch.phone : (cur.phone || ''),
    hw: patch.hw !== undefined ? patch.hw : (cur.hw || ''),
    nm: patch.nm !== undefined ? patch.nm : (cur.nm || ''),
    ns: patch.ns !== undefined ? patch.ns : (cur.ns || 0),
    next: patch.next !== undefined ? patch.next : (cur.next || ''),
    ag: patch.ag !== undefined ? (patch.ag ? 1 : 0) : (cur.ag ? 1 : 0),
    av: patch.av !== undefined ? patch.av : (cur.av || ''),
    co: patch.co !== undefined ? patch.co : (cur.co || ''),
    jz: patch.jz !== undefined ? patch.jz : (cur.jz || 0),
    gn: patch.gn !== undefined ? patch.gn : (cur.gn || '')
  };

  if (idx >= 0) {
    list[idx] = updatedEntry;
  } else {
    list.push(updatedEntry);
  }

  writeRosterStudents(list);
  unhideRosterStudent(clean);
  refreshAllViews();
  if (!silentToast) {
    showToast(`تم تحديث اشتراك «${clean}» (${nextPaid} — ${nextMonth})`);
  }
}

function confirmStudentPayment(studentName, chosenMonth, chosenDate) {
  const clean = normalizeStudentName(studentName);
  if (!clean) return;
  const monthVal = chosenMonth || getDefaultSubscriptionMonth();
  const dateVal = chosenDate || getTodayISO();
  setStudentSubscriptionDetails(clean, {
    paid: 'مدفوع',
    paidMonth: monthVal,
    paidDate: dateVal,
    paidConfirmed: true
  }, true);
  showToast(`تم تأكيد دفع اشتراك «${clean}» لشهر ${monthVal} (${dateVal})`);
}

function setStudentSubscriptionStatus(studentName, paidStatus) {
  setStudentSubscriptionDetails(studentName, { paid: paidStatus });
}

function addStudentToRoster() {
  const nameInp = document.getElementById('newRosterStudentName');
  const modeSel = document.getElementById('newRosterStudentMode');
  const subSel = document.getElementById('newRosterStudentSub');
  const startInp = document.getElementById('newRosterStudentStart');
  const startDate = startInp?.value || '';
  const name = normalizeStudentName(nameInp?.value);
  if (!name) {
    showToast('اكتب اسم الطالب أولًا');
    nameInp?.focus();
    return;
  }
  const mode = modeSel?.value || '';
  const paid = subSel?.value || 'لم يدفع';
  const list = readRosterStudents();
  const idx = list.findIndex(item => studentKey(item.name) === studentKey(name));
  if (idx >= 0) {
    if (mode) list[idx].mode = mode;
    if (startDate) list[idx].startDate = startDate;
    list[idx].name = name;
  } else {
    list.push({ name, mode, startDate, paid: 'لم يدفع', paidMonth: getDefaultSubscriptionMonth(), paidDate: '', paidConfirmed: false });
  }
  writeRosterStudents(list);
  // إصلاح: لو الطالب اتحذف قبل كده من الكشف فهو متسجل كـ«مخفي» — لازم نلغي الإخفاء وإلا مش هيظهر في الجدول
  unhideRosterStudent(name);
  // الدفع بيتسجل بنفس دالة الجدول عشان الشهر والتاريخ والتأكيد يتظبطوا صح
  // (ولو الطالب موجود ومدفوع، اختيار «لم يدفع» الافتراضي ما يمسحش دفعه)
  if (idx < 0 || paid === 'مدفوع') setStudentSubscriptionDetails(name, { paid }, true);
  if (nameInp) nameInp.value = '';
  if (modeSel) modeSel.value = '';
  if (subSel) subSel.value = 'لم يدفع';
  if (startInp) startInp.value = '';
  refreshAllViews();
  showToast(`تمت إضافة «${name}» إلى كشف الطلاب`);
}

function getStudentStartDate(studentName) {
  const key = studentKey(studentName);
  const it = readRosterStudents().find(x => studentKey(x.name) === key);
  return (it && it.startDate) || '';
}

function getStudentAbsenceCount(studentName) {
  const clean = normalizeStudentName(studentName);
  if (!clean) return 0;
  const key = studentKey(clean);
  let count = 0;
  const startISO = getStudentStartDate(clean);

  readAbsenceLog().forEach(entry => {
    if (studentKey(entry.name) === key && !(startISO && entry.date && entry.date < startISO)) {
      count += 1;
    }
  });

  readRows('appt').forEach(r => {
    if (studentKey(r[0]) === key && isAbsentStatus(r[7]) && !(startISO && r[4] && r[4] < startISO)) {
      count += 1;
    }
  });

  readRows('plan').forEach(r => {
    if (studentKey(r[0]) === key) {
      const explicitAbs = Math.max(0, parseInt(r[8], 10) || 0);
      if (explicitAbs > count) {
        count = explicitAbs;
      }
    }
  });

  return count;
}

function buildStudentsSummaryList() {
  const rosterList = readRosterStudents();
  const apptRows = readRows('appt');
  const planRows = readRows('plan');
  const absLog = readAbsenceLog();
  const map = new Map();

  function getOrCreate(rawName) {
    const clean = normalizeStudentName(rawName);
    if (!clean) return null;
    const key = studentKey(clean);
    if (!map.has(key)) {
      map.set(key, {
        name: clean,
        mode: '',
        paid: 'لم يدفع',
        paidMonth: getDefaultSubscriptionMonth(),
        paidDate: '',
        paidConfirmed: false,
        startDate: '',
        absentCount: 0,
        note: ''
      });
    }
    return map.get(key);
  }

  rosterList.forEach(item => {
    const st = getOrCreate(item.name);
    if (!st) return;
    if (item.mode) st.mode = item.mode;
    if (item.paid === 'مدفوع' || item.paid === 'لم يدفع') st.paid = item.paid;
    st.paidMonth = item.paidMonth || getDefaultSubscriptionMonth();
    st.paidDate = item.paidDate || '';
    st.startDate = item.startDate || '';
    st.paidConfirmed = item.paid === 'مدفوع' ? Boolean(item.paidConfirmed) : false;
  });

  absLog.forEach(entry => {
    const st = getOrCreate(entry.name);
    if (!st) return;
    if (entry.note && !st.note) st.note = entry.note;
  });

  apptRows.forEach(r => {
    const st = getOrCreate(r[0]);
    if (!st) return;
    if (r[1]) st.mode = r[1];
    if (r[8] && !st.note) st.note = r[8];
  });

  planRows.forEach(r => {
    const st = getOrCreate(r[0]);
    if (!st) return;
    if (r[9] && !st.note) st.note = r[9];
  });

  const hiddenSet = new Set(readHiddenRosterNames());
  const list = [...map.values()].filter(st => !hiddenSet.has(studentKey(st.name)));
  list.forEach(st => {
    st.absentCount = getStudentAbsenceCount(st.name);
  });
  return list;
}

let activePaymentFilter = 'all';

function setPaymentFilter(mode) {
  activePaymentFilter = mode || 'all';
  document.querySelectorAll('[data-pay-filter]').forEach(btn => {
    btn.classList.toggle('active-filter', btn.dataset.payFilter === activePaymentFilter);
  });
  renderStudentsTotalTable();
}

function renderStudentsTotalTable() {
  const tbody = document.getElementById('studentsTotalBody');
  const statsEl = document.getElementById('statsStudentsTotal');
  const counterEl = document.getElementById('countStudentsTotal');
  if (!tbody || !statsEl) return;
  try { renderGroupsBox(); } catch (e) { console.error(e); }

  const list = buildStudentsSummaryList();
  const paidCnt = list.filter(s => s.paid === 'مدفوع').length;
  const unpaidCnt = list.filter(s => s.paid !== 'مدفوع').length;

  const confirmedPaidCnt = list.filter(s => s.paid === 'مدفوع' && s.paidConfirmed).length;
  statsEl.innerHTML =
    `<span class="stat-pill">إجمالي الطلاب: ${list.length}</span>` +
    `<span class="stat-pill ok">دفع: ${paidCnt} (مؤكد: ${confirmedPaidCnt})</span>` +
    `<span class="stat-pill warn">لم يدفع: ${unpaidCnt}</span>`;

  const q = (document.getElementById('searchStudentsTotal')?.value || '').trim().toLowerCase();
  const filtered = list.filter(s => {
    const isPaidRow = s.paid === 'مدفوع';
    if (activePaymentFilter === 'paid' && !isPaidRow) return false;
    if (activePaymentFilter === 'unpaid' && isPaidRow) return false;
    if (!q) return true;
    const payLabel = isPaidRow ? 'دفع مدفوع' : 'لم يدفع';
    return `${s.name} ${s.mode} ${s.paid} ${payLabel} ${s.paidMonth || ''} ${s.note}`.toLowerCase().includes(q);
  });

  tbody.innerHTML = '';
  if (filtered.length === 0) {
    const tr = tbody.insertRow();
    tr.innerHTML = `<td colspan="12" style="padding:10px">${tibyanEmptyCardHtml("لا يوجد طلاب في الكشف بعد", "أضف طالبًا من الأعلى أو من المواعيد والتسميع.")}</td>`;
    if (counterEl) counterEl.textContent = `عدد الطلاب: 0`;
    return;
  }

  filtered.forEach((s, index) => {
    const tr = tbody.insertRow();
    const isPaid = s.paid === 'مدفوع';
    const absCnt = Number(s.absentCount) || 0;

    const numTd = tr.insertCell();
    numTd.innerHTML = `<span class="num-box">${index + 1}</span>`;

    const nameTd = tr.insertCell();
    nameTd.innerHTML = `<div class="readonly-name">${escapeHTML(s.name)}</div>`;
    const repBtn = document.createElement('button');
    repBtn.type = 'button';
    repBtn.className = 'secondary report-open-btn';
    repBtn.textContent = '📋 تقرير';
    repBtn.setAttribute('aria-label', `تقرير الطالب ${s.name}`);
    repBtn.addEventListener('click', () => openStudentReport(s.name));
    nameTd.appendChild(repBtn);
    const certBtn = document.createElement('button');
    certBtn.type = 'button'; certBtn.className = 'secondary';
    certBtn.innerHTML = '<svg class="ti" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="9" r="5.5"/><path d="M12 6.8l.9 1.8 2 .3-1.45 1.4.35 2-1.8-.95-1.8.95.35-2L9.1 8.9l2-.3zM8.5 13.5L7 20l5-2.5 5 2.5-1.5-6.5"/></svg> شهادة';
    certBtn.setAttribute('aria-label', `شهادة تقدير للطالب ${s.name}`);
    certBtn.addEventListener('click', () => window.tbCertificate(s.name));
    nameTd.appendChild(certBtn);
    const prof = getStudentProfile(s.name);
    const info = document.createElement('div');
    info.style.cssText = 'font-size:12.5px;opacity:.85;margin-top:4px';
    info.textContent = (prof.tz ? tbTzLabel(prof.tz) : '') + (prof.lang ? (prof.tz ? ' · ' : '') + (prof.lang === 'en' ? 'English' : 'العربية') : '');
    if (info.textContent) nameTd.appendChild(info);
    const profBtn = document.createElement('button');
    profBtn.type = 'button'; profBtn.className = 'secondary';
    profBtn.textContent = 'بيانات الطالب وركنه';
    profBtn.setAttribute('aria-label', `بيانات ${s.name} وركنه`);
    profBtn.addEventListener('click', () => openStudentProfileDialog(s.name));
    nameTd.appendChild(profBtn);

    const modeTd = tr.insertCell();
    const modeSel2 = document.createElement('select');
    modeSel2.setAttribute('aria-label', `نظام حضور ${s.name}`);
    modeSel2.add(new Option('— نظام الحضور —', ''));
    MODES.forEach(m => modeSel2.add(new Option(m, m)));
    modeSel2.value = MODES.includes(s.mode) ? s.mode : '';
    modeSel2.addEventListener('change', () => { setStudentSubscriptionDetails(s.name, { mode: modeSel2.value }, true); showToast(`نظام حضور «${s.name}»: ${modeSel2.value || 'غير محدد'}`); });
    modeTd.appendChild(modeSel2);

    const startTd = tr.insertCell();
    const startInp2 = document.createElement('input');
    startInp2.type = 'date';
    startInp2.setAttribute('aria-label', `أول يوم اشتراك ${s.name}`);
    startInp2.value = s.startDate || '';
    startInp2.addEventListener('change', () => {
      setStudentSubscriptionDetails(s.name, { startDate: startInp2.value || '' }, true);
      showToast(startInp2.value ? `أول اشتراك «${s.name}»: ${startInp2.value}` : `تم مسح تاريخ البداية لـ«${s.name}»`);
    });
    startTd.appendChild(startInp2);

    const absTd = tr.insertCell();
    absTd.innerHTML = `<span class="num-box" style="color:${absCnt > 0 ? 'var(--bad)' : 'inherit'}">${absCnt}</span>`;

    const subTd = tr.insertCell();
    const sel = document.createElement('select');
    sel.setAttribute('aria-label', `حالة اشتراك ${s.name}`);
    sel.add(new Option('لم يدفع', 'لم يدفع'));
    sel.add(new Option('مدفوع', 'مدفوع'));
    sel.value = isPaid ? 'مدفوع' : 'لم يدفع';
    const night = document.body.classList.contains('night-mode');
    sel.style.background = isPaid
      ? (night ? 'rgba(74, 222, 128, 0.16)' : 'var(--ok-bg)')
      : (night ? 'rgba(251, 191, 36, 0.16)' : 'var(--warn-bg)');
    sel.style.color = isPaid ? 'var(--ok)' : 'var(--warn)';
    sel.style.fontWeight = 'bold';
    sel.addEventListener('change', () => setStudentSubscriptionStatus(s.name, sel.value));
    subTd.appendChild(sel);

    const statusBadgeTd = tr.insertCell();
    if (isPaid) {
      const mLabel = s.paidMonth || getDefaultSubscriptionMonth();
      statusBadgeTd.innerHTML = `<span class="badge ok">✅ دفع (${escapeHTML(mLabel)})</span>`;
    } else {
      statusBadgeTd.innerHTML = `<span class="badge warn">⏳ لم يدفع</span>`;
    }

    const monthTd = tr.insertCell();
    const monthSel = document.createElement('select');
    monthSel.setAttribute('aria-label', `شهر اشتراك ${s.name}`);
    SUBSCRIPTION_MONTHS.forEach(m => monthSel.add(new Option(m, m)));
    monthSel.value = s.paidMonth || getDefaultSubscriptionMonth();
    monthSel.addEventListener('change', () => {
      setStudentSubscriptionDetails(s.name, { paidMonth: monthSel.value });
    });
    monthTd.appendChild(monthSel);

    const payDateTd = tr.insertCell();
    const payDateInp = document.createElement('input');
    payDateInp.type = 'date';
    payDateInp.setAttribute('aria-label', `تاريخ دفع اشتراك ${s.name}`);
    payDateInp.value = s.paidDate || '';
    payDateInp.addEventListener('change', () => {
      const val = payDateInp.value || '';
      const patch = val ? { paidDate: val, paid: 'مدفوع' } : { paidDate: '' };
      setStudentSubscriptionDetails(s.name, patch);
    });
    payDateTd.appendChild(payDateInp);

    const confirmPayTd = tr.insertCell();
    const confirmPayBtn = document.createElement('button');
    confirmPayBtn.type = 'button';
    const isConfirmedPaid = isPaid && Boolean(s.paidConfirmed);
    confirmPayBtn.className = isConfirmedPaid ? 'confirm-btn confirmed' : 'confirm-btn';
    confirmPayBtn.textContent = isConfirmedPaid ? '✅ مؤكد الدفع' : 'تأكيد الدفع';
    confirmPayBtn.addEventListener('click', () => {
      confirmStudentPayment(s.name, monthSel.value, payDateInp.value || getTodayISO());
    });
    confirmPayTd.appendChild(confirmPayBtn);

    const noteTd = tr.insertCell();
    noteTd.textContent = s.note || '—';

    const delTd = tr.insertCell();
    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'danger';
    delBtn.textContent = 'حذف';
    delBtn.addEventListener('click', () => removeStudentFromRoster(s.name));
    delTd.appendChild(delBtn);
  });

  if (counterEl) {
    counterEl.textContent = filtered.length === list.length
      ? `عدد الطلاب: ${list.length}`
      : `المعروض: ${filtered.length} من ${list.length}`;
  }
}


/* ===== حصن المسلم: المحتوى =====
   كل ذكر: [النص، العدد المطلوب]. بعد الوصول للعدد يختفي الذكر من القائمة. */
const HISN_KURSI = 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَنْ ذَا الَّذِي يَشْفَعُ عِنْدَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ';
const HISN_IKHLAS = 'قُلْ هُوَ اللَّهُ أَحَدٌ ۝ اللَّهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُولَدْ ۝ وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ';
const HISN_FALAQ = 'قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ۝ مِن شَرِّ مَا خَلَقَ ۝ وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ ۝ وَمِن شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ ۝ وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ';
const HISN_NAS = 'قُلْ أَعُوذُ بِرَبِّ النَّاسِ ۝ مَلِكِ النَّاسِ ۝ إِلَٰهِ النَّاسِ ۝ مِن شَرِّ الْوَسْوَاسِ الْخَنَّاسِ ۝ الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ ۝ مِنَ الْجِنَّةِ وَالنَّاسِ';
const HISN_BAQARA_END = 'آمَنَ الرَّسُولُ بِمَا أُنزِلَ إِلَيْهِ مِن رَّبِّهِ وَالْمُؤْمِنُونَ ۚ كُلٌّ آمَنَ بِاللَّهِ وَمَلَائِكَتِهِ وَكُتُبِهِ وَرُسُلِهِ لَا نُفَرِّقُ بَيْنَ أَحَدٍ مِّن رُّسُلِهِ ۚ وَقَالُوا سَمِعْنَا وَأَطَعْنَا ۖ غُفْرَانَكَ رَبَّنَا وَإِلَيْكَ الْمَصِيرُ ۝ لَا يُكَلِّفُ اللَّهُ نَفْسًا إِلَّا وُسْعَهَا ۚ لَهَا مَا كَسَبَتْ وَعَلَيْهَا مَا اكْتَسَبَتْ ۗ رَبَّنَا لَا تُؤَاخِذْنَا إِن نَّسِينَا أَوْ أَخْطَأْنَا ۚ رَبَّنَا وَلَا تَحْمِلْ عَلَيْنَا إِصْرًا كَمَا حَمَلْتَهُ عَلَى الَّذِينَ مِن قَبْلِنَا ۚ رَبَّنَا وَلَا تُحَمِّلْنَا مَا لَا طَاقَةَ لَنَا بِهِ ۖ وَاعْفُ عَنَّا وَاغْفِرْ لَنَا وَارْحَمْنَا ۚ أَنتَ مَوْلَانَا فَانصُرْنَا عَلَى الْقَوْمِ الْكَافِرِينَ';
const HISN_TAHLIL = 'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ';
const HISN_RADITU = 'رَضِيتُ بِاللَّهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ صلى الله عليه وسلم نَبِيًّا';
const HISN_HASBI = 'حَسْبِيَ اللَّهُ لَا إِلَهَ إِلَّا هُوَ عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ';
const HISN_BISMILLAH = 'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ';
const HISN_AFINI = 'اللَّهُمَّ عَافِنِي فِي بَدَنِي، اللَّهُمَّ عَافِنِي فِي سَمْعِي، اللَّهُمَّ عَافِنِي فِي بَصَرِي، لَا إِلَهَ إِلَّا أَنْتَ';
const HISN_KUFR = 'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْكُفْرِ وَالْفَقْرِ، وَأَعُوذُ بِكَ مِنْ عَذَابِ الْقَبْرِ، لَا إِلَهَ إِلَّا أَنْتَ';
const HISN_SAYYID = 'اللَّهُمَّ أَنْتَ رَبِّي لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ';
const HISN_ASHHADTUKA_M = 'اللَّهُمَّ إِنِّي أَصْبَحْتُ أُشْهِدُكَ، وَأُشْهِدُ حَمَلَةَ عَرْشِكَ، وَمَلَائِكَتَكَ، وَجَمِيعَ خَلْقِكَ، أَنَّكَ أَنْتَ اللَّهُ لَا إِلَهَ إِلَّا أَنْتَ وَحْدَكَ لَا شَرِيكَ لَكَ، وَأَنَّ مُحَمَّدًا عَبْدُكَ وَرَسُولُكَ';
const HISN_AFW = 'اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ فِي الدُّنْيَا وَالْآخِرَةِ، اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ فِي دِينِي وَدُنْيَايَ وَأَهْلِي وَمَالِي، اللَّهُمَّ اسْتُرْ عَوْرَاتِي وَآمِنْ رَوْعَاتِي، اللَّهُمَّ احْفَظْنِي مِنْ بَيْنِ يَدَيَّ وَمِنْ خَلْفِي وَعَنْ يَمِينِي وَعَنْ شِمَالِي وَمِنْ فَوْقِي، وَأَعُوذُ بِعَظَمَتِكَ أَنْ أُغْتَالَ مِنْ تَحْتِي';
const HISN_ALIM = 'اللَّهُمَّ عَالِمَ الْغَيْبِ وَالشَّهَادَةِ فَاطِرَ السَّمَاوَاتِ وَالْأَرْضِ، رَبَّ كُلِّ شَيْءٍ وَمَلِيكَهُ، أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا أَنْتَ، أَعُوذُ بِكَ مِنْ شَرِّ نَفْسِي، وَمِنْ شَرِّ الشَّيْطَانِ وَشِرْكِهِ، وَأَنْ أَقْتَرِفَ عَلَى نَفْسِي سُوءًا أَوْ أَجُرَّهُ إِلَى مُسْلِمٍ';
const HISN_YAHAYY = 'يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ، أَصْلِحْ لِي شَأْنِي كُلَّهُ، وَلَا تَكِلْنِي إِلَى نَفْسِي طَرْفَةَ عَيْنٍ';
const HISN_SUBHAN100 = 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ';
const HISN_ISTIGHFAR = 'أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ';
const HISN_SALAT = 'اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ';
const HISN_KALIMAT = 'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ';

const HISN_DATA = [
  { id: 'morning', title: 'أذكار الصباح', icon: '🌅', hint: 'من الفجر إلى الضحى', items: [
    [HISN_KURSI, 1],
    [HISN_IKHLAS, 3], [HISN_FALAQ, 3], [HISN_NAS, 3],
    ['أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذَا الْيَوْمِ وَخَيْرَ مَا بَعْدَهُ، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَذَا الْيَوْمِ وَشَرِّ مَا بَعْدَهُ، رَبِّ أَعُوذُ بِكَ مِنَ الْكَسَلِ وَسُوءِ الْكِبَرِ، رَبِّ أَعُوذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي الْقَبْرِ', 1],
    ['اللَّهُمَّ بِكَ أَصْبَحْنَا، وَبِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ النُّشُورُ', 1],
    [HISN_SAYYID, 1],
    [HISN_ASHHADTUKA_M, 4],
    ['اللَّهُمَّ مَا أَصْبَحَ بِي مِنْ نِعْمَةٍ أَوْ بِأَحَدٍ مِنْ خَلْقِكَ فَمِنْكَ وَحْدَكَ لَا شَرِيكَ لَكَ، فَلَكَ الْحَمْدُ وَلَكَ الشُّكْرُ', 1],
    [HISN_AFINI, 3],
    [HISN_KUFR, 3],
    [HISN_HASBI, 7],
    [HISN_AFW, 1],
    [HISN_ALIM, 1],
    [HISN_BISMILLAH, 3],
    [HISN_RADITU, 3],
    [HISN_YAHAYY, 1],
    ['أَصْبَحْنَا عَلَى فِطْرَةِ الْإِسْلَامِ، وَعَلَى كَلِمَةِ الْإِخْلَاصِ، وَعَلَى دِينِ نَبِيِّنَا مُحَمَّدٍ صلى الله عليه وسلم، وَعَلَى مِلَّةِ أَبِينَا إِبْرَاهِيمَ حَنِيفًا مُسْلِمًا وَمَا كَانَ مِنَ الْمُشْرِكِينَ', 1],
    [HISN_SUBHAN100, 100],
    ['سُبْحَانَ اللَّهِ وَبِحَمْدِهِ عَدَدَ خَلْقِهِ، وَرِضَا نَفْسِهِ، وَزِنَةَ عَرْشِهِ، وَمِدَادَ كَلِمَاتِهِ', 3],
    [HISN_TAHLIL, 10],
    [HISN_ISTIGHFAR, 100],
    [HISN_SALAT, 10],
    ['اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا، وَرِزْقًا طَيِّبًا، وَعَمَلًا مُتَقَبَّلًا', 1]
  ]},
  { id: 'evening', title: 'أذكار المساء', icon: '🌇', hint: 'من العصر إلى العشاء', items: [
    [HISN_KURSI, 1],
    [HISN_IKHLAS, 3], [HISN_FALAQ, 3], [HISN_NAS, 3],
    ['أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذِهِ اللَّيْلَةِ وَخَيْرَ مَا بَعْدَهَا، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَذِهِ اللَّيْلَةِ وَشَرِّ مَا بَعْدَهَا، رَبِّ أَعُوذُ بِكَ مِنَ الْكَسَلِ وَسُوءِ الْكِبَرِ، رَبِّ أَعُوذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي الْقَبْرِ', 1],
    ['اللَّهُمَّ بِكَ أَمْسَيْنَا، وَبِكَ أَصْبَحْنَا، وَبِكَ نَحْيَا، وَبِكَ نَمُوتُ، وَإِلَيْكَ الْمَصِيرُ', 1],
    [HISN_SAYYID, 1],
    ['اللَّهُمَّ إِنِّي أَمْسَيْتُ أُشْهِدُكَ، وَأُشْهِدُ حَمَلَةَ عَرْشِكَ، وَمَلَائِكَتَكَ، وَجَمِيعَ خَلْقِكَ، أَنَّكَ أَنْتَ اللَّهُ لَا إِلَهَ إِلَّا أَنْتَ وَحْدَكَ لَا شَرِيكَ لَكَ، وَأَنَّ مُحَمَّدًا عَبْدُكَ وَرَسُولُكَ', 4],
    ['اللَّهُمَّ مَا أَمْسَى بِي مِنْ نِعْمَةٍ أَوْ بِأَحَدٍ مِنْ خَلْقِكَ فَمِنْكَ وَحْدَكَ لَا شَرِيكَ لَكَ، فَلَكَ الْحَمْدُ وَلَكَ الشُّكْرُ', 1],
    [HISN_AFINI, 3],
    [HISN_KUFR, 3],
    [HISN_HASBI, 7],
    [HISN_AFW, 1],
    [HISN_ALIM, 1],
    [HISN_BISMILLAH, 3],
    [HISN_RADITU, 3],
    [HISN_YAHAYY, 1],
    [HISN_KALIMAT, 3],
    ['أَمْسَيْنَا عَلَى فِطْرَةِ الْإِسْلَامِ، وَعَلَى كَلِمَةِ الْإِخْلَاصِ، وَعَلَى دِينِ نَبِيِّنَا مُحَمَّدٍ صلى الله عليه وسلم، وَعَلَى مِلَّةِ أَبِينَا إِبْرَاهِيمَ حَنِيفًا مُسْلِمًا وَمَا كَانَ مِنَ الْمُشْرِكِينَ', 1],
    [HISN_SUBHAN100, 100],
    [HISN_TAHLIL, 10],
    [HISN_ISTIGHFAR, 100],
    [HISN_SALAT, 10]
  ]},
  { id: 'sleep', title: 'أذكار النوم', icon: '🌙', hint: 'قبل أن تنام', items: [
    ['يَجْمَعُ كَفَّيْهِ ثُمَّ يَنْفُثُ فِيهِمَا وَيَقْرَأُ: قُلْ هُوَ اللَّهُ أَحَدٌ، وَقُلْ أَعُوذُ بِرَبِّ الْفَلَقِ، وَقُلْ أَعُوذُ بِرَبِّ النَّاسِ، ثُمَّ يَمْسَحُ بِهِمَا مَا اسْتَطَاعَ مِنْ جَسَدِهِ، يَبْدَأُ بِرَأْسِهِ وَوَجْهِهِ وَمَا أَقْبَلَ مِنْ جَسَدِهِ', 3],
    [HISN_KURSI, 1],
    [HISN_BAQARA_END, 1],
    ['بِاسْمِكَ رَبِّي وَضَعْتُ جَنْبِي، وَبِكَ أَرْفَعُهُ، فَإِنْ أَمْسَكْتَ نَفْسِي فَارْحَمْهَا، وَإِنْ أَرْسَلْتَهَا فَاحْفَظْهَا بِمَا تَحْفَظُ بِهِ عِبَادَكَ الصَّالِحِينَ', 1],
    ['اللَّهُمَّ إِنَّكَ خَلَقْتَ نَفْسِي وَأَنْتَ تَوَفَّاهَا، لَكَ مَمَاتُهَا وَمَحْيَاهَا، إِنْ أَحْيَيْتَهَا فَاحْفَظْهَا، وَإِنْ أَمَتَّهَا فَاغْفِرْ لَهَا، اللَّهُمَّ إِنِّي أَسْأَلُكَ الْعَافِيَةَ', 1],
    ['اللَّهُمَّ قِنِي عَذَابَكَ يَوْمَ تَبْعَثُ عِبَادَكَ', 3],
    ['بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا', 1],
    ['سُبْحَانَ اللَّهِ', 33], ['الْحَمْدُ لِلَّهِ', 33], ['اللَّهُ أَكْبَرُ', 34]
  ]},
  { id: 'wake', title: 'الاستيقاظ من النوم', icon: '☀️', hint: '', items: [
    ['الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ', 1]
  ]},
  { id: 'wudu', title: 'الخلاء والوضوء', icon: '💧', hint: '', items: [
    ['عند دخول الخلاء: بِسْمِ اللَّهِ، اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْخُبُثِ وَالْخَبَائِثِ', 1],
    ['عند الخروج من الخلاء: غُفْرَانَكَ', 1],
    ['قبل الوضوء: بِسْمِ اللَّهِ', 1],
    ['بعد الوضوء: أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ، اللَّهُمَّ اجْعَلْنِي مِنَ التَّوَّابِينَ وَاجْعَلْنِي مِنَ الْمُتَطَهِّرِينَ', 1]
  ]},
  { id: 'home', title: 'الخروج من المنزل ودخوله', icon: '🏠', hint: '', items: [
    ['عند الخروج: بِسْمِ اللَّهِ، تَوَكَّلْتُ عَلَى اللَّهِ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ', 1],
    ['اللَّهُمَّ إِنِّي أَعُوذُ بِكَ أَنْ أَضِلَّ أَوْ أُضَلَّ، أَوْ أَزِلَّ أَوْ أُزَلَّ، أَوْ أَظْلِمَ أَوْ أُظْلَمَ، أَوْ أَجْهَلَ أَوْ يُجْهَلَ عَلَيَّ', 1],
    ['عند الدخول: بِسْمِ اللَّهِ وَلَجْنَا، وَبِسْمِ اللَّهِ خَرَجْنَا، وَعَلَى رَبِّنَا تَوَكَّلْنَا، ثُمَّ يُسَلِّمُ عَلَى أَهْلِهِ', 1]
  ]},
  { id: 'salah', title: 'المسجد والصلاة', icon: '🕌', hint: '', items: [
    ['عند الذهاب إلى المسجد: اللَّهُمَّ اجْعَلْ فِي قَلْبِي نُورًا، وَفِي لِسَانِي نُورًا، وَاجْعَلْ فِي سَمْعِي نُورًا، وَاجْعَلْ فِي بَصَرِي نُورًا، وَاجْعَلْ مِنْ خَلْفِي نُورًا، وَمِنْ أَمَامِي نُورًا، وَاجْعَلْ مِنْ فَوْقِي نُورًا، وَمِنْ تَحْتِي نُورًا، اللَّهُمَّ أَعْطِنِي نُورًا', 1],
    ['عند دخول المسجد: بِسْمِ اللَّهِ، وَالصَّلَاةُ وَالسَّلَامُ عَلَى رَسُولِ اللَّهِ، اللَّهُمَّ افْتَحْ لِي أَبْوَابَ رَحْمَتِكَ', 1],
    ['عند الخروج من المسجد: بِسْمِ اللَّهِ، وَالصَّلَاةُ وَالسَّلَامُ عَلَى رَسُولِ اللَّهِ، اللَّهُمَّ إِنِّي أَسْأَلُكَ مِنْ فَضْلِكَ', 1],
    ['بعد الأذان: اللَّهُمَّ رَبَّ هَذِهِ الدَّعْوَةِ التَّامَّةِ وَالصَّلَاةِ الْقَائِمَةِ، آتِ مُحَمَّدًا الْوَسِيلَةَ وَالْفَضِيلَةَ، وَابْعَثْهُ مَقَامًا مَحْمُودًا الَّذِي وَعَدْتَهُ', 1],
    ['دعاء الاستفتاح: سُبْحَانَكَ اللَّهُمَّ وَبِحَمْدِكَ، وَتَبَارَكَ اسْمُكَ، وَتَعَالَى جَدُّكَ، وَلَا إِلَهَ غَيْرُكَ', 1],
    ['في الركوع: سُبْحَانَ رَبِّيَ الْعَظِيمِ', 3],
    ['في السجود: سُبْحَانَ رَبِّيَ الْأَعْلَى', 3],
    ['بين السجدتين: رَبِّ اغْفِرْ لِي، رَبِّ اغْفِرْ لِي', 1]
  ]},
  { id: 'afterprayer', title: 'بعد السلام من الصلاة', icon: '📿', hint: '', items: [
    ['أَسْتَغْفِرُ اللَّهَ', 3],
    ['اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ، تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ', 1],
    ['لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، اللَّهُمَّ لَا مَانِعَ لِمَا أَعْطَيْتَ، وَلَا مُعْطِيَ لِمَا مَنَعْتَ، وَلَا يَنْفَعُ ذَا الْجَدِّ مِنْكَ الْجَدُّ', 1],
    ['سُبْحَانَ اللَّهِ', 33], ['الْحَمْدُ لِلَّهِ', 33], ['اللَّهُ أَكْبَرُ', 34],
    [HISN_KURSI, 1],
    [HISN_IKHLAS, 1], [HISN_FALAQ, 1], [HISN_NAS, 1],
    ['اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ', 1]
  ]},
  { id: 'food', title: 'الطعام والشراب', icon: '🍽️', hint: '', items: [
    ['قبل الطعام: بِسْمِ اللَّهِ', 1],
    ['إذا نسي في أوله: بِسْمِ اللَّهِ أَوَّلَهُ وَآخِرَهُ', 1],
    ['بعد الطعام: الْحَمْدُ لِلَّهِ الَّذِي أَطْعَمَنِي هَذَا وَرَزَقَنِيهِ مِنْ غَيْرِ حَوْلٍ مِنِّي وَلَا قُوَّةٍ', 1],
    ['عند الإفطار: ذَهَبَ الظَّمَأُ، وَابْتَلَّتِ الْعُرُوقُ، وَثَبَتَ الْأَجْرُ إِنْ شَاءَ اللَّهُ', 1],
    ['دعاء الضيف لأهل الطعام: اللَّهُمَّ بَارِكْ لَهُمْ فِيمَا رَزَقْتَهُمْ، وَاغْفِرْ لَهُمْ وَارْحَمْهُمْ', 1]
  ]},
  { id: 'dress', title: 'اللباس والمرآة', icon: '👕', hint: '', items: [
    ['عند لبس الثوب: الْحَمْدُ لِلَّهِ الَّذِي كَسَانِي هَذَا وَرَزَقَنِيهِ مِنْ غَيْرِ حَوْلٍ مِنِّي وَلَا قُوَّةٍ', 1],
    ['عند النظر في المرآة: اللَّهُمَّ أَنْتَ حَسَّنْتَ خَلْقِي فَحَسِّنْ خُلُقِي', 1]
  ]},
  { id: 'travel', title: 'الركوب والسفر', icon: '🚗', hint: '', items: [
    ['عند الركوب: بِسْمِ اللَّهِ، الْحَمْدُ لِلَّهِ، سُبْحَانَ الَّذِي سَخَّرَ لَنَا هَذَا وَمَا كُنَّا لَهُ مُقْرِنِينَ وَإِنَّا إِلَى رَبِّنَا لَمُنقَلِبُونَ', 1],
    ['الْحَمْدُ لِلَّهِ', 3], ['اللَّهُ أَكْبَرُ', 3],
    ['سُبْحَانَكَ اللَّهُمَّ إِنِّي ظَلَمْتُ نَفْسِي فَاغْفِرْ لِي فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ', 1],
    ['دعاء السفر: اللَّهُمَّ إِنَّا نَسْأَلُكَ فِي سَفَرِنَا هَذَا الْبِرَّ وَالتَّقْوَى، وَمِنَ الْعَمَلِ مَا تَرْضَى، اللَّهُمَّ هَوِّنْ عَلَيْنَا سَفَرَنَا هَذَا وَاطْوِ عَنَّا بُعْدَهُ، اللَّهُمَّ أَنْتَ الصَّاحِبُ فِي السَّفَرِ، وَالْخَلِيفَةُ فِي الْأَهْلِ، اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ وَعْثَاءِ السَّفَرِ، وَكَآبَةِ الْمَنْظَرِ، وَسُوءِ الْمُنْقَلَبِ فِي الْمَالِ وَالْأَهْلِ', 1]
  ]},
  { id: 'distress', title: 'الهم والكرب والدين', icon: '🤲', hint: '', items: [
    ['اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ، وَالْعَجْزِ وَالْكَسَلِ، وَالْبُخْلِ وَالْجُبْنِ، وَضَلَعِ الدَّيْنِ وَغَلَبَةِ الرِّجَالِ', 1],
    ['لَا إِلَهَ إِلَّا اللَّهُ الْعَظِيمُ الْحَلِيمُ، لَا إِلَهَ إِلَّا اللَّهُ رَبُّ الْعَرْشِ الْعَظِيمِ، لَا إِلَهَ إِلَّا اللَّهُ رَبُّ السَّمَاوَاتِ وَرَبُّ الْأَرْضِ وَرَبُّ الْعَرْشِ الْكَرِيمِ', 1],
    ['اللَّهُمَّ رَحْمَتَكَ أَرْجُو فَلَا تَكِلْنِي إِلَى نَفْسِي طَرْفَةَ عَيْنٍ، وَأَصْلِحْ لِي شَأْنِي كُلَّهُ، لَا إِلَهَ إِلَّا أَنْتَ', 1],
    ['لَا إِلَهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ', 1],
    ['اللَّهُمَّ اكْفِنِي بِحَلَالِكَ عَنْ حَرَامِكَ، وَأَغْنِنِي بِفَضْلِكَ عَمَّنْ سِوَاكَ', 1]
  ]},
  { id: 'istikhara', title: 'دعاء الاستخارة', icon: '🧭', hint: 'بعد ركعتين من غير الفريضة', items: [
    ['اللَّهُمَّ إِنِّي أَسْتَخِيرُكَ بِعِلْمِكَ، وَأَسْتَقْدِرُكَ بِقُدْرَتِكَ، وَأَسْأَلُكَ مِنْ فَضْلِكَ الْعَظِيمِ، فَإِنَّكَ تَقْدِرُ وَلَا أَقْدِرُ، وَتَعْلَمُ وَلَا أَعْلَمُ، وَأَنْتَ عَلَّامُ الْغُيُوبِ، اللَّهُمَّ إِنْ كُنْتَ تَعْلَمُ أَنَّ هَذَا الْأَمْرَ (ويسمّي حاجته) خَيْرٌ لِي فِي دِينِي وَمَعَاشِي وَعَاقِبَةِ أَمْرِي، فَاقْدُرْهُ لِي وَيَسِّرْهُ لِي ثُمَّ بَارِكْ لِي فِيهِ، وَإِنْ كُنْتَ تَعْلَمُ أَنَّ هَذَا الْأَمْرَ شَرٌّ لِي فِي دِينِي وَمَعَاشِي وَعَاقِبَةِ أَمْرِي، فَاصْرِفْهُ عَنِّي وَاصْرِفْنِي عَنْهُ، وَاقْدُرْ لِي الْخَيْرَ حَيْثُ كَانَ ثُمَّ أَرْضِنِي بِهِ', 1]
  ]},
  { id: 'illness', title: 'المرض والمصيبة', icon: '🩺', hint: '', items: [
    ['عند زيارة المريض: لَا بَأْسَ، طَهُورٌ إِنْ شَاءَ اللَّهُ', 1],
    ['يضع يده على موضع الألم ويقول: بِسْمِ اللَّهِ (ثلاثًا)، ثم يقول: أَعُوذُ بِاللَّهِ وَقُدْرَتِهِ مِنْ شَرِّ مَا أَجِدُ وَأُحَاذِرُ', 7],
    ['عند المصيبة: إِنَّا لِلَّهِ وَإِنَّا إِلَيْهِ رَاجِعُونَ، اللَّهُمَّ أْجُرْنِي فِي مُصِيبَتِي وَأَخْلِفْ لِي خَيْرًا مِنْهَا', 1],
    ['للميت: اللَّهُمَّ اغْفِرْ لَهُ وَارْحَمْهُ، وَعَافِهِ وَاعْفُ عَنْهُ', 1],
    ['في التعزية: إِنَّ لِلَّهِ مَا أَخَذَ وَلَهُ مَا أَعْطَى، وَكُلُّ شَيْءٍ عِنْدَهُ بِأَجَلٍ مُسَمًّى', 1]
  ]},
  { id: 'misc', title: 'أدعية متفرقة', icon: '✨', hint: '', items: [
    ['عند الغضب أو الوسوسة: أَعُوذُ بِاللَّهِ مِنَ الشَّيْطَانِ الرَّجِيمِ', 1],
    ['كفّارة المجلس: سُبْحَانَكَ اللَّهُمَّ وَبِحَمْدِكَ، أَشْهَدُ أَنْ لَا إِلَهَ إِلَّا أَنْتَ، أَسْتَغْفِرُكَ وَأَتُوبُ إِلَيْكَ', 1],
    ['عند نزول المطر: اللَّهُمَّ صَيِّبًا نَافِعًا', 1],
    ['عند رؤية الهلال: اللَّهُمَّ أَهِلَّهُ عَلَيْنَا بِالْأَمْنِ وَالْإِيمَانِ، وَالسَّلَامَةِ وَالْإِسْلَامِ، رَبِّي وَرَبُّكَ اللَّهُ', 1],
    ['دعاء ليلة القدر: اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي', 1],
    ['في تهنئة المولود: بَارَكَ اللَّهُ لَكَ فِي الْمَوْهُوبِ لَكَ، وَشَكَرْتَ الْوَاهِبَ، وَبَلَغَ أَشُدَّهُ، وَرُزِقْتَ بِرَّهُ', 1]
  ]}
];

/* ===== حصن المسلم: الحالة والعدّاد ===== */
const HISN_STATE_KEY = 'quran_platform_hisn_v1';
let activeHisn = null;      // الباب المفتوح (null = قائمة الأبواب)
let hisnShowDone = false;   // إظهار الأذكار المنجزة
let hisnQuery = '';

function hisnChapter(id) { return HISN_DATA.find(c => c.id === id) || null; }
function hisnItemId(ch, i) { return ch.id + '_' + i; }

function hisnReadState() {
  const today = getTodayISO();
  let st = null;
  try { st = JSON.parse(safeStorageGet(HISN_STATE_KEY) || 'null'); } catch (e) {}
  if (!st || st.day !== today || typeof st.counts !== 'object' || !st.counts) st = { day: today, counts: {} };
  return st;
}
function hisnWriteState(st) { safeStorageSet(HISN_STATE_KEY, JSON.stringify(st)); }

function hisnChapterProgress(ch, st) {
  st = st || hisnReadState();
  let done = 0;
  ch.items.forEach((it, i) => { if ((st.counts[hisnItemId(ch, i)] || 0) >= it[1]) done++; });
  return { done, total: ch.items.length };
}

function hisnChapterNow() {
  let nx = null; try { nx = hmNextPrayer(); } catch (e) {}
  const k = nx && nx.key, h = new Date().getHours();
  const morningLeft = () => { const p = hisnChapterProgress(hisnChapter('morning')); return p.done < p.total; };
  if (k === 'dhuhr') return 'morning';
  if (k === 'asr') return morningLeft() ? 'morning' : 'evening';
  if (k) return 'evening';
  return h >= 4 && h < 15 ? 'morning' : 'evening';
}

function hisnOpen(id) {
  activeHisn = hisnChapter(id) ? id : null;
  hisnShowDone = false;
  renderHisnSection();
  try { document.getElementById('hisnZone')?.scrollIntoView({ block: 'start' }); } catch (e) {}
}

function hisnTap(chId, idx, el) {
  const ch = hisnChapter(chId); if (!ch || !ch.items[idx]) return;
  const st = hisnReadState();
  const key = hisnItemId(ch, idx), target = ch.items[idx][1];
  const cur = st.counts[key] || 0;
  if (cur >= target) return;
  st.counts[key] = cur + 1;
  hisnWriteState(st);
  try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) {}
  if (st.counts[key] >= target && !hisnShowDone && el) {
    el.classList.add('hisn-leaving');
    setTimeout(renderHisnSection, 380);
  } else {
    renderHisnSection();
  }
}

function hisnUndo(chId, idx) {
  const ch = hisnChapter(chId); if (!ch) return;
  const st = hisnReadState(), key = hisnItemId(ch, idx);
  st.counts[key] = Math.max(0, (st.counts[key] || 0) - 1);
  hisnWriteState(st);
  renderHisnSection();
}

function hisnResetChapter(chId) {
  const ch = hisnChapter(chId); if (!ch) return;
  const st = hisnReadState();
  ch.items.forEach((_, i) => { delete st.counts[hisnItemId(ch, i)]; });
  hisnWriteState(st);
  hisnShowDone = false;
  renderHisnSection();
  showToast('تمت إعادة ' + ch.title);
}

function renderHisnSection() {
  const wrap = document.getElementById('hisnBody');
  if (!wrap) return;
  const st = hisnReadState();
  const statsEl = document.getElementById('hisnStats');
  const listView = document.getElementById('hisnListView');
  if (listView) listView.hidden = !!activeHisn;

  // قائمة الأبواب
  const grid = document.getElementById('hisnChapters');
  if (grid && !activeHisn) {
    const q = hisnQuery.trim();
    const chs = HISN_DATA.filter(c => !q || c.title.includes(q) || c.items.some(it => it[0].includes(q)));
    grid.innerHTML = '';
    if (!chs.length) {
      grid.innerHTML = '<div class="hisn-empty">لا توجد نتائج مطابقة</div>';
    }
    chs.forEach(ch => {
      const p = hisnChapterProgress(ch, st);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'hisn-chapter' + (p.done >= p.total ? ' is-done' : '') + ((ch.id === 'morning' || ch.id === 'evening') ? ' is-main' : '');
      b.innerHTML = '<span class="hisn-ch-ico">' + ch.icon + '</span>' +
        '<span class="hisn-ch-txt"><b>' + escapeHTML(ch.title) + '</b>' +
        (ch.hint ? '<small>' + escapeHTML(ch.hint) + '</small>' : '') + '</span>' +
        '<span class="hisn-ch-prog">' + (p.done >= p.total ? '✓' : toArNum(p.done) + '/' + toArNum(p.total)) + '</span>';
      b.addEventListener('click', () => hisnOpen(ch.id));
      grid.appendChild(b);
    });
    if (statsEl) statsEl.innerHTML = '<span class="stat-pill">' + toArNum(HISN_DATA.length) + ' بابًا</span>';
  }

  // عرض الباب
  const chView = document.getElementById('hisnChapterView');
  if (chView) chView.hidden = !activeHisn;
  if (!activeHisn) return;
  const ch = hisnChapter(activeHisn);
  if (!ch) { activeHisn = null; renderHisnSection(); return; }
  const p = hisnChapterProgress(ch, st);
  const titleEl = document.getElementById('hisnChTitle');
  if (titleEl) titleEl.textContent = ch.icon + ' ' + ch.title;
  const bar = document.getElementById('hisnChProgress');
  if (bar) bar.innerHTML = '<span>أنجزت <b>' + toArNum(p.done) + '</b> من <b>' + toArNum(p.total) + '</b></span><i style="width:' + (100 * p.done / p.total).toFixed(0) + '%"></i>';
  if (statsEl) statsEl.innerHTML = '<span class="stat-pill' + (p.done >= p.total ? ' ok' : '') + '">' + toArNum(p.done) + ' / ' + toArNum(p.total) + '</span>';

  const list = document.getElementById('hisnItems');
  list.innerHTML = '';
  let hidden = 0;
  ch.items.forEach((it, i) => {
    const key = hisnItemId(ch, i), cnt = st.counts[key] || 0, target = it[1], done = cnt >= target;
    if (done) hidden++;
    if (done && !hisnShowDone) return;
    const card = document.createElement('div');
    card.className = 'hisn-card' + (done ? ' is-done' : '');
    card.setAttribute('role', 'button');
    card.tabIndex = 0;
    card.setAttribute('aria-label', 'اضغط للعدّ');
    const left = Math.max(0, target - cnt);
    card.innerHTML = '<p class="hisn-text">' + escapeHTML(it[0]) + '</p>' +
      '<div class="hisn-foot"><span class="hisn-counter">' +
      (done ? '✓' : (target > 1 ? '<b>' + toArNum(left) + '</b><small>متبقٍّ من ' + toArNum(target) + '</small>' : '<b>١</b><small>اضغط عند الانتهاء</small>')) +
      '</span><span class="hisn-card-actions"></span></div>';
    const acts = card.querySelector('.hisn-card-actions');
    if (cnt > 0) {
      const u = document.createElement('button');
      u.type = 'button'; u.className = 'secondary hisn-mini'; u.textContent = done ? 'إعادة' : '↩ تراجع';
      u.addEventListener('click', e => { e.stopPropagation(); if (done) { const s = hisnReadState(); delete s.counts[key]; hisnWriteState(s); renderHisnSection(); } else hisnUndo(ch.id, i); });
      acts.appendChild(u);
    }
    if (!done) {
      card.addEventListener('click', () => hisnTap(ch.id, i, card));
      card.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); hisnTap(ch.id, i, card); } });
    }
    list.appendChild(card);
  });

  if (p.done >= p.total && !hisnShowDone) {
    try { setTimeout(tbJasBloom, 60); } catch (e) {}
    list.innerHTML = '<div class="hisn-complete"><div class="hisn-complete-ico">🤍</div><h3>ما شاء الله، أتممت ' + escapeHTML(ch.title) + '</h3><p>تقبّل الله منك.</p><div class="hisn-complete-btns"><button type="button" id="hisnBackBtn2">العودة للأبواب</button><button type="button" class="secondary" id="hisnAgainBtn">إعادة الباب</button></div></div>';
    document.getElementById('hisnBackBtn2')?.addEventListener('click', () => hisnOpen(null));
    document.getElementById('hisnAgainBtn')?.addEventListener('click', () => hisnResetChapter(ch.id));
  }
  const tg = document.getElementById('hisnToggleDone');
  if (tg) { tg.hidden = !hidden && !hisnShowDone; tg.textContent = hisnShowDone ? 'إخفاء المنجز' : 'إظهار المنجز (' + toArNum(hidden) + ')'; }
}

function initHisn() {
  document.getElementById('hisnBackBtn')?.addEventListener('click', () => hisnOpen(null));
  document.getElementById('hisnResetBtn')?.addEventListener('click', () => { if (activeHisn) hisnResetChapter(activeHisn); });
  document.getElementById('hisnToggleDone')?.addEventListener('click', () => { hisnShowDone = !hisnShowDone; renderHisnSection(); });
  document.getElementById('hisnSearch')?.addEventListener('input', e => { hisnQuery = e.target.value || ''; renderHisnSection(); });
  document.getElementById('hisnQuickMorning')?.addEventListener('click', () => hisnOpen('morning'));
  document.getElementById('hisnQuickEvening')?.addEventListener('click', () => hisnOpen('evening'));
}

function orphanStudentRows() {
  /* سجلات (مواعيد/تسميع) لطلاب اتحذفوا من الكشف وفضلت سجلاتهم القديمة */
  const alive = new Set(readRosterStudents().map(x => studentKey(x.name)));
  const gone = new Set(readHiddenRosterNames());
  const by = {};
  ['appt', 'plan'].forEach(kind => readRows(kind).forEach(r => {
    const nm = normalizeStudentName(r[0]); if (!nm) return;
    const k = studentKey(nm);
    if (alive.has(k) || !gone.has(k)) return;
    (by[k] = by[k] || { name: nm, appt: 0, plan: 0 })[kind]++;
  }));
  return Object.values(by);
}

async function purgeOrphanStudentRows() {
  const list = orphanStudentRows();
  if (!list.length) { showToast('لا توجد سجلات لطلاب محذوفين'); return; }
  const n = list.reduce((a, x) => a + x.appt + x.plan, 0);
  if (!(await tbConfirm('حذف ' + n + ' سجل (حضور/مواعيد/تسميع) لـ ' + list.length + ' طالب محذوف من الكشف؟ هتلاقيها في المحذوفات وتقدر تسترجعها.', 'تنظيف'))) return;
  list.forEach(o => {
    const key = studentKey(o.name);
    const backup = { name: o.name, rosterItem: null, mapEntry: null, wasHidden: true, apptRows: [], planRows: [], groups: [] };
    ['appt', 'plan'].forEach(kind => [...getTable(kind).tBodies[0].rows].forEach(tr => {
      const vals = getRowControls(tr).map(c => c.value);
      if (studentKey(vals[0]) !== key) return;
      backup[kind + 'Rows'].push(vals); tr.remove();
    }));
    addToTrash('student', o.name, backup);
  });
  saveData('appt'); saveData('plan');
  refreshAllViews();
  showToast('تم تنظيف سجلات ' + list.length + ' طالب محذوف');
}

function updateBackupStats() {
  const el = document.getElementById('statsBackup');
  if (!el) return;
  const apptCnt = readRows('appt').filter(r => normalizeStudentName(r[0]).length > 0).length;
  const planCnt = readRows('plan').filter(r => normalizeStudentName(r[0]).length > 0).length;
  const orphans = orphanStudentRows();
  const on = orphans.reduce((a, x) => a + x.appt + x.plan, 0);
  el.innerHTML =
    `<span class="stat-pill">المواعيد المسجلة: ${apptCnt}</span>` +
    `<span class="stat-pill ok">سجلات التسميع: ${planCnt}</span>` +
    (on ? `<button type="button" class="secondary" id="btnPurgeOrphans" style="flex-basis:100%">🧹 ${on} سجل لطلاب محذوفين — تنظيف</button>` : '');
  const b = document.getElementById('btnPurgeOrphans');
  if (b) b.addEventListener('click', purgeOrphanStudentRows);
}

function updateCount(kind) {
  const table = getTable(kind);
  const rows = [...table.tBodies[0].rows];
  const total = rows.length;
  const visible = rows.filter(r => r.style.display !== 'none').length;
  const counterEl = document.getElementById(kind === 'appt' ? 'countAppt' : 'countPlan');
  if (counterEl) {
    counterEl.textContent = visible === total ? `عدد السجلات: ${total}` : `المعروض: ${visible} من ${total}`;
  }
}

function rowSearchText(tr) {
  const parts = [];
  getRowControls(tr).forEach(el => {
    if (el.value) parts.push(el.value);
    if (el.tagName === 'SELECT' && el.selectedOptions[0]?.text) {
      parts.push(el.selectedOptions[0].text);
    }
  });
  return parts.join(' ').toLowerCase();
}

function filterByQuick(kind, value) {
  quickFilter[kind] = value;
  document.querySelectorAll(`[data-qf^="${kind}:"]`).forEach(btn => {
    btn.classList.toggle('active-filter', btn.dataset.qf === `${kind}:${value}`);
  });
  if (kind === 'att') filterAttendanceTable();
  else filterRows(kind);
}

function isBlankPlanRow(tr) {
  return getRowControls(tr).every((c, i) => i === 1 || i === 2 || i === 8 || !String(c.value || '').trim());
}
/* ===== v118: الطلاب من برّه مصر — بلد/لغة/رقم لكل طالب + موعد الحصة بتوقيته + رسالة تذكير ===== */
const TB_TZ = [
  ['Africa/Cairo', 'مصر'], ['Asia/Riyadh', 'السعودية'], ['Asia/Dubai', 'الإمارات'], ['Asia/Kuwait', 'الكويت'], ['Asia/Qatar', 'قطر'],
  ['Asia/Bahrain', 'البحرين'], ['Asia/Muscat', 'عُمان'], ['Asia/Amman', 'الأردن'], ['Asia/Beirut', 'لبنان'], ['Asia/Damascus', 'سوريا'],
  ['Asia/Baghdad', 'العراق'], ['Asia/Aden', 'اليمن'], ['Africa/Khartoum', 'السودان'], ['Africa/Tripoli', 'ليبيا'], ['Africa/Tunis', 'تونس'],
  ['Africa/Algiers', 'الجزائر'], ['Africa/Casablanca', 'المغرب'], ['Europe/Istanbul', 'تركيا'], ['Europe/London', 'بريطانيا'],
  ['Europe/Paris', 'فرنسا'], ['Europe/Berlin', 'ألمانيا'], ['Europe/Amsterdam', 'هولندا'], ['Europe/Madrid', 'إسبانيا'], ['Europe/Rome', 'إيطاليا'],
  ['Europe/Stockholm', 'السويد'], ['Europe/Moscow', 'روسيا (موسكو)'], ['America/New_York', 'أمريكا — نيويورك (الشرق)'],
  ['America/Chicago', 'أمريكا — شيكاغو (الوسط)'], ['America/Denver', 'أمريكا — دنفر'], ['America/Los_Angeles', 'أمريكا — لوس أنجلوس'],
  ['America/Toronto', 'كندا — تورنتو'], ['America/Vancouver', 'كندا — فانكوفر'], ['America/Sao_Paulo', 'البرازيل'], ['Africa/Lagos', 'نيجيريا'],
  ['Africa/Nairobi', 'كينيا'], ['Africa/Johannesburg', 'جنوب أفريقيا'], ['Asia/Tehran', 'إيران'], ['Asia/Kabul', 'أفغانستان'], ['Asia/Karachi', 'باكستان'],
  ['Asia/Kolkata', 'الهند'], ['Asia/Dhaka', 'بنجلاديش'], ['Asia/Kuala_Lumpur', 'ماليزيا'], ['Asia/Jakarta', 'إندونيسيا (جاكرتا)'],
  ['Asia/Singapore', 'سنغافورة'], ['Asia/Manila', 'الفلبين'], ['Asia/Shanghai', 'الصين'], ['Asia/Tokyo', 'اليابان'],
  ['Australia/Sydney', 'أستراليا (سيدني)'], ['Pacific/Auckland', 'نيوزيلندا']
];
function tbTzLabel(tz) { const x = TB_TZ.find(t => t[0] === tz); return x ? x[1] : (tz || ''); }
function tbDeviceTz() { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Cairo'; } catch (e) { return 'Africa/Cairo'; } }
const tbDtfCache = {};
function tbOffsetMin(tz, ts) {
  const f = tbDtfCache[tz] || (tbDtfCache[tz] = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }));
  const o = {}; f.formatToParts(new Date(ts)).forEach(x => { o[x.type] = x.value; });
  const asUTC = Date.UTC(+o.year, +o.month - 1, +o.day, +o.hour % 24, +o.minute, +o.second);
  return Math.round((asUTC - Math.floor(ts / 1000) * 1000) / 60000);
}
function tbWallToInstant(dateISO, hhmm, tz) {
  const [y, m, d] = dateISO.split('-').map(Number), [H, M] = hhmm.split(':').map(Number);
  const guess = Date.UTC(y, m - 1, d, H, M);
  let ts = guess - tbOffsetMin(tz, guess) * 60000;
  ts = guess - tbOffsetMin(tz, ts) * 60000;
  return ts;
}
function getStudentProfile(name) {
  const it = readRosterStudents().find(i => studentKey(i.name) === studentKey(name)) || {};
  return { tz: it.tz || '', lang: it.lang || '', phone: it.phone || '', hw: it.hw || '', nm: it.nm || '', ns: Number(it.ns) || 0, next: it.next || '', ag: it.ag ? 1 : 0, av: it.av || '', co: it.co || '', gn: it.gn === 'm' ? 'm' : it.gn === 'f' ? 'f' : '', jz: Math.min(30, Math.max(0, Number(it.jz) || 0)) };
}
/* موعد الحصة عند الطالب: null لو مفيش بلد أو التوقيت نفسه */
function tbStudentTime(name, hhmm, dateISO) {
  try {
    const pr = getStudentProfile(name);
    if (!pr.tz || !hhmm || !dateISO) return null;
    const mine = tbDeviceTz();
    if (pr.tz === mine) return null;
    const ts = tbWallToInstant(dateISO, hhmm, mine);
    if (tbOffsetMin(pr.tz, ts) === tbOffsetMin(mine, ts)) return null;
    const day = tz => new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ts));
    const shift = Math.round((Date.parse(day(pr.tz)) - Date.parse(day(mine))) / 86400000);
    const t = (loc, extra) => new Intl.DateTimeFormat(loc, { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: pr.tz, ...(extra || {}) }).format(new Date(ts));
    const wd = loc => new Intl.DateTimeFormat(loc, { weekday: 'long', timeZone: pr.tz }).format(new Date(ts));
    return { tz: pr.tz, shift, ar: t('ar-EG'), en: t('en-US'), enTz: new Intl.DateTimeFormat('en-US', { timeZone: pr.tz, timeZoneName: 'short' }).formatToParts(new Date(ts)).find(x => x.type === 'timeZoneName')?.value || '', wdAr: wd('ar-EG'), wdEn: wd('en-US') };
  } catch (e) { return null; }
}
function tbDateForDayName(dayName) {
  for (let k = 0; k < 7; k++) { const iso = getTodayISO(new Date(Date.now() + k * 86400000)); if (getArabicDayName(iso) === dayName) return iso; }
  return getTodayISO();
}
/* v127: تحويل الرقم المحلي (يبدأ بصفر واحد) إلى الصيغة الدولية بحسب بلد الطالب */
const TB_DIAL = {
  'Africa/Cairo': '20', 'Asia/Riyadh': '966', 'Asia/Dubai': '971', 'Asia/Kuwait': '965', 'Asia/Qatar': '974', 'Asia/Bahrain': '973',
  'Asia/Muscat': '968', 'Asia/Amman': '962', 'Asia/Beirut': '961', 'Asia/Damascus': '963', 'Asia/Baghdad': '964', 'Asia/Aden': '967',
  'Africa/Khartoum': '249', 'Africa/Tripoli': '218', 'Africa/Tunis': '216', 'Africa/Algiers': '213', 'Africa/Casablanca': '212',
  'Europe/Istanbul': '90', 'Europe/London': '44', 'Europe/Paris': '33', 'Europe/Berlin': '49', 'Europe/Amsterdam': '31',
  'Europe/Madrid': '34', 'Europe/Stockholm': '46', 'Europe/Moscow': '7', 'Africa/Lagos': '234', 'Africa/Nairobi': '254',
  'Africa/Johannesburg': '27', 'Asia/Tehran': '98', 'Asia/Kabul': '93', 'Asia/Karachi': '92', 'Asia/Kolkata': '91', 'Asia/Dhaka': '880',
  'Asia/Kuala_Lumpur': '60', 'Asia/Jakarta': '62', 'Asia/Singapore': '65', 'Asia/Manila': '63', 'Asia/Shanghai': '86', 'Asia/Tokyo': '81',
  'Australia/Sydney': '61', 'Pacific/Auckland': '64', 'America/Sao_Paulo': '55'
};
function tbPhoneDigits(v, tz) {
  let d = String(v || '').replace(/[٠-٩]/g, c => String(c.charCodeAt(0) - 1632)).replace(/[۰-۹]/g, c => String(c.charCodeAt(0) - 1776)).replace(/[^\d]/g, '');
  if (/^00/.test(d)) return d.replace(/^00+/, '');
  if (/^0/.test(d)) {
    const code = TB_DIAL[tz || tbDeviceTz()];
    if (code) d = code + d.replace(/^0+/, '');
  }
  return d;
}
function tbPhoneValid(d) { return d.length >= 8 && d.length <= 15 && !/^0/.test(d); }

async function openStudentProfileDialog(name) {
  const pr = getStudentProfile(name);
  const mk = (tag, css) => { const e = document.createElement(tag); if (css) e.style.cssText = css; return e; };
  const lab = txt => { const l = mk('div', 'font-weight:700;margin-top:4px'); l.textContent = txt; return l; };
  const tzSel = mk('select'); tzSel.add(new Option('نفس توقيتي', ''));
  TB_TZ.forEach(([v, l]) => tzSel.add(new Option(l, v))); tzSel.value = pr.tz;
  const lgSel = mk('select'); lgSel.add(new Option('غير محددة', '')); lgSel.add(new Option('العربية', 'ar')); lgSel.add(new Option('English', 'en')); lgSel.value = pr.lang;
  const ph = mk('input'); ph.type = 'tel'; ph.dir = 'ltr'; ph.placeholder = 'بالصيغة الدولية، مثل 447700900123'; ph.value = pr.phone;
  /* توضيح الخصوصية (v120): لا يخرج أي بيان عن الطالب من الجهاز */
  /* v128: ركن الطالب — الواجب وموعد التسميع القادم */
  const hwTa = mk('textarea', 'width:100%;min-height:70px'); hwTa.maxLength = 400; hwTa.placeholder = 'مثال: سورة النبأ من آية ١ إلى ١٦، ومراجعة الأعلى'; hwTa.value = pr.hw;
  const nmTa = mk('textarea', 'width:100%;min-height:54px'); nmTa.maxLength = 140; nmTa.placeholder = 'مثال: برافو على صوتك الهادي في الحلقة'; nmTa.value = pr.nm;
  const niTa = mk('textarea', 'width:100%;min-height:70px'); niTa.placeholder = 'سطر لكل نيّة، حتى ٥ نيّات'; niTa.value = safeStorageGet('tb_intents') || '';
  const bdSel = mk('select'); bdSel.add(new Option('تظهر: أعلى ٥ هذا الأسبوع بالأسماء الأولى', '1')); bdSel.add(new Option('لا تظهر', '0')); bdSel.value = safeStorageGet('tb_board') === '0' ? '0' : '1';
  const agSel = mk('select'); agSel.add(new Option('مغلقة (الأطفال والمبتدئون)', '0')); agSel.add(new Option('مفتوحة لهذا الطالب', '1')); agSel.value = pr.ag ? '1' : '0';
  const nxIn = mk('input'); nxIn.type = 'datetime-local'; nxIn.value = pr.next;
  const twIn = mk('input'); twIn.type = 'tel'; twIn.dir = 'ltr'; twIn.placeholder = 'بالصيغة الدولية، مثل 201000000000'; twIn.value = safeStorageGet(TB_TEACHER_WA_KEY) || '';
  const twRead = () => { const raw = twIn.value.trim(); if (!raw) return ''; const d = tbPhoneDigits(raw); if (!tbPhoneValid(d)) { showToast('رقم واتساب المعلم غير صالح. يُرجى كتابته بالصيغة الدولية، مثل 201000000000'); return undefined; } return d; };
  const stuNote = mk('div', 'font-size:12.5px;line-height:1.8;color:var(--muted)');
  stuNote.textContent = 'يجهّز زر «رابط الطالب» رسالة واتساب فيها رابط صفحة الطالب (واجبه وموعد تسميعه وألعاب). يكون الاسم الأول والواجب والموعد والنقاط ورقم واتساب المعلم (إن أدخلته) داخل الرابط نفسه، فيراها أي شخص يملك الرابط. والرابط لقطة ثابتة، فيُرجى إرسال رابط جديد بعد أي تغيير.';
  const privNote = mk('div', 'font-size:12.5px;line-height:1.8;color:var(--muted);margin-top:6px');
  privNote.textContent = 'يُحفظ بلد الطالب ولغته ورقم واتساب على جهازك فقط، ولا يُرسَل أيٌّ منها إلى أي جهة (ما عدا ما تضعه بنفسك في رابط الطالب). وتُرسَل رسالة التذكير من حسابك على واتساب بعد مراجعتك لها.';
  const res = await tbDialog({
    title: 'بيانات الطالب «' + name + '»', message: 'يُستخدم بلد الطالب لعرض موعد الحلقة بتوقيته، وتحدّد اللغةُ لغةَ رسالة التذكير.',
    nodes: [lab('بلد الطالب'), tzSel, lab('لغة الرسائل'), lgSel, lab('رقم واتساب (اختياري)'), ph, privNote, lab('واجب الطالب'), hwTa, lab('رسالة تظهر للطفل على لسان النجمة (اختياري)'), nmTa, lab('نيّات إضافية لليلة النجوم (لكل طلابك)'), niTa, lab('لوحة الشرف في رابط الطالب'), bdSel, lab('ألعاب «تحدّي الكبار» في رابط الطالب (أرسل له رابطًا جديدًا بعد التغيير)'), agSel, lab('موعد التسميع القادم'), nxIn, lab('رقم واتساب المعلم (اختياري، يصله ملخص الطالب)'), twIn, stuNote], cancel: null,
    buttons: [{ label: 'حفظ', value: () => {
      const phone = tbPhoneDigits(ph.value, tzSel.value);
      if (ph.value.trim() && !tbPhoneValid(phone)) { showToast('رقم واتساب غير صالح. يُرجى كتابته بالصيغة الدولية، مثل 447700900123'); return undefined; }
      const tw = twRead(); if (tw === undefined) return undefined;
      return { tz: tzSel.value, lang: lgSel.value, phone, hw: hwTa.value.trim(), nm: nmTa.value.trim(), ni: niTa.value, bd: bdSel.value, ag: agSel.value === '1' ? 1 : 0, next: nxIn.value, tw };
    } }, { label: 'رابط الطالب', cls: 'secondary', value: () => {
      const phone = tbPhoneDigits(ph.value, tzSel.value);
      if (ph.value.trim() && !tbPhoneValid(phone)) { showToast('رقم واتساب غير صالح. يُرجى كتابته بالصيغة الدولية، مثل 447700900123'); return undefined; }
      const tw = twRead(); if (tw === undefined) return undefined;
      return { tz: tzSel.value, lang: lgSel.value, phone, hw: hwTa.value.trim(), nm: nmTa.value.trim(), ni: niTa.value, bd: bdSel.value, ag: agSel.value === '1' ? 1 : 0, next: nxIn.value, act: 'link', tw };
    } }, { label: 'إلغاء', cls: 'secondary', value: null }]
  });
  if (!res) return;
  const act = res.act; delete res.act;
  safeStorageSet(TB_TEACHER_WA_KEY, res.tw || ''); delete res.tw;
  safeStorageSet('tb_intents', String(res.ni || '').split('\n').map(x => x.trim().slice(0, 40)).filter(Boolean).slice(0, 5).join('\n')); delete res.ni;
  safeStorageSet('tb_board', res.bd === '0' ? '0' : '1'); delete res.bd;
  setStudentSubscriptionDetails(name, res, true);
  showToast('تم حفظ بيانات «' + name + '»');
  if (act === 'link') shareStudentLink(name);
}
/* v128: رابط ركن الطالب — لقطة صغيرة داخل الرابط نفسه، بدون أي سيرفر */
function tbB64url(obj) {
  const bytes = new TextEncoder().encode(JSON.stringify(obj)); let bin = '';
  bytes.forEach(b => bin += String.fromCharCode(b));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
const TB_TEACHER_WA_KEY = 'quran_platform_teacher_wa_v1';
/* v148: حديقة الحفظ — نحسبها من صفوف «تسميع اليوم» (السورة + حالة «سمّع» + الإتقان) ونضعها في رابط الطالب */
function tbArNorm(s) { return String(s || '').replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي'); }
/* v174: اقتراح عدد الأجزاء المنجزة من حديقة الحفظ (تقريبي: صفحات السور المُسمَّعة بإتقان ÷ ٢٠) */
const TB_SURAH_START = [1,2,50,77,106,128,151,177,187,208,221,235,249,255,262,267,282,293,305,312,322,332,342,350,359,367,377,385,396,404,411,415,418,428,434,440,446,453,458,467,477,483,489,496,499,502,507,511,515,518,520,523,526,528,531,534,537,542,545,549,551,553,554,556,558,560,562,564,566,568,570,572,574,575,577,578,580,582,583,585,586,587,587,589,590,591,591,592,593,594,595,595,596,596,597,597,598,598,599,599,600,600,601,601,601,602,602,603,603,603,604,604,604,604];
function tbJuzSuggest(name) {
  let g = []; try { g = tbGardenFor(name); } catch (e) {}
  const S = TB_SURAH_START; let pages = 0, cnt = 0;
  g.forEach(x => { if (x[1] < 2) return; const i = x[0] - 1; if (!S[i]) return; const nx = i + 1 < S.length ? S[i + 1] : 605; pages += Math.max(0.5, nx - S[i]); cnt++; });
  return { juz: Math.min(30, Math.floor(pages / 20)), surahs: cnt };
}
function tbGardenFor(name) {
  const key = studentKey(name), AR = '\\u0621-\\u064A', map = new Map();
  const pats = ALL_114_SURAHS.map(x => {
    const nm = tbArNorm(x[1]);
    return [x[0], nm.length < 2 ? new RegExp('سوره\\s+' + nm + '(?![' + AR + '])') : new RegExp('(?:^|[^' + AR + '])و?(?:' + nm + '|سوره\\s+' + nm.replace(/^ال/, '') + ')(?![' + AR + '])')];
  });
  readRows('plan').forEach(r => {
    if (studentKey(r[0]) !== key || r[4] !== RECITE_STATES[0] || String(r[2] || '').includes('متن')) return;
    const m = String(r[1] || '').match(/^(\d{4})-(\d{2})-(\d{2})$/); if (!m) return;
    const day = Date.UTC(+m[1], +m[2] - 1, +m[3]) / 86400000, txt = tbArNorm(r[3]);
    const review = r[2] === MATERIAL_KINDS[1] || r[2] === MATERIAL_KINDS[2], good = r[5] === MASTERY_LEVELS[0] || Number(r[6]) >= 4;
    pats.forEach(p => {
      if (!p[1].test(txt)) return;
      const o = map.get(p[0]) || { n: p[0], c: 0, ok: false, rev: false, last: 0 };
      o.c++; o.ok = o.ok || good; o.rev = o.rev || review; o.last = Math.max(o.last, day); map.set(p[0], o);
    });
  });
  return [...map.values()].sort((a, b) => b.last - a.last).slice(0, 40).map(o => [o.n, o.ok ? ((o.rev || o.c >= 3) ? 3 : 2) : (o.c >= 2 ? 1 : 0), o.last]);
}

/* v155: لوحة الشرف الأسبوعية داخل رابط الطالب (لقطة وقت إنشاء الرابط، بالأسماء الأولى وأعلى ٥ فقط) */
function tbBoardFor(name) {
  let stu; try { stu = pxCompute(); } catch (e) { return null; }
  const w = pxWeek(0), me = studentKey(name);
  const rows = [...stu.entries()].map(([k, s]) => { const ev = s.ev.filter(e => e.d >= w.s && e.d <= w.e); return { k, n: s.name, net: ev.reduce((a, e) => a + e.p, 0), ev: ev.length }; }).filter(r => r.ev).sort((a, b) => b.net - a.net);
  if (!rows.length) return null;
  const fn = n => normalizeStudentName(n).split(' ')[0], cnt = {}; rows.forEach(r => { const f = fn(r.n); cnt[f] = (cnt[f] || 0) + 1; });
  const lab = r => { const f = fn(r.n); if (cnt[f] > 1) { const p = normalizeStudentName(r.n).split(' ')[1]; return f + (p ? ' ' + p[0] + '.' : ''); } return f; };
  const idx = rows.findIndex(r => r.k === me), b = { r: rows.filter(r => r.net > 0).slice(0, 5).map(r => { let l = null; try { const p = getStudentProfile(r.n); l = window.TBK && TBK.look(r.n, p.av, p.co); } catch (e) {} return l ? [lab(r), r.net, l.av, l.co] : [lab(r), r.net]; }), c: rows.length };
  if (idx >= 0) { b.me = idx + 1; b.mn = rows[idx].net; if (idx > 0 && rows[idx - 1].net - rows[idx].net > 0) b.nx = [lab(rows[idx - 1]), rows[idx - 1].net - rows[idx].net]; }
  return b;
}
function buildStudentLink(name) {
  const pr = getStudentProfile(name);
  let bal = null; try { const s = pxCompute().get(studentKey(name)); if (s) bal = s.balance; } catch (e) {}
  const d = { n: normalizeStudentName(name).split(' ')[0], i: tbStuId(name), h: pr.hw || '', m: (pr.nm || '').slice(0, 140), k: pr.ns > 0 ? Math.min(63, pr.ns) : undefined, t: (safeStorageGet('tb_intents') || '').split('\n').filter(Boolean).slice(0, 5), u: new Date().toLocaleDateString('ar-EG', { day: 'numeric', month: 'long' }) };
  if (pr.next) { const t = new Date(pr.next); if (!isNaN(t)) d.a = t.toISOString(); }
  if (bal != null) d.p = bal;
  d.s = getTodayISO();
  try { Object.assign(d, tbkPayload(name)); } catch (e) {}
  if (pr.ag) d.ag = 1;
  try { d.g = tbGardenFor(name); } catch (e) {}
  if (safeStorageGet('tb_board') !== '0') { try { const bd = tbBoardFor(name); if (bd && bd.r.length) d.b = bd; } catch (e) {} try { const zb = tbBlzBoardFor(name); if (zb) d.z = zb; } catch (e) {} }
  const tw = safeStorageGet(TB_TEACHER_WA_KEY) || ''; if (tw) d.w = tw;
  try { const L = ptLoc(); if (L && isFinite(L.lat) && isFinite(L.lng)) d.x = [Math.round(L.lat * 10) / 10, Math.round(L.lng * 10) / 10]; } catch (e) {}
  return location.href.split('#')[0].split('?')[0].replace(/[^\/]*$/, '') + 'student.html#d=' + tbB64url(d);
}
async function shareStudentLink(name) {
  const pr = getStudentProfile(name), link = buildStudentLink(name);
  const first = normalizeStudentName(name).split(' ')[0];
  const text = 'السلام عليكم ورحمة الله وبركاته يا ' + first + '، هذا رابط ركنك في تِبيان، وفيه واجبك وموعد تسميعك القادم وحديقة حفظك وألعاب مفيدة:\n' + link;
  try { await navigator.clipboard.writeText(link); } catch (e) {}
  const num = tbPhoneDigits(pr.phone, pr.tz);
  if (!tbPhoneValid(num)) showToast('لا يوجد رقم واتساب صالح لهذا الطالب. اختر جهة الاتصال من واتساب.');
  window.open('https://wa.me/' + (tbPhoneValid(num) ? num : '') + '?text=' + encodeURIComponent(text), '_blank', 'noopener');
}

/* ===== v119 — المرحلة ١: دليل أسلوب النصوص (فصحى مبسّطة مهذّبة) =====
   ١) صيغة «يُرجى / يمكنك / نسأل الله» بدل الأوامر المباشرة والعامية.
   ٢) مصطلحات ثابتة: طالب، حلقة، تسميع، ولي الأمر.
   ٣) فئات الطلاب: «ناطقون بالعربية» / «ناطقون بغيرها» / «الفئتان معًا».
   ٤) أي نص جديد يُكتب بهذا الأسلوب.
   ٥) (v120) لا إيموجي في الرسائل والإشعارات والعناوين؛ الأيقونات للأزرار فقط عبر طبقة SVG.
   ٧) (v121) أرقام الوقت تمر عبر arMinutes() لضبط المفرد والمثنى والجمع.
   ٦) (v120) الرمز 👥 المخزَّن داخل ملاحظة الموعد علامة بيانات (مجموعة) ولا يُحذف. */
const TB_REMIND_TPL_KEY = 'quran_platform_remind_tpl_v1';
const TB_REMIND_DEFAULT = {
  ar: {
    lesson: 'السلام عليكم ورحمة الله وبركاته، {name}\nنذكّركم بموعد حلقة القرآن يوم {day} {time}{zone}.\nيسعدنا لقاؤكم، وجزاكم الله خيرًا.',
    absent: 'السلام عليكم ورحمة الله وبركاته، {name}\nافتقدناكم اليوم في حلقة القرآن، نسأل الله أن يكون المانع خيرًا.\nيسعدنا تواصلكم متى تيسّر لتحديد موعد بديل.'
  },
  en: {
    lesson: 'Assalamu alaykum {name},\nThis is a kind reminder of your Quran lesson on {day} {time}{zone}.\nWe look forward to seeing you, in sha Allah.',
    absent: 'Assalamu alaykum {name},\nWe missed you at today’s Quran lesson, and we hope all is well.\nPlease let us know when it is convenient to arrange a make-up session.'
  }
};
function tbRemindStore() { try { return JSON.parse(safeStorageGet(TB_REMIND_TPL_KEY) || '{}') || {}; } catch (e) { return {}; } }
function tbRemindTpl(lang, kind) {
  const s = tbRemindStore();
  if (s[lang] && typeof s[lang][kind] === 'string' && s[lang][kind].trim()) return s[lang][kind];
  return TB_REMIND_DEFAULT[lang][kind];
}
function tbRemindTplSave(lang, kind, text) {
  const s = tbRemindStore(); s[lang] = s[lang] || {};
  if (text == null) delete s[lang][kind]; else s[lang][kind] = text;
  safeStorageSet(TB_REMIND_TPL_KEY, JSON.stringify(s));
}
function tbRemindFill(tpl, v) {
  return tpl.replace(/\{(name|day|time|zone)\}/g, (m, k) => v[k] || '')
    .replace(/[ \t]{2,}/g, ' ').replace(/ +([.،,])/g, '$1').replace(/[ \t]+\n/g, '\n');
}
async function tbTemplateEditor(lang, kind) {
  const t = document.createElement('textarea');
  t.rows = 7; t.style.cssText = 'width:100%;line-height:1.7'; t.dir = lang === 'en' ? 'ltr' : 'rtl';
  t.value = tbRemindTpl(lang, kind);
  const hint = document.createElement('div');
  hint.style.cssText = 'font-size:13px;line-height:1.8;opacity:.85';
  hint.textContent = 'يمكنك استخدام الرموز التالية وسيستبدلها التطبيق تلقائيًا: {name} اسم الطالب، {day} اليوم، {time} الموعد، {zone} بلد الطالب. يُحفظ التعديل ويُستخدم في جميع الرسائل بهذه اللغة.';
  const res = await tbDialog({
    title: 'صيغة الرسالة (' + (lang === 'en' ? 'الإنجليزية' : 'العربية') + ')', nodes: [t, hint], cancel: null,
    buttons: [
      { label: 'حفظ', value: () => { if (!t.value.trim()) { showToast('يُرجى كتابة نص الرسالة'); return undefined; } return { act: 'save', text: t.value }; } },
      { label: 'استعادة الصيغة الأصلية', cls: 'secondary', value: { act: 'reset' } },
      { label: 'إلغاء', cls: 'secondary', value: null }
    ]
  });
  if (!res) return;
  if (res.act === 'reset') { tbRemindTplSave(lang, kind, null); showToast('تمت استعادة الصيغة الأصلية'); }
  else { tbRemindTplSave(lang, kind, res.text); showToast('تم حفظ الصيغة'); }
}

async function studentReminderFlow(name, from, dayName) {
  const pr = getStudentProfile(name);
  const dateISO = tbDateForDayName(dayName);
  const loc = tbStudentTime(name, from, dateISO);
  const lang = pr.lang === 'en' ? 'en' : 'ar';
  const timeAr = loc ? loc.ar : (from ? formatTime12Ar(from) : '');
  const timeEn = loc ? loc.en : (from ? new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'UTC' }).format(new Date(Date.UTC(2000, 0, 1, +from.split(':')[0], +from.split(':')[1]))) : '');
  let vals;
  if (lang === 'en') {
    const dEn = loc ? loc.wdEn : new Intl.DateTimeFormat('en-US', { weekday: 'long', timeZone: tbDeviceTz() }).format(new Date(tbWallToInstant(dateISO, from || '12:00', tbDeviceTz())));
    vals = { name, day: dEn, time: timeEn ? 'at ' + timeEn : '', zone: loc ? ' (' + tbTzLabelEn(loc.tz) + ' time' + (loc.enTz ? ', ' + loc.enTz : '') + ')' : '' };
  } else {
    vals = { name, day: loc ? loc.wdAr : dayName, time: timeAr ? 'الساعة ' + timeAr : '', zone: loc ? ' بتوقيت ' + tbTzLabel(loc.tz) : '' };
  }
  const kindSel = document.createElement('select');
  kindSel.add(new Option('تذكير بموعد الحلقة', 'lesson')); kindSel.add(new Option('رسالة بعد الغياب', 'absent'));
  const ta = document.createElement('textarea');
  ta.rows = 6; ta.style.cssText = 'width:100%;line-height:1.7'; ta.dir = lang === 'en' ? 'ltr' : 'rtl';
  const build = () => { let t = tbRemindFill(tbRemindTpl(lang, kindSel.value), vals); if (kindSel.value === 'lesson' && pr.hw) t += '\n' + (lang === 'en' ? 'Homework: ' : 'الواجب المطلوب: ') + pr.hw; return t; };
  ta.value = build();
  kindSel.addEventListener('change', () => { ta.value = build(); });
  const edit = document.createElement('button');
  edit.type = 'button'; edit.className = 'secondary'; edit.textContent = 'تخصيص صيغة الرسالة';
  edit.addEventListener('click', async () => { await tbTemplateEditor(lang, kindSel.value); ta.value = build(); });
  const res = await tbDialog({
    title: 'رسالة إلى «' + name + '»', nodes: [kindSel, ta, edit], cancel: null,
    buttons: [{ label: 'فتح واتساب', value: () => ({ act: 'wa', text: ta.value }) }, { label: 'نسخ الرسالة', cls: 'secondary', value: () => ({ act: 'copy', text: ta.value }) }, { label: 'إلغاء', cls: 'secondary', value: null }]
  });
  if (!res) return;
  if (res.act === 'copy') {
    try { await navigator.clipboard.writeText(res.text); showToast('تم نسخ الرسالة'); } catch (e) { showToast('تعذّر النسخ، يُرجى نسخ الرسالة يدويًا'); }
    return;
  }
  const num = tbPhoneDigits(pr.phone, pr.tz);
  if (!tbPhoneValid(num)) showToast('لا يوجد رقم واتساب صالح لهذا الطالب. اختر جهة الاتصال من واتساب.');
  window.open('https://wa.me/' + (tbPhoneValid(num) ? num : '') + '?text=' + encodeURIComponent(res.text), '_blank', 'noopener');
}
function tbTzLabelEn(tz) { return String(tz || '').split('/').pop().replace(/_/g, ' '); }

/* الفئة الغالبة من طلاب المعلم: ناطقون بالعربية / ناطقون بغيرها / الفئتان معًا */
function tbAudience() { return safeStorageGet('quran_platform_audience_v1') || ''; }
function tbDefaultLang() { const a = tbAudience(); return a === 'non' ? 'en' : a === 'ar' ? 'ar' : ''; }
async function askAudienceOnce() {
  if (tbAudience()) return;
  const ch = await tbDialog({
    title: 'لتهيئة التطبيق بما يناسبك', message: 'يُرجى اختيار الفئة الغالبة من طلابك، لنضبط لغة الرسائل الافتراضية وعرض مواعيد الحصص بتوقيت الطالب.\nيمكنك تغيير اختيارك لاحقًا من تبويب «الطلاب»، أو تخطي هذه الخطوة الآن.',
    cancel: 'skip',
    buttons: [{ label: 'طلاب ناطقون بالعربية', value: 'ar' }, { label: 'طلاب ناطقون بغيرها', value: 'non' }, { label: 'الفئتان معًا', value: 'both' }, { label: 'تخطي', cls: 'secondary', value: 'skip' }]
  });
  safeStorageSet('quran_platform_audience_v1', ch || 'skip');
  try { refreshAllViews(); } catch (e) {}
}
(function audienceBoot() {
  let tries = 0;
  const t = setInterval(() => {
    tries++;
    if (tbAudience() || tries > 4) { clearInterval(t); return; }
    if (!allStudentNames().length) { clearInterval(t); return; }
    if (document.getElementById('tbTour') || document.querySelector('.tb-upd-open')) return;
    clearInterval(t); askAudienceOnce();
  }, 4000);
})();

let showDonePlan = false;
function updateDoneToggle() {
  const b = document.getElementById('btnToggleDonePlan');
  if (!b) return;
  const n = [...getTable('plan').tBodies[0].rows].filter(tr => { const c = getRowControls(tr); return c[4]?.value === 'سمّع' && c[1]?.value === getTodayISO(); }).length;
  b.textContent = showDonePlan ? '🙈 إخفاء من سمّعوا' : '👁 من سمّعوا (' + n + ')';
}

/* ===== v118: إضافة طلاب التسميع تلقائيًا ===== */
function autoPlanKey() { return 'quran_platform_autoplan_removed_v1'; }
function readAutoPlanRemoved() {
  try { const o = JSON.parse(safeStorageGet(autoPlanKey()) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; }
}
function markAutoPlanRemoved(name, date) {
  const d = date || getTodayISO();
  const o = readAutoPlanRemoved();
  const out = {}; out[d] = o[d] || [];
  const k = studentKey(name);
  if (!out[d].includes(k)) out[d].push(k);
  safeStorageSet(autoPlanKey(), JSON.stringify(out));
}
function autoPullPlanToday() {
  const today = getTodayISO();
  const todayDay = getArabicDayName(today);
  const inactive = ['ملغي', 'مؤجّل', 'غائب'];
  const names = new Map();
  readRows('appt').forEach(r => {
    const n = normalizeStudentName(r[0]);
    if (n && r[4] === today && !inactive.includes(r[7])) names.set(studentKey(n), n);
  });
  const wk = readWeeklyScheduleMap();
  Object.values(wk).forEach(it => {
    const n = it && normalizeStudentName(it.name);
    if (n && Array.isArray(it.days) && it.days.includes(todayDay)) names.set(studentKey(n), n);
  });
  if (!names.size) return 0;
  const have = new Set(readRows('plan').filter(r => r[1] === today).map(r => studentKey(r[0])).filter(Boolean));
  const removed = new Set(readAutoPlanRemoved()[today] || []);
  const hiddenKeys = new Set(readHiddenRosterNames());
  let added = 0;
  tbBatch(() => names.forEach((n, k) => {
    if (have.has(k) || removed.has(k) || hiddenKeys.has(k)) return;
    addRow('plan', [n, today, 'أساسي', '', '', '', '', '', getStudentAbsenceCount(n), ''], false);
    added++;
  }));
  if (added) {
    [...getTable('plan').tBodies[0].rows].forEach(tr => {
      const c = getRowControls(tr);
      if (isBlankPlanRow(tr)) tr.remove();
    });
    saveData('plan');
    filterRows('plan');
  }
  return added;
}

/* ===== v118: نظام المجموعات ===== */
function groupsKey() { return 'quran_platform_circles_v1'; }
/* مجموعات الحلقة (v109-v118 كانت بتتخزن بالغلط في مفتاح مجموعات النقاط) — ننقلها لمفتاحها وندي النقاط مجموعاتها */
function migrateGroupsKey() {
  try {
    const old = JSON.parse(safeStorageGet('quran_platform_groups_v1') || '[]');
    if (!Array.isArray(old)) return;
    const mine = old.filter(g => g && g.dayTimes !== undefined && g.goal === undefined);
    if (!mine.length) return;
    const cur = readGroups();
    mine.forEach(g => { if (!cur.some(x => x.id === g.id)) cur.push(g); });
    safeStorageSet(groupsKey(), JSON.stringify(cur));
    safeStorageSet('quran_platform_groups_v1', JSON.stringify(old.filter(g => !mine.includes(g))));
  } catch (e) {}
}
function readGroups() {
  try { const a = JSON.parse(safeStorageGet(groupsKey()) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
}
function writeGroups(list) { safeStorageSet(groupsKey(), JSON.stringify(list)); }
function splitCombinedNames(str) {
  return [...new Set(String(str || '').split(/[،,]/).map(normalizeStudentName).filter(Boolean))];
}
function hasCombinedName(n) { return splitCombinedNames(n).length > 1; }
function pickerStudentNames() {
  const hid = new Set(readHiddenRosterNames());
  return allStudentNames().filter(n => n && !hasCombinedName(n) && !hid.has(studentKey(n)));
}
function ensureRosterStudent(name, props) {
  const clean = normalizeStudentName(name);
  if (!clean) return;
  const list = readRosterStudents();
  if (!list.some(i => studentKey(i.name) === studentKey(clean))) {
    list.push({ name: clean, mode: '', startDate: '', paid: 'لم يدفع', paidMonth: getDefaultSubscriptionMonth(), paidDate: '', paidConfirmed: false, ...(props || {}) });
    writeRosterStudents(list);
  }
  unhideRosterStudent(clean);
}
function isInGroup(g, name) { return (g.members || []).some(m => studentKey(m) === studentKey(name)); }

function applyGroupScheduleToMember(g, name) {
  const days = Array.isArray(g.days) ? g.days : [];
  const mapObj = readWeeklyScheduleMap();
  const key = studentKey(name);
  const cur = mapObj[key] || { name: normalizeStudentName(name), days: [] };
  const groups = { ...(cur.groups || {}) };
  const dayTimes = { ...(cur.dayTimes || {}) };
  let myDays = Array.isArray(cur.days) ? [...cur.days] : [];
  Object.keys(groups).forEach(d => { if (groups[d] === g.id && !days.includes(d)) { delete groups[d]; delete dayTimes[d]; myDays = myDays.filter(x => x !== d); } });
  days.forEach(d => {
    const sl = (g.dayTimes && g.dayTimes[d]) || {};
    groups[d] = g.id;
    dayTimes[d] = { from: sl.from || '', to: sl.to || '' };
    if (!myDays.includes(d)) myDays.push(d);
  });
  myDays = DAYS.filter(d => myDays.includes(d));
  const first = myDays[0];
  const fs = first ? (dayTimes[first] || {}) : {};
  mapObj[key] = { ...cur, name: normalizeStudentName(name), days: myDays, dayTimes, groups, time: fs.from || cur.time || '', endTime: fs.to || cur.endTime || '', confirmed: false };
  writeWeeklyScheduleMap(mapObj);
  if (myDays.length) confirmStudentWeeklySlot(name, fs.from || '', fs.to || '');
}
function unlinkMemberFromGroup(g, name, dropSchedule) {
  const mapObj = readWeeklyScheduleMap();
  const key = studentKey(name);
  const cur = mapObj[key];
  if (!cur) return;
  const groups = { ...(cur.groups || {}) };
  let days = Array.isArray(cur.days) ? [...cur.days] : [];
  const dayTimes = { ...(cur.dayTimes || {}) };
  Object.keys(groups).forEach(d => {
    if (groups[d] !== g.id) return;
    delete groups[d];
    if (dropSchedule) { delete dayTimes[d]; days = days.filter(x => x !== d); }
  });
  mapObj[key] = { ...cur, groups, days, dayTimes };
  writeWeeklyScheduleMap(mapObj);
}
function registerGroupMembers(gid, names, day, slot) {
  const list = readGroups();
  let g = list.find(x => x.id === gid);
  if (!g) { g = { id: gid, name: names.join(' + '), members: [], days: [], dayTimes: {} }; list.push(g); }
  names.forEach(n => { if (!isInGroup(g, n)) g.members.push(n); });
  if (day && !g.days.includes(day)) g.days.push(day);
  if (day && slot) g.dayTimes[day] = { from: slot.from, to: slot.to };
  writeGroups(list);
}
function removeStudentFromAllGroups(name) {
  const list = readGroups();
  let changed = false;
  list.forEach(g => { if (isInGroup(g, name)) { g.members = g.members.filter(m => studentKey(m) !== studentKey(name)); unlinkMemberFromGroup(g, name, false); changed = true; } });
  if (changed) writeGroups(list.filter(g => g.members.length));
}

async function pickStudents(o) {
  const pool = [...o.pool];
  const picked = new Set();
  const search = document.createElement('input');
  search.type = 'search';
  search.placeholder = 'ابحث باسم الطالب...';
  const hint = document.createElement('div');
  hint.style.cssText = 'color:var(--muted);font-size:13px;min-height:18px';
  const box = document.createElement('div');
  box.style.cssText = 'display:flex;flex-direction:column;gap:6px;max-height:38vh;overflow:auto';
  const nodes = [search];
  if (o.groupChips && o.groupChips.length) {
    const chips = document.createElement('div');
    chips.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px';
    o.groupChips.forEach(g => {
      const mem = g.members.filter(m => pool.some(n => studentKey(n) === studentKey(m)));
      if (!mem.length) return;
      const c = document.createElement('button');
      c.type = 'button'; c.className = 'secondary';
      c.textContent = '👥 ' + g.name + ' (' + mem.length + ')';
      c.addEventListener('click', () => { const all = mem.every(m => picked.has(m)); mem.forEach(m => all ? picked.delete(m) : picked.add(m)); render(); });
      chips.appendChild(c);
    });
    if (chips.children.length) nodes.push(chips);
  }
  nodes.push(hint, box);
  let okBtn = null;
  const refreshBtn = () => {
    if (!okBtn) return;
    okBtn.textContent = picked.size ? (o.okLabel || 'إضافة') + ' (' + picked.size + ')' : (o.okLabel || 'إضافة');
    okBtn.disabled = !picked.size;
    okBtn.style.opacity = picked.size ? '1' : '.5';
    hint.textContent = picked.size ? 'المختارين: ' + [...picked].join('، ') : 'اضغط على اسم الطالب لاختياره';
  };
  function render() {
    const q = studentKey(search.value);
    box.innerHTML = '';
    const list = pool.filter(n => !q || studentKey(n).includes(q));
    list.forEach(n => {
      const on = picked.has(n);
      const r = document.createElement('button');
      r.type = 'button';
      r.className = on ? '' : 'secondary';
      r.style.cssText = 'display:flex;justify-content:space-between;align-items:center;text-align:right;width:100%;padding:12px 14px';
      const t = document.createElement('span'); t.textContent = n;
      const m = document.createElement('span'); m.textContent = on ? '✓' : '';
      r.appendChild(t); r.appendChild(m);
      r.addEventListener('click', () => { if (picked.has(n)) picked.delete(n); else picked.add(n); render(); });
      box.appendChild(r);
    });
    const typed = splitCombinedNames(search.value);
    if (typed.length && !list.length) {
      const r = document.createElement('button');
      r.type = 'button'; r.className = 'secondary';
      r.style.cssText = 'text-align:right;width:100%;padding:12px 14px';
      r.textContent = '＋ إضافة «' + typed.join('، ') + '» كطالب جديد';
      r.addEventListener('click', () => { typed.forEach(n => { if (!pool.includes(n)) pool.unshift(n); picked.add(n); }); search.value = ''; render(); });
      box.appendChild(r);
    } else if (!list.length) {
      const e = document.createElement('div'); e.textContent = 'لا توجد نتيجة'; e.style.color = 'var(--muted)'; box.appendChild(e);
    }
    refreshBtn();
  }
  search.addEventListener('input', render);
  search.addEventListener('keydown', e => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const q = studentKey(search.value);
    const list = pool.filter(n => !q || studentKey(n).includes(q));
    if (list.length === 1) { picked.add(list[0]); search.value = ''; render(); }
  });
  const buttons = [{ label: o.okLabel || 'إضافة', value: () => picked.size ? { names: [...picked] } : undefined }];
  if (o.allowBlank) buttons.push({ label: 'صف فارغ', cls: 'secondary', value: () => ({ names: [], blank: true }) });
  buttons.push({ label: 'إلغاء', cls: 'secondary', value: null });
  return tbDialog({
    title: o.title, nodes, cancel: null, buttons,
    onReady: (btns) => { okBtn = btns[0]; render(); setTimeout(() => search.focus(), 50); }
  });
}

async function openAddPlanPicker() {
  const today = getTodayISO();
  const have = new Set(readRows('plan').filter(r => r[1] === today).map(r => studentKey(r[0])).filter(Boolean));
  const pool = pickerStudentNames().filter(n => !have.has(studentKey(n)));
  if (!pool.length) { addRow('plan', [], true); return; }
  const res = await pickStudents({ title: 'مين هيسمّع؟', pool, allowBlank: true, groupChips: readGroups() });
  if (!res) return;
  if (res.blank) { addRow('plan', [], true); return; }
  tbBatch(() => res.names.forEach(n => { ensureRosterStudent(n); addRow('plan', [n, today, 'أساسي', '', '', '', '', '', getStudentAbsenceCount(n), ''], false); }));
  [...getTable('plan').tBodies[0].rows].forEach(tr => { if (isBlankPlanRow(tr)) tr.remove(); });
  saveData('plan'); filterRows('plan');
  showToast('تمت إضافة ' + res.names.length + ' طالب');
}

async function createGroupFlow() {
  const res = await pickStudents({ title: 'مجموعة جديدة — اختر الأعضاء', pool: pickerStudentNames(), okLabel: 'التالي' });
  if (!res || !res.names.length) return;
  const def = res.names.slice(0, 2).join(' + ') + (res.names.length > 2 ? ' …' : '');
  const nm = await tbDialog({ title: 'اسم المجموعة', input: 'text', cancel: null,
    onReady: (b, c, inp) => { inp.value = def; inp.select(); },
    buttons: [{ label: 'إنشاء', value: i => i.value }, { label: 'إلغاء', cls: 'secondary', value: null }] });
  if (nm === null) return;
  res.names.forEach(n => ensureRosterStudent(n));
  const list = readGroups();
  list.push({ id: 'g' + Date.now().toString(36), name: normalizeStudentName(nm) || def, members: res.names, days: [], dayTimes: {} });
  writeGroups(list);
  refreshAllViews();
  showToast('تم إنشاء المجموعة — حدّد موعدها من زر «موعد المجموعة»');
  return list[list.length - 1].id;
}
async function chooseGroupForSchedule() {
  const groups = readGroups();
  const buttons = groups.map(g => ({ label: '👥 ' + g.name + ' (' + g.members.length + ')', cls: 'secondary', value: g.id }));
  buttons.push({ label: '＋ مجموعة جديدة', value: 'new' });
  buttons.push({ label: 'إلغاء', cls: 'secondary', value: null });
  const ch = await tbDialog({ title: 'موعد مجموعة', message: groups.length ? 'اختر المجموعة التي تريد تحديد موعدها:' : 'لا توجد مجموعات بعد — أنشئ واحدة:', buttons, cancel: null });
  if (!ch) return;
  const gid = ch === 'new' ? await createGroupFlow() : ch;
  if (gid) groupScheduleFlow(gid);
}
async function addGroupMembersFlow(gid) {
  const g = readGroups().find(x => x.id === gid);
  if (!g) return;
  const res = await pickStudents({ title: 'إضافة أعضاء إلى «' + g.name + '»', pool: pickerStudentNames().filter(n => !isInGroup(g, n)) });
  if (!res || !res.names.length) return;
  const list = readGroups();
  const gg = list.find(x => x.id === gid);
  tbBatch(() => res.names.forEach(n => { ensureRosterStudent(n); gg.members.push(n); applyGroupScheduleToMember(gg, n); }));
  writeGroups(list);
  refreshAllViews();
  showToast('تمت إضافة ' + res.names.length + ' للمجموعة' + (gg.days.length ? ' بنفس موعدها' : ''));
}
async function removeGroupMemberFlow(gid, name) {
  const list = readGroups();
  const g = list.find(x => x.id === gid);
  if (!g) return;
  const hasSched = g.days && g.days.length;
  const choice = await tbDialog({
    title: 'إزالة «' + name + '» من «' + g.name + '»؟',
    message: hasSched ? 'يبقى سجلّه وحضوره وتسميعه القديم محفوظًا.' : 'يبقى سجلّه وحضوره وتسميعه القديم محفوظًا.',
    cancel: null,
    buttons: [
      { label: hasSched ? 'إزالة (يفضل بمواعيده)' : 'إزالة', value: 'keep' },
      ...(hasSched ? [{ label: 'إزالة ومواعيد المجموعة', cls: 'secondary', value: 'drop' }] : []),
      { label: 'إلغاء', cls: 'secondary', value: null }
    ]
  });
  if (!choice) return;
  unlinkMemberFromGroup(g, name, choice === 'drop');
  g.members = g.members.filter(m => studentKey(m) !== studentKey(name));
  writeGroups(list);
  refreshAllViews();
  showToast('تمت إزالة «' + name + '» من المجموعة');
}
async function renameGroupFlow(gid) {
  const list = readGroups();
  const g = list.find(x => x.id === gid);
  if (!g) return;
  const v = await tbDialog({ title: 'اسم المجموعة', input: 'text', cancel: null,
    onReady: (b, c, inp) => { inp.value = g.name; inp.select(); },
    buttons: [{ label: 'حفظ', value: i => i.value }, { label: 'إلغاء', cls: 'secondary', value: null }] });
  if (v === null) return;
  g.name = normalizeStudentName(v) || g.name;
  writeGroups(list); refreshAllViews();
}
async function deleteGroupFlow(gid) {
  const list = readGroups();
  const g = list.find(x => x.id === gid);
  if (!g) return;
  if (!(await tbConfirm('حذف المجموعة «' + g.name + '»؟ يبقى الطلاب موجودين بمواعيدهم وسجلاتهم.', 'حذف المجموعة'))) return;
  g.members.forEach(m => unlinkMemberFromGroup(g, m, false));
  writeGroups(list.filter(x => x.id !== gid));
  refreshAllViews();
  showToast('تم حذف المجموعة');
}
async function groupScheduleFlow(gid) {
  const list = readGroups();
  const g = list.find(x => x.id === gid);
  if (!g) return;
  const sel = new Set(g.days || []);
  const first = (g.days && g.days[0]) ? ((g.dayTimes || {})[g.days[0]] || {}) : {};
  const chips = document.createElement('div');
  chips.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px';
  const paint = () => { chips.querySelectorAll('button').forEach(b => { b.className = sel.has(b.dataset.d) ? '' : 'secondary'; }); };
  DAYS.forEach(d => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = d; b.dataset.d = d;
    b.addEventListener('click', () => { if (sel.has(d)) sel.delete(d); else sel.add(d); paint(); });
    chips.appendChild(b);
  });
  const row = document.createElement('div');
  row.style.cssText = 'display:flex;gap:8px;align-items:center';
  const tf = document.createElement('input'); tf.type = 'time'; tf.value = first.from || '';
  const tt = document.createElement('input'); tt.type = 'time'; tt.value = first.to || '';
  const l1 = document.createElement('span'); l1.textContent = 'من';
  const l2 = document.createElement('span'); l2.textContent = 'إلى';
  row.append(l1, tf, l2, tt);
  paint();
  const res = await tbDialog({
    title: 'موعد «' + g.name + '»', message: 'ستُطبَّق الأيام والوقت نفسهما على جميع الأعضاء، ولكل طالب حضوره وتسميعه.',
    nodes: [chips, row], cancel: null,
    buttons: [
      { label: 'حفظ', value: () => (sel.size && tf.value && tt.value && tt.value > tf.value) ? { days: DAYS.filter(d => sel.has(d)), from: tf.value, to: tt.value } : undefined },
      { label: 'إلغاء', cls: 'secondary', value: null }
    ]
  });
  if (!res) return;
  const dayTimes = {};
  res.days.forEach(d => { dayTimes[d] = { from: res.from, to: res.to }; });
  // تعارض مع طلاب خارج المجموعة
  const memberKeys = new Set(g.members.map(studentKey));
  const outside = [];
  g.members.forEach(m => findWeeklyConflicts(m, dayTimes).forEach(c => { if (!memberKeys.has(c.key) && !outside.some(o => o.key === c.key && o.day === c.day)) outside.push(c); }));
  if (outside.length) {
    const lines = ['موعد المجموعة يتعارض مع:'].concat(outside.map(c => '• يوم ' + c.day + ': «' + c.name + '» (' + fmtSlot(c.from, c.to) + ')'));
    const ch = await tbDialog({ title: 'تعارض في المواعيد', message: lines.join('\n'), cancel: 'edit',
      buttons: [{ label: 'احفظ رغم التعارض', value: 'keep' }, { label: 'تعديل الموعد', cls: 'secondary', value: 'edit' }] });
    if (ch !== 'keep') return;
  }
  const list2 = readGroups();
  const g2 = list2.find(x => x.id === gid);
  g2.days = res.days; g2.dayTimes = dayTimes;
  writeGroups(list2);
  tbBatch(() => g2.members.forEach(m => applyGroupScheduleToMember(g2, m)));
  refreshAllViews();
  showToast('تم تطبيق موعد المجموعة على ' + g2.members.length + ' طالب');
}

async function convertCombinedStudent(name) {
  const parts = splitCombinedNames(name);
  if (parts.length < 2) return;
  if (!(await tbConfirm('سيتحوّل «' + name + '» إلى ' + parts.length + ' طلاب منفصلين (' + parts.join('، ') + ') في مجموعة واحدة، ويكون لكل طالب تسميعه وحضوره وغيابه. وتبقى السجلات القديمة باسمها القديم. هل نكمل؟', 'حوّل لمجموعة'))) return;
  const key = studentKey(name);
  const roster = readRosterStudents();
  const old = roster.find(i => studentKey(i.name) === key) || {};
  writeRosterStudents(roster.filter(i => studentKey(i.name) !== key));
  const props = { mode: old.mode || '', startDate: old.startDate || '', paid: old.paid || 'لم يدفع', paidMonth: old.paidMonth || getDefaultSubscriptionMonth(), paidDate: old.paidDate || '', paidConfirmed: !!old.paidConfirmed };
  parts.forEach(pn => ensureRosterStudent(pn, props));
  const wk = readWeeklyScheduleMap();
  const cur = wk[key];
  const g = { id: 'g' + Date.now().toString(36), name: parts.join(' + '), members: parts, days: [], dayTimes: {} };
  if (cur && Array.isArray(cur.days)) {
    g.days = DAYS.filter(d => cur.days.includes(d));
    g.days.forEach(d => { const sl = getDaySlot(cur, d); g.dayTimes[d] = { from: sl.from, to: sl.to }; });
    delete wk[key];
    writeWeeklyScheduleMap(wk);
  }
  const groups = readGroups(); groups.push(g); writeGroups(groups);
  tbBatch(() => g.members.forEach(m => { if (g.days.length) applyGroupScheduleToMember(g, m); }));
  const today = getTodayISO();
  [['appt', 4, 7, ['تم', 'غائب']], ['plan', 1, 4, ['سمّع']]].forEach(([kind, di, si, doneVals]) => {
    const tb = getTable(kind).tBodies[0];
    [...tb.rows].forEach(tr => {
      const c = getRowControls(tr);
      if (normalizeStudentName(c[0]?.value) !== name) return;
      if ((c[di]?.value || '') < today || doneVals.includes(c[si]?.value)) return;
      const vals = c.map(x => x.value);
      tbBatch(() => parts.forEach(pn => { const v = [...vals]; v[0] = pn; addRow(kind, v, false); }));
      tr.remove();
    });
    saveData(kind);
  });
  refreshAllViews();
  showToast('تم التحويل إلى مجموعة من ' + parts.length + ' طلاب');
}

function renderGroupsBox() {
  const box = document.getElementById('groupsBox');
  if (!box) return;
  migrateGroupsKey();
  const groups = readGroups();
  const combined = [...new Set(readRosterStudents().map(i => normalizeStudentName(i.name)).concat(Object.values(readWeeklyScheduleMap()).map(i => normalizeStudentName(i && i.name))).filter(hasCombinedName))];
  box.innerHTML = '';
  const mk = (tag, css, txt) => { const e = document.createElement(tag); if (css) e.style.cssText = css; if (txt !== undefined) e.textContent = txt; return e; };
  const head = mk('div', 'display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px');
  head.appendChild(mk('strong', 'font-size:17px', '👥 المجموعات (' + groups.length + ')'));
  const nb = mk('button', '', '＋ مجموعة جديدة'); nb.type = 'button';
  nb.addEventListener('click', createGroupFlow);
  head.appendChild(nb);
  box.appendChild(head);
  {
    const aw = mk('div', 'display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px');
    aw.appendChild(mk('span', 'font-weight:700', 'الفئة الغالبة من طلابك:'));
    const as = document.createElement('select');
    [['', 'غير محددة'], ['ar', 'طلاب ناطقون بالعربية'], ['non', 'طلاب ناطقون بغيرها'], ['both', 'الفئتان معًا']].forEach(([v, l]) => as.add(new Option(l, v)));
    as.value = ['ar', 'non', 'both'].includes(tbAudience()) ? tbAudience() : '';
    as.addEventListener('change', () => { safeStorageSet('quran_platform_audience_v1', as.value || 'skip'); showToast('تم حفظ اختيارك'); });
    aw.appendChild(as); box.appendChild(aw);
  }
  combined.forEach(n => {
    const w = mk('div', 'border:1px dashed var(--border);border-radius:14px;padding:10px 12px;margin-bottom:8px;display:flex;flex-direction:column;gap:8px');
    w.appendChild(mk('div', 'line-height:1.7;font-weight:700', '«' + n + '» مسجّل كطالب واحد وهو أكثر من طالب.'));
    const b = mk('button', '', 'حوّله إلى مجموعة (لكل طالب سجلّه المستقل)'); b.type = 'button';
    b.addEventListener('click', () => convertCombinedStudent(n));
    w.appendChild(b); box.appendChild(w);
  });
  if (!groups.length && !combined.length) box.appendChild(mk('div', 'color:var(--muted);font-size:14px', 'لا توجد مجموعات بعد. أنشئ مجموعة وأضف إليها طلابًا، ولكل طالب فيها تسميعه وحضوره وغيابه.'));
  groups.forEach(g => {
    const card = mk('div', 'border:1px solid var(--border);border-radius:16px;padding:12px;margin-bottom:8px;display:flex;flex-direction:column;gap:10px;background:var(--surface)');
    const top = mk('div', 'display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap');
    top.appendChild(mk('strong', 'font-size:16px', g.name + ' · ' + g.members.length + ' طالب'));
    const acts = mk('div', 'display:flex;gap:6px');
    [['📅', 'موعد المجموعة', () => groupScheduleFlow(g.id)], ['✏️', 'تعديل الاسم', () => renameGroupFlow(g.id)], ['🗑', 'حذف المجموعة', () => deleteGroupFlow(g.id)]].forEach(([ic, t, fn]) => {
      const b = mk('button', 'padding:8px 12px', ic); b.type = 'button'; b.className = 'secondary'; b.title = t; b.setAttribute('aria-label', t); b.addEventListener('click', fn); acts.appendChild(b);
    });
    top.appendChild(acts); card.appendChild(top);
    const sched = (g.days || []).length ? DAYS.filter(d => g.days.includes(d)).map(d => d + ' ' + fmtSlot((g.dayTimes[d] || {}).from, (g.dayTimes[d] || {}).to)).join(' • ') : 'بدون موعد محدد';
    card.appendChild(mk('div', 'color:var(--muted);font-size:13px;line-height:1.7', sched));
    const chips = mk('div', 'display:flex;flex-wrap:wrap;gap:6px');
    g.members.forEach(m => {
      const c = mk('span', 'display:inline-flex;align-items:center;gap:6px;border:1px solid var(--border);border-radius:999px;padding:6px 10px;font-weight:700');
      c.appendChild(mk('span', '', m));
      const x = mk('button', 'padding:0 6px;min-width:0;line-height:1.4;border-radius:999px', '✕'); x.type = 'button'; x.className = 'secondary'; x.setAttribute('aria-label', 'إزالة ' + m);
      x.addEventListener('click', () => removeGroupMemberFlow(g.id, m));
      c.appendChild(x); chips.appendChild(c);
    });
    const add = mk('button', 'padding:6px 12px', '＋ عضو'); add.type = 'button'; add.className = 'secondary';
    add.addEventListener('click', () => addGroupMembersFlow(g.id));
    chips.appendChild(add);
    card.appendChild(chips);
    box.appendChild(card);
  });
}

function filterRows(kind) {
  const searchInp = document.getElementById(kind === 'appt' ? 'searchAppt' : 'searchPlan');
  const q = (searchInp?.value || '').trim().toLowerCase();
  const qf = quickFilter[kind];
  const table = getTable(kind);

  [...table.tBodies[0].rows].forEach(tr => {
    const controls = getRowControls(tr);
    let okQuick = true;
    if (qf && qf !== 'all') {
      if (kind === 'appt') {
        okQuick = (controls[7]?.value === qf);
      } else {
        if (qf === 'أساسي') {
          okQuick = (controls[2]?.value === 'أساسي' || controls[2]?.value === 'قرآن' || rowSearchText(tr).includes('أساسي:'));
        } else if (qf === 'ماضي قريب' || qf === 'ماضي بعيد' || qf === 'متن') {
          okQuick = (controls[2]?.value === qf || rowSearchText(tr).includes(`${qf}:`));
        }
      }
    }
    const okSearch = !q || rowSearchText(tr).includes(q);
    const hideDone = kind === 'plan' && !showDonePlan && controls[4]?.value === 'سمّع' && controls[1]?.value === getTodayISO() && !tr.dataset.keepOpen;
    tr.style.display = (okQuick && okSearch && !hideDone) ? '' : 'none';
  });

  updateCount(kind);
  if (kind === 'plan') updateDoneToggle();
}

function filterAttendanceTable() {
  const q = (document.getElementById('searchAtt')?.value || '').trim().toLowerCase();
  const qf = quickFilter.att;
  const tbody = document.getElementById('attTableBody');
  if (!tbody) return;

  const rows = [...tbody.rows];
  rows.forEach(tr => {
    if (tr.cells.length === 1 && tr.cells[0].colSpan > 1) {
      tr.style.display = '';
      return;
    }
    let okQuick = true;
    if (qf === 'سمّع') okQuick = (tr.dataset.recited === 'سمّع');
    else if (qf === 'لم يسمّع') okQuick = (tr.dataset.recited === 'لم يسمّع');
    else if (qf === 'غاب') okQuick = (tr.dataset.absent === 'غاب');

    const rowBlob = (tr.dataset.searchText || tr.innerText).toLowerCase();
    const okSearch = !q || rowBlob.includes(q);
    tr.style.display = (okQuick && okSearch) ? '' : 'none';
  });

  const dataRows = rows.filter(r => !(r.cells.length === 1 && r.cells[0].colSpan > 1));
  const visible = dataRows.filter(r => r.style.display !== 'none').length;
  const counterEl = document.getElementById('countAtt');
  if (counterEl) {
    counterEl.textContent = visible === dataRows.length
      ? `عدد الطلاب: ${dataRows.length}`
      : `المعروض: ${visible} من ${dataRows.length}`;
  }
}

function downloadBlob(blob, filename) {
  /* آيفون/ويب-أب: الرابط المباشر ممكن يفتح الملف مكان التطبيق ويعلّقه، فنستخدم قائمة المشاركة */
  try {
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (ios && navigator.canShare && navigator.share) {
      const f = new File([blob], filename, { type: blob.type || 'application/octet-stream' });
      if (navigator.canShare({ files: [f] })) { navigator.share({ files: [f] }).catch(() => {}); return; }
    }
  } catch (e) {}
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function toCSVString(rowsArray) {
  return '\ufeff' + rowsArray
    .map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','))
    .join('\r\n');
}

function exportCSV(kind) {
  const table = getTable(kind);
  const visibleRows = [
    table.tHead.rows[0],
    ...[...table.tBodies[0].rows].filter(tr => tr.style.display !== 'none')
  ];
  const rows = visibleRows.map(tr =>
    [...tr.cells].slice(0, -1).map(td => {
      const el = td.querySelector('input, select, textarea');
      return el ? el.value : td.innerText.trim();
    })
  );
  downloadBlob(
    new Blob([toCSVString(rows)], { type: 'text/csv;charset=utf-8;' }),
    kind === 'appt' ? 'مواعيد_التحفيظ.csv' : 'تسميع_اليوم_قرآن_متن.csv'
  );
  showToast('تم تصدير ملف CSV');
}

function exportConfirmedApptCSV() {
  const rows = [];
  getConfirmedWeeklyList().forEach(st => st.slots.forEach(sl => {
    rows.push([st.name, sl.day, sl.from ? formatTime12Ar(sl.from) : '', sl.to ? formatTime12Ar(sl.to) : '', 'مؤكد']);
  }));
  const headers = ['اسم الطالب', 'اليوم', 'من الساعة', 'إلى الساعة', 'الحالة'];
  downloadBlob(
    new Blob([toCSVString([headers, ...rows])], { type: 'text/csv;charset=utf-8;' }),
    'المواعيد_المؤكدة.csv'
  );
  showToast('تم تصدير المواعيد المؤكدة CSV');
}

function exportAttendanceCSV() {
  const table = document.getElementById('attTable');
  const visibleRows = [
    table.tHead.rows[0],
    ...[...table.tBodies[0].rows].filter(tr => tr.style.display !== 'none' && !(tr.cells.length === 1 && tr.cells[0].colSpan > 1))
  ];
  const rows = visibleRows.map(tr => [...tr.cells].map(td => td.innerText.trim()));
  downloadBlob(
    new Blob([toCSVString(rows)], { type: 'text/csv;charset=utf-8;' }),
    'الحضور_والغياب_والتسميع.csv'
  );
  showToast('تم تصدير جدول المتابعة CSV');
}

const LAST_BACKUP_KEY = 'quran_platform_last_backup_v1';
const DIRTY_KEY = 'quran_platform_dirty_v1';
const DIRTY_LIMIT = 15;
const DRIVE_FILE_KEY = 'quran_platform_drive_fileid_v1';
/* v122: لتفعيل رفع Google Drive ضع هنا Client ID (من Google Cloud Console). يبقى الخيار مخفيًا وهو فارغ. */
const DRIVE_CLIENT_ID = '';
const BACKUP_SKIP = [DIRTY_KEY, DRIVE_FILE_KEY, 'quran_platform_ui_lang_v1', 'quran_platform_water_pos_v1', 'quran_platform_last_water_alert_v1', 'quran_platform_water_count_v1', LAST_BACKUP_KEY, 'quran_platform_theme_v1', 'quran_platform_pin_v1', 'quran_platform_ptcache_v1', 'quran_platform_ptcache_v2'];
/* v251: مفاتيح بيانات المعلم ببادئة مختلفة، لازم تدخل في النسخة الاحتياطية وإلا تضيع عند الاستعادة على جهاز جديد */
const BACKUP_EXTRA = ['tb_intents', 'tb_tk_local', 'tb_board', 'tb_hj_off', 'tb_pay_remind_day', 'tbk_gender'];

function collectAppStorage() {
  const out = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && (k.startsWith('quran_platform_') || BACKUP_EXTRA.includes(k))) out[k] = localStorage.getItem(k);
    }
  } catch (e) {
    Object.keys(memoryStore).forEach(k => { if (k.startsWith('quran_platform_') || BACKUP_EXTRA.includes(k)) out[k] = memoryStore[k]; });
  }
  BACKUP_SKIP.forEach(k => delete out[k]);
  return out;
}

function backupHasData() {
  return readRows('appt').some(r => r[0]) || readRows('plan').some(r => r[0]) || readRosterStudents().length > 0;
}
function backupState() {
  const last = Number(safeStorageGet(LAST_BACKUP_KEY) || 0);
  const dirty = Number(safeStorageGet(DIRTY_KEY) || 0);
  const hasData = backupHasData();
  const old = !last || Date.now() - last > 7 * 86400000;
  return { last, dirty, hasData, due: hasData && (old || dirty >= DIRTY_LIMIT) };
}
function backupStatusText(st) {
  if (!st.last) return 'لم تحفظ نسخة احتياطية بعد. البيانات محفوظة على هذا الجهاز فقط.';
  const d = new Date(st.last).toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' });
  const tail = st.dirty >= DIRTY_LIMIT ? ' — توجد بيانات جديدة لم تُحفظ بعد.' : (Date.now() - st.last > 7 * 86400000 ? ' — مرّ أكثر من أسبوع.' : '');
  return 'آخر نسخة احتياطية: ' + d + tail;
}
function updateBackupNudge() {
  const st = backupState();
  document.querySelector('.seg-tab[data-tab="backupTools"]')?.classList.toggle('nudge', st.due);
  const txt = backupStatusText(st);
  const info = document.getElementById('backupLastInfo');
  if (info) { info.textContent = st.hasData ? txt : ''; info.style.color = st.due ? 'var(--warn)' : 'var(--muted)'; }
  const card = document.getElementById('hmBackup');
  if (card) {
    card.hidden = !st.hasData;
    card.classList.toggle('due', st.due);
    const t = document.getElementById('hmBackupTxt'); if (t) t.textContent = txt;
  }
}
function tbOnDirtyLimit() {
  try { if (backupHasData()) showActionPill('احفظ نسخة احتياطية الآن', backupQuick, 12000); } catch (e) {}
}

function buildBackupFile() {
  const payload = {
    format: 'quran-platform-backup',
    app: 'Tibyan',
    owner: 'Moamen Hasib',
    copyright: '© 2026 Moamen Hasib — All Rights Reserved',
    version: 12,
    exportedAt: new Date().toISOString(),
    appointments: readRows('appt'),
    recitationPlan: readRows('plan'),
    storage: collectAppStorage()
  };
  return {
    blob: new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' }),
    name: 'نسخة_احتياطية_التحفيظ_' + getTodayISO() + '.json'
  };
}
function markBackupDone(msg) {
  safeStorageSet(LAST_BACKUP_KEY, String(Date.now()));
  try { window.localStorage.setItem(DIRTY_KEY, '0'); } catch (e) {}
  updateBackupNudge();
  showToast(msg);
}

/* ===== Google Drive (صلاحية drive.file: يرى التطبيق ملفه فقط) ===== */
let driveToken = null, driveTokenExp = 0;
function driveLinked() { return !!DRIVE_CLIENT_ID && !!safeStorageGet(DRIVE_FILE_KEY); }
function loadGsi() {
  return new Promise((res, rej) => {
    if (window.google && google.accounts && google.accounts.oauth2) return res();
    const sc = document.createElement('script');
    sc.src = 'https://accounts.google.com/gsi/client'; sc.async = true;
    sc.onload = () => res(); sc.onerror = () => rej(new Error('offline'));
    document.head.appendChild(sc);
  });
}
function driveGetToken() {
  if (driveToken && Date.now() < driveTokenExp - 60000) return Promise.resolve(driveToken);
  return loadGsi().then(() => new Promise((res, rej) => {
    const tc = google.accounts.oauth2.initTokenClient({
      client_id: DRIVE_CLIENT_ID,
      scope: 'https://www.googleapis.com/auth/drive.file',
      callback: r => {
        if (r && r.access_token) { driveToken = r.access_token; driveTokenExp = Date.now() + (Number(r.expires_in) || 3600) * 1000; res(driveToken); }
        else rej(new Error((r && r.error) || 'denied'));
      },
      error_callback: e => rej(new Error((e && e.type) || 'popup'))
    });
    tc.requestAccessToken({ prompt: driveLinked() ? '' : 'consent' });
  }));
}
async function driveUpload(f) {
  const token = await driveGetToken();
  const send = id => {
    const fd = new FormData();
    fd.append('metadata', new Blob([JSON.stringify(id ? {} : { name: 'تبيان_نسخة_احتياطية.json', mimeType: 'application/json' })], { type: 'application/json' }));
    fd.append('file', f.blob);
    const url = 'https://www.googleapis.com/upload/drive/v3/files' + (id ? '/' + encodeURIComponent(id) : '') + '?uploadType=multipart&fields=id';
    return fetch(url, { method: id ? 'PATCH' : 'POST', headers: { Authorization: 'Bearer ' + token }, body: fd, signal: (typeof AbortSignal !== 'undefined' && AbortSignal.timeout) ? AbortSignal.timeout(60000) : undefined });
  };
  const oldId = safeStorageGet(DRIVE_FILE_KEY);
  let r = await send(oldId || '');
  if (!r.ok && oldId && r.status === 404) r = await send('');
  if (r.status === 401) driveToken = null;
  if (!r.ok) throw new Error('drive ' + r.status);
  const j = await r.json();
  if (j && j.id) safeStorageSet(DRIVE_FILE_KEY, j.id);
}
async function backupToDrive() {
  try {
    await driveUpload(buildBackupFile());
    markBackupDone('تم حفظ النسخة على Google Drive');
  } catch (e) {
    showToast('تعذّر الرفع على Drive. تأكد من الإنترنت أو اختر المشاركة أو التنزيل');
  }
}
function backupQuick() { return driveLinked() ? backupToDrive() : exportBackup(); }

async function exportBackup() {
  const f = buildBackupFile();
  let file = null, canShare = false;
  try {
    file = new File([f.blob], f.name, { type: 'application/json' });
    canShare = !!(navigator.canShare && navigator.share && navigator.canShare({ files: [file] }));
  } catch (e) {}
  const doDownload = () => { downloadBlob(f.blob, f.name); markBackupDone('تم تحميل نسخة كاملة (مواعيد، تسميع، طلاب، اشتراكات، غياب، حصن المسلم)'); };
  if (!canShare && !DRIVE_CLIENT_ID) { doDownload(); return; }
  const btns = [];
  if (canShare) btns.push({ label: 'مشاركة (Drive أو واتساب أو الإيميل)', value: 'share' });
  if (DRIVE_CLIENT_ID) btns.push({ label: driveLinked() ? 'رفع على Google Drive' : 'ربط Google Drive ورفع النسخة', value: 'drive' });
  btns.push({ label: 'تنزيل على الجهاز', cls: 'secondary', value: 'download' });
  btns.push({ label: 'إلغاء', cls: 'secondary', value: null });
  const pick = await tbDialog({ title: 'حفظ نسخة احتياطية', message: 'اختر مكان حفظ النسخة. يُفضَّل حفظها خارج هذا الجهاز.', buttons: btns, cancel: null });
  if (pick === 'share') {
    try { await navigator.share({ files: [file], title: 'نسخة احتياطية - تبيان' }); markBackupDone('تمت مشاركة النسخة الاحتياطية'); }
    catch (e) { if (!(e && e.name === 'AbortError')) showToast('تعذّرت المشاركة، جرّب التنزيل على الجهاز'); }
  } else if (pick === 'drive') { await backupToDrive(); }
  else if (pick === 'download') { doDownload(); }
}

function importBackup(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async () => {
    try {
      const parsed = JSON.parse(reader.result);
      if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.appointments)) throw new Error('invalid');
      if (!(await tbConfirm('سيتم استبدال كل البيانات الحالية بمحتوى النسخة الاحتياطية. هل تريد المتابعة؟', 'استبدال'))) { event.target.value = ''; return; }
      if (parsed.storage && typeof parsed.storage === 'object') {
        Object.keys(collectAppStorage()).forEach(k => {
/* نسخة قديمة ما فيهاش المفاتيح الإضافية: ما نمسحش الموجود عندك */
if (BACKUP_EXTRA.includes(k) && !(k in parsed.storage)) return;
try { localStorage.removeItem(k); } catch (e) { delete memoryStore[k]; }
});
        Object.entries(parsed.storage).forEach(([k, v]) => {
          if ((k.startsWith('quran_platform_') || BACKUP_EXTRA.includes(k)) && !BACKUP_SKIP.includes(k) && typeof v === 'string') safeStorageSet(k, v);
        });
      } else {
        const planArr = (parsed.recitationPlan || []).map(r =>
          (Array.isArray(r) && r.length >= 11 && ATTEND_STATES.includes(r[8])) ? [...r.slice(0, 8), r[9], r[10]] : r);
        safeStorageSet(storageKey('appt'), JSON.stringify(parsed.appointments));
        safeStorageSet(storageKey('plan'), JSON.stringify(planArr));
      }
      migrateGroupsKey();
      loadKind('appt');
      loadKind('plan');
      try { window.localStorage.setItem(DIRTY_KEY, '0'); } catch (e) {}
      document.getElementById('actionPill')?.remove();
      refreshAllViews();
      showToast('تمت استعادة النسخة الاحتياطية');
    } catch (err) {
      showToast('الملف غير صالح للاستعادة');
    }
    event.target.value = '';
  };
  reader.onerror = () => { showToast('تعذّر قراءة الملف'); event.target.value = ''; };
  reader.readAsText(file, 'UTF-8');
}

function loadKind(kind) {
  let rows = [];
  try {
    const raw = safeStorageGet(storageKey(kind));
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) rows = parsed;
    }
  } catch (e) {
    rows = [];
  }

  const tbody = getTable(kind).tBodies[0];
  tbody.innerHTML = '';

  if (rows.length > 0) {
    rows.forEach(r => addRow(kind, Array.isArray(r) ? r : [], false));
  } else {
    addRow(kind, [], false);
  }
}


function themeStorageKey() {
  return 'quran_platform_theme_v1';
}

function applyTheme(mode, notify = false) {
  const isNight = mode === 'night';
  document.body.classList.toggle('night-mode', isNight);
  const btn = document.getElementById('btnToggleTheme');
  if (btn) {
    btn.title = isNight ? 'الوضع النهاري' : 'الوضع الليلي';
  }
  safeStorageSet(themeStorageKey(), isNight ? 'night' : 'day');
  if (typeof applyPalette === 'function') applyPalette(safeStorageGet(palStorageKey()) || 'rose');
  renderStudentsTotalTable();
  if (notify) {
    showToast(isNight ? 'تم تفعيل الوضع الليلي' : 'تم تفعيل الوضع النهاري');
  }
}

function initTheme() {
  const saved = safeStorageGet(themeStorageKey());
  if (saved === 'night' || saved === 'day') {
    applyTheme(saved, false);
  } else {
    applyTheme('day', false);
  }
}

/* ===== ثيمات الألوان ===== */
const PALETTES = {
  rose:{name:'وردي',h:338,s:62},
  lavender:{name:'لافندر',h:262,s:48},
  mauve:{name:'موف',h:300,s:34},
  peach:{name:'خوخي',h:16,s:78},
  sage:{name:'ميرمية',h:150,s:26},
  teal:{name:'الأخضر الأصلي',h:170,s:68}
};
function palStorageKey(){ return 'quran_platform_palette_v1'; }
function hsl(h,s,l,a){ return a==null ? `hsl(${h} ${s}% ${l}%)` : `hsl(${h} ${s}% ${l}% / ${a})`; }
function paletteVars(h,s,night){
  const v = night ? {
    '--primary':hsl(h,s+10,78),'--primary-2':hsl(h,s-8,52),'--accent':hsl(h,s,62),
    '--accent-soft':hsl(h,s,62,.13),'--gold':hsl(h,40,78),'--gold-soft':hsl(h,40,78,.12),
    '--bg':hsl(h,22,9),'--surface':hsl(h,18,13),'--surface-2':hsl(h,18,16),
    '--border':hsl(h,16,22),'--border-strong':hsl(h,16,30),'--text':hsl(h,25,92),'--muted':hsl(h,12,66),
    '--th-bg':hsl(h,18,18),'--th-text':hsl(h,s,80),'--row-alt':hsl(h,18,15),
    '--btn2-bg':hsl(h,18,19),'--btn2-border':hsl(h,16,28),'--toast-bg':hsl(h,25,20),
    '--hdr1':hsl(h,35,14),'--hdr2':hsl(h,32,22),'--hero2':hsl(h,30,26)
  } : {
    '--primary':hsl(h,s,34),'--primary-2':hsl(h,s-4,46),'--accent':hsl(h,s+4,56),
    '--accent-soft':hsl(h,70,95),'--gold':hsl(h,45,58),'--gold-soft':hsl(h,60,94),
    '--bg':hsl(h,50,97),'--surface':'#ffffff','--surface-2':hsl(h,45,98),
    '--border':hsl(h,35,90),'--border-strong':hsl(h,30,82),'--text':hsl(h,28,16),'--muted':hsl(h,10,43),
    '--th-bg':hsl(h,45,94),'--th-text':hsl(h,s,30),'--row-alt':hsl(h,45,98),
    '--btn2-bg':hsl(h,40,94),'--btn2-border':hsl(h,30,86),'--toast-bg':hsl(h,35,18),
    '--hdr1':hsl(h,s-6,38),'--hdr2':hsl(h,s,52),'--hero2':hsl(h,s,56)
  };
  v['--ring']=hsl(h,s,55,.55); v['--ring-soft']=hsl(h,s,55,.16);
  return v;
}
function applyPalette(pal){
  const b=document.body, st=b.style;
  if(pal && pal.indexOf('th:')===0){ applyThemePack(pal.slice(3)); return; }
  b.removeAttribute('data-th'); ['--radius','--radius-sm'].forEach(k=>st.removeProperty(k));
  let h,s;
  if(pal && pal.startsWith('#')){
    const m=/^#([0-9a-f]{6})$/i.exec(pal); if(!m) return;
    const n=parseInt(m[1],16), r=(n>>16)/255, g=((n>>8)&255)/255, bl=(n&255)/255;
    const mx=Math.max(r,g,bl), mn=Math.min(r,g,bl), d=mx-mn;
    h=0; if(d){ h = mx===r ? ((g-bl)/d)%6 : mx===g ? (bl-r)/d+2 : (r-g)/d+4; h=Math.round(h*60); if(h<0) h+=360; }
    s=Math.max(30,Math.min(75,Math.round(d/(1-Math.abs(mx+mn-1)||1)*100)));
  } else {
    const P=PALETTES[pal]; if(!P||pal==='teal'){ clearPalette(); return; }
    h=P.h; s=P.s;
  }
  const night=b.classList.contains('night-mode');
  const v=paletteVars(h,s,night);
  for(const k in v) st.setProperty(k,v[k]);
  const tc=document.querySelector('meta[name="theme-color"]');
  if(tc) tc.setAttribute('content', night ? hsl(h,35,14) : hsl(h,s-6,38));
  markPalette(pal);
}
/* ===== v107: ثيمات التصميم الجاهزة (ثيم واحد على التطبيق كله) =====
   كل ثيم: لون أساسي (h,s) يُشتق منه الوضع المقابل تلقائيًا، و day/night تعديلات يدوية للوضع الأصلي،
   و dark=true يعني إن الثيم ليلي بطبيعته، و shape هي الحواف. */
const THEMES = {
  goldendawn:{name:'فجر ذهبي',h:270,s:35,dark:true,shape:{r:'26px',rs:'16px'},
    day:{'--primary':'#4a2a55','--primary-2':'#6b3f73','--accent':'#b45f1e','--accent-soft':'#fdebd5','--gold':'#b7791f','--gold-soft':'#fcefd2','--bg':'#fbf5ee','--surface':'#fffdf9','--surface-2':'#f8efe4','--border':'#eadbc8','--border-strong':'#d8c2a4','--text':'#2a1b35','--muted':'#6f5f7a','--th-bg':'#f3e6d6','--th-text':'#4a2a55','--row-alt':'#faf3ea','--btn2-bg':'#f6eadb','--btn2-border':'#e2cdb0','--hdr1':'#2a1a40','--hdr2':'#5a3560','--hero2':'#6b3f55','--toast-bg':'#241633'},
    night:{'--primary':'#ffc777','--primary-2':'#8a4f2e','--accent':'#f5a44f','--accent-soft':'rgba(245,164,79,.16)','--gold':'#f2c06b','--gold-soft':'rgba(242,192,107,.13)','--bg':'#1b1233','--surface':'#2c1f42','--surface-2':'#35264c','--border':'#4a3658','--border-strong':'#66496f','--text':'#fbf3e6','--muted':'#cfc0d6','--th-bg':'#38284d','--th-text':'#ffc777','--row-alt':'#261a3b','--btn2-bg':'#3a2a4c','--btn2-border':'#5c4366','--hdr1':'#241839','--hdr2':'#4a2a55','--hero2':'#5a3352','--toast-bg':'#120b22'},
    sw:['#241633','#f5b455','#1b1233']},
  wintersun:{name:'شمس شتوية',h:32,s:42,dark:false,shape:{r:'26px',rs:'15px'},
    day:{'--primary':'#2b4f63','--primary-2':'#3a6a84','--accent':'#3a6a84','--accent-soft':'#fbefd6','--gold':'#d99a2b','--gold-soft':'#fcefcf','--bg':'#f6efe1','--surface':'#fffdf8','--surface-2':'#faf4e6','--border':'#e8dcc3','--border-strong':'#d6c59f','--text':'#2b2a26','--muted':'#7a705e','--th-bg':'#f0e6cd','--th-text':'#2b4f63','--row-alt':'#faf5e8','--btn2-bg':'#f3ead3','--btn2-border':'#dfd0aa','--hdr1':'#2f5468','--hdr2':'#5f8ca3','--hero2':'#4a7890','--toast-bg':'#263a46'},
    night:{'--primary':'#f1c983','--primary-2':'#3c6a86','--accent':'#4c8fb5','--accent-soft':'rgba(76,143,181,.16)','--gold':'#f1c983','--gold-soft':'rgba(241,201,131,.13)','--bg':'#141a22','--surface':'#1b232d','--surface-2':'#202a36','--border':'#2b3745','--border-strong':'#3a4a5c','--text':'#efe9dc','--muted':'#9aa3ad','--th-bg':'#222d3a','--th-text':'#f1c983','--row-alt':'#18202a','--btn2-bg':'#222d3a','--btn2-border':'#334355','--hdr1':'#1a2733','--hdr2':'#2d4a63','--hero2':'#2b4a63','--toast-bg':'#0a0e13'},
    sw:['#2f5468','#d99a2b','#f6efe1']},
  mihrab:{name:'محراب أنيق',h:165,s:55,dark:false,shape:{r:'16px',rs:'10px'},
    day:{'--primary':'#0b3d36','--primary-2':'#0f5a4e','--accent':'#1a8a76','--accent-soft':'#e8f4ef','--gold':'#b98a3e','--gold-soft':'#f6efdd','--bg':'#f7f2e6','--surface':'#fffdf7','--surface-2':'#faf5e8','--border':'#e3d6b3','--border-strong':'#cdbb88','--text':'#1b2b26','--muted':'#6d7a6f','--th-bg':'#f1e8cf','--th-text':'#0b3d36','--row-alt':'#fcf8ec','--btn2-bg':'#f3ebd3','--btn2-border':'#dccb98','--hdr1':'#0b3d36','--hdr2':'#145348','--hero2':'#1a6b5c'},
    sw:['#0b3d36','#c8a24a','#f7f2e6']},
  modernpop:{name:'عصري ملوّن',h:255,s:75,dark:false,shape:{r:'28px',rs:'16px'},
    day:{'--primary':'#4338ca','--primary-2':'#6366f1','--accent':'#7c3aed','--accent-soft':'#efeaff','--gold':'#f59e0b','--gold-soft':'#fef3c7','--bg':'#f4f3ff','--surface':'#ffffff','--surface-2':'#f8f7ff','--border':'#e4e1fb','--border-strong':'#cfcaf5','--text':'#1e1b3a','--muted':'#6b6a8a','--th-bg':'#ece9ff','--th-text':'#4338ca','--row-alt':'#faf9ff','--btn2-bg':'#eeebff','--btn2-border':'#d9d4fa','--hdr1':'#4338ca','--hdr2':'#7c3aed','--hero2':'#a855f7'},
    sw:['#4338ca','#a855f7','#f59e0b']},
  kidsfun:{name:'مرح للأطفال',h:20,s:90,dark:false,shape:{r:'30px',rs:'20px'},
    day:{'--primary':'#c2410c','--primary-2':'#ea580c','--accent':'#2b7de9','--accent-soft':'#e3f0ff','--gold':'#f2b705','--gold-soft':'#fff3bf','--bg':'#fff8e6','--surface':'#ffffff','--surface-2':'#fffaf0','--border':'#ffd8a8','--border-strong':'#ffc078','--text':'#33210f','--muted':'#8a6a4a','--th-bg':'#fff0cc','--th-text':'#c2410c','--row-alt':'#fffaf0','--btn2-bg':'#fff0cc','--btn2-border':'#ffd8a8','--hdr1':'#ff922b','--hdr2':'#ff6b6b','--hero2':'#ffa94d'},
    sw:['#ff922b','#2b7de9','#fcc419']},
  islamic:{name:'إسلامي دافئ',h:168,s:62,dark:false,shape:{r:'22px',rs:'12px'},
    day:{'--primary':'#0f4a43','--primary-2':'#12695e','--accent':'#1a9a85','--accent-soft':'#eaf6f2','--gold':'#b98a3e','--gold-soft':'#f6efdd','--bg':'#f6f1e4','--surface':'#fffdf8','--surface-2':'#faf6ea','--border':'#e6dcc3','--border-strong':'#d3c6a4','--text':'#1c2a26','--muted':'#6a7a73','--th-bg':'#efe7d0','--th-text':'#0f4a43','--row-alt':'#fbf8ee','--btn2-bg':'#f1ead6','--btn2-border':'#ddd2b4','--hdr1':'#0d3b35','--hdr2':'#145348','--hero2':'#16665a','--toast-bg':'#10302b'},
    sw:['#0d3b35','#b98a3e','#f6f1e4']},
  midnightglass:{name:'ليل زجاجي',h:200,s:60,dark:true,shape:{r:'28px',rs:'18px'},
    night:{'--primary':'#7fe0cf','--primary-2':'#17806f','--accent':'#2fc3a8','--accent-soft':'rgba(47,195,168,.14)','--gold':'#e6c987','--gold-soft':'rgba(230,201,135,.12)','--bg':'#071626','--surface':'#0d2438','--surface-2':'#10293f','--border':'#1d3d57','--border-strong':'#2a5878','--text':'#e8f1f7','--muted':'#8fa9ba','--th-bg':'#12304a','--th-text':'#9be8d9','--row-alt':'#0f2a40','--btn2-bg':'#123049','--btn2-border':'#24506f','--hdr1':'#061424','--hdr2':'#0e3350','--hero2':'#14506a','--toast-bg':'#12384f'},
    sw:['#071626','#2fc3a8','#e6c987']},
  emeraldnight:{name:'زمردي ليلي',h:165,s:60,dark:true,shape:{r:'20px',rs:'12px'},
    night:{'--primary':'#e6c987','--primary-2':'#12695e','--accent':'#2bb59b','--accent-soft':'rgba(43,181,155,.14)','--gold':'#e6c987','--gold-soft':'rgba(230,201,135,.13)','--bg':'#06211c','--surface':'#0d322b','--surface-2':'#113b33','--border':'#1b4a40','--border-strong':'#285e52','--text':'#f1ead6','--muted':'#9cb8ae','--th-bg':'#134037','--th-text':'#e6c987','--row-alt':'#0f372f','--btn2-bg':'#154239','--btn2-border':'#256053','--hdr1':'#041a16','--hdr2':'#0d3b33','--hero2':'#14524a','--toast-bg':'#12453c'},
    sw:['#06211c','#e6c987','#0d322b']},
  balcony:{name:'بلكونة العصرية',h:20,s:55,dark:false,shape:{r:'20px',rs:'14px'},
    day:{'--primary':'#0b6e69','--primary-2':'#12877c','--accent':'#e4572e','--accent-soft':'#fbe3d0','--gold':'#b8860b','--gold-soft':'#fdeec4','--bg':'#fff0d6','--surface':'#fff8e9','--surface-2':'#fcf0d8','--border':'#e3c896','--border-strong':'#c9a873','--text':'#4a2e26','--muted':'#7d6254','--th-bg':'#ffe6b8','--th-text':'#4a2e26','--row-alt':'#fdf4e0','--btn2-bg':'#f7e6c4','--btn2-border':'#e3c896','--hdr1':'#085a5c','--hdr2':'#12877c','--hero2':'#17a08f','--toast-bg':'#4a2e26'},
    sw:['#4f8c7e','#d9634c','#f6c58f']},
  burgundy:{name:'عنابي هادئ',h:340,s:50,dark:false,shape:{r:'22px',rs:'13px'},
    day:{'--primary':'#7a1f3d','--primary-2':'#9a3555','--accent':'#b4496b','--accent-soft':'#fbecf0','--gold':'#b98a4a','--gold-soft':'#f7ecdc','--bg':'#fbf3f1','--surface':'#fffdfc','--surface-2':'#fcf6f4','--border':'#efdcd9','--border-strong':'#e0c4c0','--text':'#2c1a20','--muted':'#7b6168','--th-bg':'#f5e3e3','--th-text':'#6d1a36','--row-alt':'#fdf8f6','--btn2-bg':'#f6e6e6','--btn2-border':'#e8cfd0','--hdr1':'#6a1832','--hdr2':'#8f3050','--hero2':'#a04462','--toast-bg':'#3a1522'},
    sw:['#7a1f3d','#b98a4a','#fbf3f1']},
  skyblue:{name:'أزرق سماوي',h:200,s:70,dark:false,shape:{r:'24px',rs:'14px'},
    day:{'--primary':'#0b5f8a','--primary-2':'#1478ad','--accent':'#2a9bd4','--accent-soft':'#e6f4fb','--gold':'#e0a030','--gold-soft':'#fbf0d6','--bg':'#f1f8fc','--surface':'#ffffff','--surface-2':'#f6fbfe','--border':'#d9eaf4','--border-strong':'#bcd8e8','--text':'#14293a','--muted':'#5d7688','--th-bg':'#e2f0f8','--th-text':'#0b5f8a','--row-alt':'#f6fbfe','--btn2-bg':'#e6f2f9','--btn2-border':'#cfe3ef','--hdr1':'#0a4f75','--hdr2':'#1a7fb3','--hero2':'#2a8fc4','--toast-bg':'#0f3248'},
    sw:['#0a4f75','#e0a030','#f1f8fc']},
  butterfly:{name:'فراشة وقلوب',h:330,s:65,dark:false,shape:{r:'28px',rs:'18px'},
    day:{'--primary':'#c2377a','--primary-2':'#d94f93','--accent':'#ec6fae','--accent-soft':'#fde8f2','--gold':'#f0b43c','--gold-soft':'#fff1cf','--bg':'#fff4f8','--surface':'#ffffff','--surface-2':'#fff9fc','--border':'#f8d9e7','--border-strong':'#f0b9d2','--text':'#3a1a2a','--muted':'#8a6a7a','--th-bg':'#fde3ef','--th-text':'#a8235f','--row-alt':'#fff8fb','--btn2-bg':'#fde7f1','--btn2-border':'#f5cadd','--hdr1':'#b02a6b','--hdr2':'#e0569a','--hero2':'#ea6fae','--toast-bg':'#4a1a33'},
    sw:['#b02a6b','#f0b43c','#fff4f8']},
  moonmint:{name:'قمر ونجوم',h:172,s:55,dark:false,shape:{r:'28px',rs:'18px'},
    day:{'--primary':'#1f8f80','--primary-2':'#2cae9d','--accent':'#4fc9b4','--accent-soft':'#e3f7f2','--gold':'#ff9a76','--gold-soft':'#ffe9de','--bg':'#f0fbf8','--surface':'#ffffff','--surface-2':'#f7fdfb','--border':'#d3efe8','--border-strong':'#b0dfd3','--text':'#173530','--muted':'#5f8079','--th-bg':'#dcf3ed','--th-text':'#17766a','--row-alt':'#f7fdfb','--btn2-bg':'#e0f5f0','--btn2-border':'#c3e7de','--hdr1':'#167a6d','--hdr2':'#37b8a5','--hero2':'#45c3b0','--toast-bg':'#124a42'},
    sw:['#167a6d','#ff9a76','#f0fbf8']},
  notebook:{name:'دفتر مذكرات',h:340,s:62,dark:false,shape:{r:'20px',rs:'14px'},
    day:{'--primary':'#b83a6e','--primary-2':'#e8618f','--accent':'#f27ca4','--accent-soft':'#ffe3ec','--gold':'#e0a02f','--gold-soft':'#fff4bf','--bg':'#fff9ee','--surface':'#fffdf8','--surface-2':'#fff5ea','--border':'#f0dcc4','--border-strong':'#e6c9a8','--text':'#3a2a2a','--muted':'#8a7468','--th-bg':'#ffe3ec','--th-text':'#a8305f','--row-alt':'#fffaf2','--btn2-bg':'#ffffff','--btn2-border':'#f0c6d4','--hdr1':'#ee6f9c','--hdr2':'#f27ca4','--hero2':'#f27ca4','--toast-bg':'#4a2234'},
    sw:['#f27ca4','#fff4bf','#fff9ee']},
  clouds:{name:'سحاب وسماء',h:210,s:70,dark:false,shape:{r:'34px',rs:'20px'},
    day:{'--primary':'#d9638f','--primary-2':'#ff8fa9','--accent':'#6aa9e8','--accent-soft':'#eaf3ff','--gold':'#ffb36b','--gold-soft':'#fff0de','--bg':'#e9f2ff','--surface':'#ffffff','--surface-2':'#f5f9ff','--border':'#d9e8fa','--border-strong':'#c4dbf5','--text':'#2a3550','--muted':'#6a7d9a','--th-bg':'#eaf3ff','--th-text':'#3f78b8','--row-alt':'#f7faff','--btn2-bg':'#ffffff','--btn2-border':'#cfe3fa','--hdr1':'#ff9fb5','--hdr2':'#ffc29a','--hero2':'#ffa88f','--toast-bg':'#2a3550'},
    sw:['#ff9fb5','#ffffff','#d9ecff']},
  jasmine:{name:'ياسمين',h:152,s:40,dark:false,shape:{r:'24px',rs:'14px'},
    day:{'--primary':'#1f5a44','--primary-2':'#2f7a5c','--accent':'#3f9a74','--accent-soft':'#eaf5ee','--gold':'#d9a82f','--gold-soft':'#fbf1d2','--bg':'#fbfaf3','--surface':'#ffffff','--surface-2':'#f8f6ec','--border':'#e8e4d2','--border-strong':'#d6d0b6','--text':'#1d2b24','--muted':'#66766c','--th-bg':'#eef3e6','--th-text':'#1f5a44','--row-alt':'#faf8ee','--btn2-bg':'#eff2e4','--btn2-border':'#d9ddc5','--hdr1':'#1b4d3a','--hdr2':'#2c7556','--hero2':'#34845f','--toast-bg':'#17372b'},
    sw:['#1f5a44','#d9a82f','#fbfaf3']},
  balloons:{name:'بالونات',h:12,s:75,dark:false,shape:{r:'28px',rs:'16px'},
    day:{'--primary':'#C73E50','--primary-2':'#D6454F','--accent':'#2E9CCA','--accent-soft':'#E1F3FA','--gold':'#F2B134','--gold-soft':'#FFF0C7','--bg':'#FFF4E0','--surface':'#ffffff','--surface-2':'#FFFAF0','--border':'#F6DFC0','--border-strong':'#EBC893','--text':'#3A2A22','--muted':'#8A7060','--th-bg':'#FFE8C7','--th-text':'#A8321F','--row-alt':'#FFF9EE','--btn2-bg':'#FFEBD2','--btn2-border':'#F2D3A8','--hdr1':'#E8505B','--hdr2':'#F58A4B','--hero2':'#F06C53','--toast-bg':'#3A2A22'},
    night:{'--primary':'#FF9AA2','--primary-2':'#C73E50','--accent':'#7CD0F0','--accent-soft':'rgba(124,208,240,.14)','--gold':'#FFC96B','--gold-soft':'rgba(255,201,107,.13)','--bg':'#1E1411','--surface':'#2B1D18','--surface-2':'#33231D','--border':'#46322A','--border-strong':'#5E4337','--text':'#FFF1E4','--muted':'#CDB3A2','--th-bg':'#3A2820','--th-text':'#FFC96B','--row-alt':'#251813','--btn2-bg':'#3A2820','--btn2-border':'#55392E','--hdr1':'#7A2432','--hdr2':'#B5542F','--hero2':'#B5542F','--toast-bg':'#120A08'},
    sw:['#E8505B','#2E9CCA','#FFF4E0']},
  joy:{name:'مناسبة سعيدة',h:345,s:55,dark:false,shape:{r:'26px',rs:'15px'},
    day:{'--primary':'#A8445F','--primary-2':'#BE5670','--accent':'#A9801F','--accent-soft':'#FBF1D8','--gold':'#CDA349','--gold-soft':'#FBF1D8','--bg':'#FFF8F4','--surface':'#ffffff','--surface-2':'#FFFBF8','--border':'#F6E0DB','--border-strong':'#EBC9C2','--text':'#3B2530','--muted':'#8D6F7A','--th-bg':'#FBE8E6','--th-text':'#9C3358','--row-alt':'#FFF9F6','--btn2-bg':'#FDEDE8','--btn2-border':'#F3D6CE','--hdr1':'#A8445F','--hdr2':'#D9808C','--hero2':'#C76478','--toast-bg':'#3B2530'},
    night:{'--primary':'#FFB3CB','--primary-2':'#B8386A','--accent':'#F5C65B','--accent-soft':'rgba(245,198,91,.14)','--gold':'#F5C65B','--gold-soft':'rgba(245,198,91,.13)','--bg':'#1F1220','--surface':'#2C1A2D','--surface-2':'#352038','--border':'#4A2E4C','--border-strong':'#664066','--text':'#FFF2F6','--muted':'#CDB0BE','--th-bg':'#3A2240','--th-text':'#F5C65B','--row-alt':'#251527','--btn2-bg':'#3A2340','--btn2-border':'#583458','--hdr1':'#4A1740','--hdr2':'#8A2E5C','--hero2':'#8A2E5C','--toast-bg':'#12081A'},
    sw:['#A8445F','#CDA349','#FFF8F4']},
  fireworks:{name:'ألعاب نارية',h:260,s:70,dark:true,shape:{r:'24px',rs:'14px'},
    night:{'--primary':'#FFC857','--primary-2':'#D93A74','--accent':'#5FD4F4','--accent-soft':'rgba(95,212,244,.14)','--gold':'#FFC857','--gold-soft':'rgba(255,200,87,.13)','--bg':'#0A0E27','--surface':'#131A3F','--surface-2':'#18204A','--border':'#252E63','--border-strong':'#36418A','--text':'#F5F2FF','--muted':'#A9B0D6','--th-bg':'#1B2556','--th-text':'#FFC857','--row-alt':'#0F1536','--btn2-bg':'#1C2658','--btn2-border':'#2F3C85','--hdr1':'#14104A','--hdr2':'#7A1F66','--hero2':'#6A2A8A','--toast-bg':'#05071A'},
    sw:['#0A0E27','#FFC857','#D93A74']}
};
function applyThemePack(id){
  const T=THEMES[id]; if(!T){ clearPalette(); return; }
  const b=document.body, st=b.style, night=b.classList.contains('night-mode');
  const base=paletteVars(T.h,T.s,night);
  const over=(night?T.night:T.day)||{};
  const v=Object.assign({},base,over);
  if(over['--accent']) v['--ring']=over['--accent']+'8c', v['--ring-soft']=over['--accent']+'29';
  v['--radius']=T.shape.r; v['--radius-sm']=T.shape.rs;
  for(const k in v) st.setProperty(k,v[k]);
  b.setAttribute('data-th',id);
  const tc=document.querySelector('meta[name="theme-color"]');
  if(tc) tc.setAttribute('content', v['--hdr1']);
  markPalette('th:'+id);
}
function clearPalette(){
  const st=document.body.style;
  ['--primary','--primary-2','--accent','--accent-soft','--gold','--gold-soft','--bg','--surface','--surface-2','--border','--border-strong','--text','--muted','--th-bg','--th-text','--row-alt','--btn2-bg','--btn2-border','--toast-bg','--hdr1','--hdr2','--hero2','--ring','--ring-soft','--radius','--radius-sm'].forEach(k=>st.removeProperty(k));
  document.body.removeAttribute('data-th');
  const tc=document.querySelector('meta[name="theme-color"]');
  if(tc) tc.setAttribute('content', document.body.classList.contains('night-mode') ? '#08201c' : '#0d3b35');
  markPalette('teal');
}
function markPalette(pal){
  let nm='';
  document.querySelectorAll('.pal-dot,.th-chip').forEach(d=>{const on=d.dataset.pal===pal; d.classList.toggle('sel', on); if(d.classList.contains('th-chip')){ d.setAttribute('aria-checked', on?'true':'false'); if(on) nm=d.getAttribute('aria-label')||''; }});
  const cur=document.getElementById('thCur'); if(cur) cur.textContent = nm ? 'الثيم الحالي: '+nm : '';
}
function setPalette(pal, notify){
  safeStorageSet(palStorageKey(), pal);
  const T = pal && pal.indexOf('th:')===0 ? THEMES[pal.slice(3)] : null;
  if(T) applyTheme(T.dark || document.body.classList.contains('night-mode') ? 'night' : 'day', false); else applyPalette(pal);
  if(notify) showToast(T ? 'ثيم «'+T.name+'»' : 'تم تغيير الثيم');
}
function initPalette(){
  const row=document.getElementById('palRow');
  if(row){
    row.innerHTML='';
    Object.keys(PALETTES).forEach(k=>{
      const P=PALETTES[k];
      const b=document.createElement('button');
      b.type='button'; b.className='pal-dot'; b.dataset.pal=k; b.title=P.name; b.setAttribute('aria-label',P.name);
      b.style.background = k==='teal' ? 'linear-gradient(135deg,#0d3b35,#1a9a85)' : `linear-gradient(135deg,${hsl(P.h,P.s-6,38)},${hsl(P.h,P.s,64)})`;
      b.addEventListener('click',()=>setPalette(k,true));
      row.appendChild(b);
    });
  }
  const tr=document.getElementById('thRow'), tcats=document.getElementById('thCats');
  if(tr){
    const CAT={balcony:'calm',goldendawn:'night',wintersun:'calm',mihrab:'calm',islamic:'calm',burgundy:'calm',skyblue:'calm',jasmine:'calm',midnightglass:'night',emeraldnight:'night',modernpop:'fun',kidsfun:'fun',butterfly:'soft',moonmint:'soft',notebook:'soft',kawaii:'soft',clouds:'soft',balloons:'fun',joy:'fun',fireworks:'night'};
    const CATS=[['calm','هادئة'],['night','ليلية'],['fun','مرحة'],['soft','ناعمة']];
    const EMB={jasmine:1,butterfly:1,moonmint:1};
    let curCat=CAT[String(safeStorageGet(palStorageKey())||'').replace(/^th:/,'')]||'calm';
    const pv=T=>{const o=T.day||T.night||{}, g=(k,f)=>o[k]||f;
      return '--pb:'+g('--bg',T.sw[2])+';--p1:'+g('--hdr1',T.sw[0])+';--p2:'+g('--hdr2',T.sw[0])+';--ps:'+g('--surface','#fff')+';--pa:'+g('--primary-2',T.sw[0])+';--pt:'+g('--text','#222');};
    const drawThemes=()=>{
      tr.innerHTML='';
      Object.keys(THEMES).forEach(k=>{
        if(CAT[k]!==curCat) return;
        const T=THEMES[k];
        const b=document.createElement('button');
        b.type='button'; b.className='th-chip'; b.dataset.pal='th:'+k; b.setAttribute('role','radio'); b.setAttribute('aria-label',T.name); b.title=T.name;
        b.innerHTML='<span class="th-pv" style="'+pv(T)+'"><i class="pv-h"></i><i class="pv-c"></i><i class="pv-b"></i>'+(EMB[k]?'<span class="th-sw"><i></i></span>':'')+(window.tbIsNew&&tbIsNew('th:'+k)?'<em class="th-new">جديد</em>':'')+'</span><span class="th-nm">'+T.name+'</span>';
        b.addEventListener('click',()=>{try{tbNewSeen('th:'+k)}catch(e){}const nb=b.querySelector('.th-new');if(nb)nb.remove();setPalette('th:'+k,true)});
        tr.appendChild(b);
      });
      if(tcats) tcats.querySelectorAll('.th-cat').forEach(x=>x.setAttribute('aria-pressed', x.dataset.cat===curCat?'true':'false'));
      if(window.__thReady) markPalette(safeStorageGet(palStorageKey()));
    };
    window.__thSetCat=id=>{if(id&&id!==curCat){curCat=id;drawThemes()}};
    if(tcats){
      tcats.innerHTML='';
      CATS.forEach(([id,nm])=>{
        const x=document.createElement('button'); x.type='button'; x.className='th-cat'; x.dataset.cat=id; x.textContent=nm; x.setAttribute('aria-pressed','false');
        x.addEventListener('click',()=>{curCat=id; drawThemes();});
        tcats.appendChild(x);
      });
    }
    drawThemes();
  }
  const pc=document.getElementById('palCustom');
  if(pc) pc.addEventListener('change',()=>setPalette(pc.value,true));
  let saved=safeStorageGet(palStorageKey());
  if(!saved && window.__tbFresh){ saved='th:islamic'; safeStorageSet(palStorageKey(), saved); if(typeof applyTheme==='function') applyTheme('day', false); }
  applyPalette(saved || 'rose');
  window.__thReady=true;
  if(saved && saved.startsWith('#') && pc) pc.value=saved;
}

function bindEvents() {
  document.querySelectorAll('.seg-tab').forEach(btn => {
    btn.addEventListener('click', () => {
      const targetId = btn.dataset.tab;
      btn.scrollIntoView({inline:'center', block:'nearest', behavior:'smooth'});
      document.querySelectorAll('.seg-tab').forEach(b => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });
      document.querySelectorAll('.panel').forEach(p => {
        p.classList.toggle('active', p.id === targetId);
      });
      if (targetId === 'recitationPlan') { try { autoPullPlanToday(); } catch (e) {} }
      refreshAllViews();
    });
  });

  document.querySelectorAll('[data-filter-kind]').forEach(btn => {
    btn.addEventListener('click', () => {
      filterByQuick(btn.dataset.filterKind, btn.dataset.filterVal);
    });
  });

  document.querySelectorAll('[data-trash-filter]').forEach(b => b.addEventListener('click', () => {
    trashFilter = b.dataset.trashFilter;
    document.querySelectorAll('[data-trash-filter]').forEach(x => x.classList.toggle('active-filter', x === b));
    renderTrash();
  }));
  document.getElementById('searchTrash')?.addEventListener('input', renderTrash);
  document.getElementById('btnEmptyTrash')?.addEventListener('click', emptyTrash);
  document.getElementById('btnAddAppt')?.addEventListener('click', openAddStudentDialog);
  document.getElementById('btnSyncWeeklyToAppt')?.addEventListener('click', syncWeeklyScheduleForToday);
  document.getElementById('btnAddPlan')?.addEventListener('click', openAddPlanPicker);
  document.getElementById('btnToggleDonePlan')?.addEventListener('click', () => { showDonePlan = !showDonePlan; filterRows('plan'); });
  document.getElementById('btnPullStudents')?.addEventListener('click', pullStudentsFromAppt);
  document.getElementById('btnQuickAbsent')?.addEventListener('click', recordQuickAbsence);
  document.getElementById('btnSyncAll')?.addEventListener('click', () => {
    updateLiveDateAndTime();
    refreshAllViews();
    showToast('تم تحديث الربط الآن');
  });

  document.getElementById('searchAppt')?.addEventListener('input', () => filterRows('appt'));
  document.getElementById('searchPlan')?.addEventListener('input', () => filterRows('plan'));
  document.getElementById('searchAtt')?.addEventListener('input', filterAttendanceTable);
  document.getElementById('searchStudentsTotal')?.addEventListener('input', renderStudentsTotalTable);
  document.querySelectorAll('[data-pay-filter]').forEach(btn => {
    btn.addEventListener('click', () => setPaymentFilter(btn.dataset.payFilter));
  });
  document.getElementById('btnAddRosterStudent')?.addEventListener('click', addStudentToRoster);
  document.getElementById('btnRefreshStudentsTotal')?.addEventListener('click', () => { refreshAllViews(); showToast('تم تحديث كشف الطلاب'); });

  document.getElementById('btnExportConfirmedCsv')?.addEventListener('click', exportConfirmedApptCSV);
  document.getElementById('btnExportBackup')?.addEventListener('click', exportBackup);
  document.getElementById('inputImportBackup')?.addEventListener('change', importBackup);
  document.getElementById('btnExportApptCsv')?.addEventListener('click', () => exportCSV('appt'));
  document.getElementById('btnExportPlanCsv')?.addEventListener('click', () => exportCSV('plan'));
  document.getElementById('btnExportAttCsv')?.addEventListener('click', exportAttendanceCSV);
  document.getElementById('btnPrintPage')?.addEventListener('click', () => window.print());
  initHisn();
  document.getElementById('btnToggleTheme')?.addEventListener('click', () => {
    const nextMode = document.body.classList.contains('night-mode') ? 'day' : 'night';
    applyTheme(nextMode, true);
  });
}

bindEvents();
initTheme();
initPalette();
updateLiveDateAndTime();
loadKind('appt');
loadKind('plan');
try { migrateGroupsKey(); } catch (e) {}
try { autoPullPlanToday(); filterRows('plan'); } catch (e) {}

/* ===== جدول اليوم + التنبيهات + التقويم (v69) ===== */

function timeToMin(t) {
  const m = /^(\d{1,2}):(\d{2})/.exec(String(t || ''));
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

function getSessionsForDay(dayName) {
  const out = [];
  getConfirmedWeeklyList().forEach(st => {
    const sl = st.slots.find(x => x.day === dayName);
    const startISO = getStudentStartDate(st.name);
    if (sl && startISO && getNextDateForDayName(dayName) < startISO) return;
    if (sl) out.push({ name: st.name, from: sl.from, to: sl.to });
  });
  return out.sort((a, b) => (timeToMin(a.from) ?? 9999) - (timeToMin(b.from) ?? 9999));
}

function getTodayApptStatus(name) {
  const iso = getTodayISO();
  const k = studentKey(name);
  const r = readRows('appt').find(x => studentKey(x[0]) === k && x[4] === iso);
  return r ? (r[7] || '') : '';
}

function markTodayStatus(name, from, to, status) {
  const iso = getTodayISO();
  const k = studentKey(name);
  const rows = readRows('appt');
  const idx = rows.findIndex(x => studentKey(x[0]) === k && x[4] === iso);
  if (idx >= 0) rows[idx][7] = status;
  else rows.push([name, '', 'حفظ عادي', getArabicDayName(iso), iso, from || '', to || '', status, 'من جدول اليوم']);
  safeStorageSet(storageKey('appt'), JSON.stringify(rows));
  loadKind('appt'); // الجدول على الشاشة هو مصدر القراءة، لازم يتحدّث عشان الغياب يظهر في التسجيل
  refreshAllViews();
  showToast(`«${name}»: ${status}`);
}

function renderDailySchedule() {
  const daysEl = document.getElementById('dsDays');
  const sumEl = document.getElementById('dsSummary');
  const listEl = document.getElementById('dsList');
  if (!daysEl || !sumEl || !listEl) return;

  const todayName = getArabicDayName(getTodayISO());
  if (!dsSelectedDay) dsSelectedDay = todayName;
  const isToday = dsSelectedDay === todayName;

  daysEl.innerHTML = '';
  DAYS.forEach(d => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'ds-day' + (d === dsSelectedDay ? ' active' : '') + (d === todayName ? ' today' : '');
    const cnt = getSessionsForDay(d).length;
    b.innerHTML = `<span>${escapeHTML(d)}</span><small>${cnt ? cnt + ' طالب' : '—'}</small>`;
    b.addEventListener('click', () => { dsSelectedDay = d; renderDailySchedule(); });
    daysEl.appendChild(b);
  });

  const sessions = getSessionsForDay(dsSelectedDay);
  const nowMin = new Date().getHours() * 60 + new Date().getMinutes();
  sumEl.textContent = sessions.length
    ? `يوم ${dsSelectedDay}${isToday ? ' (اليوم)' : ''}: ${sessions.length} موعد`
    : `لا توجد مواعيد مؤكدة ليوم ${dsSelectedDay}`;

  listEl.innerHTML = '';
  let nextMarked = false;
  sessions.forEach(se => {
    const card = document.createElement('div');
    card.className = 'ds-card';
    const f = timeToMin(se.from), t = timeToMin(se.to);
    let chip = '', chipCls = '';
    if (isToday && f !== null) {
      if (t !== null && nowMin >= t) { chip = 'انتهى'; chipCls = 'past'; card.classList.add('past'); }
      else if (nowMin >= f) { chip = 'الآن'; chipCls = 'now'; card.classList.add('now'); }
      else {
        const diff = f - nowMin;
        chip = diff >= 60 ? `بعد ${Math.floor(diff / 60)} س ${diff % 60 ? 'و ' + (diff % 60) + ' د' : ''}` : 'بعد ' + arMinutes(diff, String);
        chipCls = 'soon';
        if (!nextMarked) { card.classList.add('next'); nextMarked = true; }
      }
    }
    const st = isToday ? getTodayApptStatus(se.name) : '';
    const timeTxt = se.from ? `${formatTime12Ar(se.from)}${se.to ? ' – ' + formatTime12Ar(se.to) : ''}` : 'بدون وقت';
    card.innerHTML =
      `<div class="ds-time">${escapeHTML(timeTxt)}</div>` +
      (() => { const lt = tbStudentTime(se.name, se.from, tbDateForDayName(dsSelectedDay)); return lt ? `<div class="ds-local">موعد الحلقة عند الطالب: ${escapeHTML(lt.ar)} (${escapeHTML(tbTzLabel(lt.tz))})${lt.shift ? ' (' + (lt.shift > 0 ? 'اليوم التالي' : 'اليوم السابق') + ')' : ''}</div>` : ''; })() +
      `<div class="ds-name">${escapeHTML(se.name)}</div>` +
      (chip ? `<span class="ds-chip ${chipCls}">${escapeHTML(chip)}</span>` : '') +
      (st === 'تم' ? '<span class="ds-chip done">✅ تم</span>' : st === 'غائب' ? '<span class="ds-chip absent">غائب</span>' : st === 'مؤجّل' ? '<span class="ds-chip postponed">⏸ مؤجّل</span>' : '');
    {
      const rem = document.createElement('button');
      rem.type = 'button'; rem.className = 'secondary ds-remind'; rem.textContent = 'تذكير'; rem.style.marginTop = '8px';
      rem.addEventListener('click', () => studentReminderFlow(se.name, se.from, dsSelectedDay));
      card.appendChild(rem);
    }
    if (isToday) {
      const act = document.createElement('div');
      act.className = 'ds-actions';
      const ok = document.createElement('button');
      ok.type = 'button'; ok.textContent = 'تم';
      ok.addEventListener('click', () => markTodayStatus(se.name, se.from, se.to, 'تم'));
      const ab = document.createElement('button');
      ab.type = 'button'; ab.className = 'danger'; ab.textContent = 'غائب';
      ab.addEventListener('click', () => markTodayStatus(se.name, se.from, se.to, 'غائب'));
      const pp = document.createElement('button');
      pp.type = 'button'; pp.className = 'secondary'; pp.textContent = 'تأجيل';
      pp.addEventListener('click', () => pxPostponeDialog(se.name, se.from, se.to));
      act.appendChild(ok); act.appendChild(ab); act.appendChild(pp);
      card.appendChild(act);
    }
    listEl.appendChild(card);
  });

  const tog = document.getElementById('btnAlertToggle');
  if (tog) tog.textContent = alertsEnabled() ? '🔔 التنبيه: مفعّل' : '🔕 التنبيه: متوقف';
}

/* --- التنبيه قبل الموعد بـ 15 دقيقة --- */
function alertsEnabled() { return safeStorageGet('tibyan_alerts_off') !== '1'; }

function playAlertBeep() {
  const _off = typeof sndMode === 'function' && sndMode() === 'off';
  const _v = typeof sndVol === 'function' ? sndVol() / 0.6 : 1;
  if (!_off) try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    [0, 0.25].forEach(off => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = 880; o.connect(g); g.connect(ctx.destination);
      g.gain.setValueAtTime(0.0001, ctx.currentTime + off);
      g.gain.exponentialRampToValueAtTime(Math.min(0.5, 0.25 * _v), ctx.currentTime + off + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + off + 0.2);
      o.start(ctx.currentTime + off); o.stop(ctx.currentTime + off + 0.22);
    });
    setTimeout(() => ctx.close && ctx.close(), 900);
  } catch (e) {}
  try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) {}
}

function showApptAlertBanner(msg) {
  let box = document.getElementById('apptAlertBox');
  if (!box) {
    box = document.createElement('div');
    box.id = 'apptAlertBox';
    document.body.appendChild(box);
  }
  const item = document.createElement('div');
  item.className = 'appt-alert';
  const t = document.createElement('span');
  t.textContent = msg;
  const x = document.createElement('button');
  x.type = 'button'; x.textContent = '✕'; x.setAttribute('aria-label', 'إغلاق');
  x.addEventListener('click', () => item.remove());
  item.appendChild(t); item.appendChild(x);
  box.appendChild(item);
}

function checkUpcomingAlerts() {
  if (!alertsEnabled()) return;
  const now = new Date();
  const iso = getTodayISO(now);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const sessions = getSessionsForDay(getArabicDayName(iso));
  if (!sessions.length) return;
  const nk = 'tibyan_notified_' + iso;
  let done = [];
  try { done = JSON.parse(safeStorageGet(nk) || '[]'); } catch (e) { done = []; }
  let changed = false;
  sessions.forEach(se => {
    const f = timeToMin(se.from);
    if (f === null) return;
    const diff = f - nowMin;
    const key = se.name + '|' + se.from;
    if (diff > 0 && diff <= 15 && !done.includes(key)) {
      done.push(key); changed = true;
      const msg = `موعد «${se.name}» بعد ${arMinutes(diff, String)} (${formatTime12Ar(se.from)})`;
      showApptAlertBanner(msg);
      showToast(msg);
      playAlertBeep();
      try {
        if ('Notification' in window && Notification.permission === 'granted') {
          const opts = { body: msg, tag: nk + key, icon: 'icon-192.png', dir: 'rtl', lang: 'ar' };
          if (navigator.serviceWorker && navigator.serviceWorker.ready) {
            navigator.serviceWorker.ready.then(r => r.showNotification('تبيان — موعد قريب', opts)).catch(() => new Notification('تبيان — موعد قريب', opts));
          } else { new Notification('تبيان — موعد قريب', opts); }
        }
      } catch (e) {}
    }
  });
  if (changed) safeStorageSet(nk, JSON.stringify(done));
}

/* --- تصدير التقويم (.ics) مع تنبيه قبل 15 دقيقة --- */
function exportScheduleICS() {
  const list = getConfirmedWeeklyList();
  const pad = n => String(n).padStart(2, '0');
  const stamp = (() => { const d = new Date(); return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`; })();
  const esc = t => String(t).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Tibyan//Schedule//AR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:مواعيد تبيان'];
  let count = 0;
  list.forEach((st, i) => st.slots.forEach(sl => {
    if (!sl.from || !sl.to) return;
    const date = getNextDateForDayName(sl.day).replace(/-/g, '');
    const hm = t => t.replace(':', '').slice(0, 4) + '00';
    lines.push(
      'BEGIN:VEVENT',
      `UID:tibyan-${i}-${DAY_ICS[sl.day]}-${stamp}@tibyan`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${date}T${hm(sl.from)}`,
      `DTEND:${date}T${hm(sl.to)}`,
      `RRULE:FREQ=WEEKLY;BYDAY=${DAY_ICS[sl.day]}`,
      `SUMMARY:${esc('موعد ' + st.name)}`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc('موعد ' + st.name + ' بعد ١٥ دقيقة')}`, 'TRIGGER:-PT15M', 'END:VALARM',
      'END:VEVENT'
    );
    count += 1;
  }));
  lines.push('END:VCALENDAR');
  if (!count) { showToast('لا توجد مواعيد مؤكدة لتصديرها'); return; }
  downloadBlob(new Blob([lines.join('\r\n')], { type: 'text/calendar;charset=utf-8' }), 'مواعيد_تبيان.ics');
  showToast(`تم تجهيز ${count} موعد — افتح الملف لإضافته للتقويم`);
}

function initDailyAndAlerts() {
  document.getElementById('btnExportIcs')?.addEventListener('click', exportScheduleICS);
  document.getElementById('btnExportIcs2')?.addEventListener('click', exportScheduleICS);
  document.getElementById('btnAlertToggle')?.addEventListener('click', () => {
    safeStorageSet('tibyan_alerts_off', alertsEnabled() ? '1' : '0');
    renderDailySchedule();
    showToast(alertsEnabled() ? 'تم تفعيل التنبيه قبل الموعد' : 'تم إيقاف التنبيه');
  });
  document.getElementById('btnAlertPerm')?.addEventListener('click', () => {
    if (!('Notification' in window)) { showToast('المتصفح لا يدعم إشعارات الجهاز'); return; }
    Notification.requestPermission().then(p => showToast(p === 'granted' ? 'تم تفعيل إشعارات الجهاز' : 'لم يتم السماح بالإشعارات'));
  });
  checkUpcomingAlerts();
  setInterval(() => { checkUpcomingAlerts(); if (document.getElementById('dailySchedule')?.classList.contains('active')) renderDailySchedule(); }, 30000);
}

refreshAllViews();
initDailyAndAlerts();

const WATER_INTERVAL_MS = 60 * 60 * 1000;
const WATER_AUTOHIDE_MS = 2 * 60 * 1000;
const WATER_STORAGE_KEY = 'quran_platform_last_water_alert_v1';
const WATER_COUNT_KEY = 'quran_platform_water_count_v1';
const WATER_DAILY_REM_KEY = 'quran_platform_water_daily_rem_v1';
let waterHideTimer = null;

function parseArOrEnInt(raw) {
  const norm = String(raw || '').trim().replace(/[٠-٩]/g, d => '0123456789'['٠١٢٣٤٥٦٧٨٩'.indexOf(d)]);
  const n = parseInt(norm, 10);
  return Number.isFinite(n) ? n : NaN;
}

function todayKeyStr() {
  return new Date().toLocaleDateString('en-CA');
}

function readWaterTodayData() {
  const today = todayKeyStr();
  let data = { d: today, n: 0 };
  try {
    const saved = JSON.parse(safeStorageGet(WATER_COUNT_KEY) || 'null');
    if (saved && saved.d === today) {
      data = { d: today, n: Math.max(0, parseInt(saved.n, 10) || 0) };
    } else {
      safeStorageSet(WATER_COUNT_KEY, JSON.stringify(data));
    }
  } catch (e) {
    safeStorageSet(WATER_COUNT_KEY, JSON.stringify(data));
  }
  return data;
}

function playWaterChime() {
  if (typeof sndMode === 'function' && sndMode() === 'off') return;
  const _wv = typeof sndVol === 'function' ? sndVol() / 0.6 : 1;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    [523.25, 659.25].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      const start = ctx.currentTime + idx * 0.14;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(Math.min(0.15, 0.06 * _wv), start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.24);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.26);
    });
  } catch (e) {}
}

function isWaterGoalReached(n) {
  const count = (n === undefined) ? readWaterTodayData().n : n;
  return count >= waterCfg().goal;
}

function syncWaterVisibility(n) {
  const icon = document.getElementById('waterReminderPopup');
  if (!icon) return;
  const count = (n === undefined) ? readWaterTodayData().n : n;
  if (count >= waterCfg().goal) {
    clearTimeout(waterHideTimer);
    icon.classList.remove('due');
    icon.style.display = 'none';
  } else {
    icon.style.display = '';
  }
}

function showWaterIconPopup(withSound = false) {
  const icon = document.getElementById('waterReminderPopup');
  if (!icon) return;
  const { n } = readWaterTodayData();
  if (n >= waterCfg().goal) {
    syncWaterVisibility(n);
    return;
  }
  syncWaterVisibility(n);
  icon.classList.add('due');
  clearTimeout(waterHideTimer);
  waterHideTimer = setTimeout(hideWaterIconPopup, WATER_AUTOHIDE_MS);
  if (withSound) playWaterChime();
}

function hideWaterIconPopup() {
  const icon = document.getElementById('waterReminderPopup');
  if (!icon) return;
  clearTimeout(waterHideTimer);
  icon.classList.remove('due');
}

function bumpWaterCount() {
  const data = readWaterTodayData();
  data.n += 1;
  safeStorageSet(WATER_COUNT_KEY, JSON.stringify(data));
  return data.n;
}

const WATER_POS_KEY = 'quran_platform_water_pos_v1';
function waterCfg() {
  let c = {};
  try { c = JSON.parse(safeStorageGet('quran_platform_water_cfg_v1') || '{}') || {}; } catch (e) {}
  const parsedGoal = parseInt(c.goal, 10);
  return {
    mins: [30, 45, 60, 90, 120].includes(Number(c.mins)) ? Number(c.mins) : 60,
    goal: Number.isFinite(parsedGoal) ? Math.min(50, Math.max(1, parsedGoal)) : 8
  };
}

function placeWaterIcon(icon, x, y) {
  const w = icon.offsetWidth || 50, h = icon.offsetHeight || 50;
  icon.style.left = Math.min(Math.max(6, x), window.innerWidth - w - 6) + 'px';
  icon.style.top = Math.min(Math.max(6, y), window.innerHeight - h - 6) + 'px';
  icon.style.bottom = 'auto';
}

/* v121: جمع «دقيقة» بالعربية: دقيقة، دقيقتين، ٣–١٠ دقائق، ١١ فأكثر دقيقة */
function arMinutes(n, fmt) {
  n = Math.round(n);
  if (n === 1) return 'دقيقة';
  if (n === 2) return 'دقيقتين';
  const f = fmt || String;
  return n >= 3 && n <= 10 ? f(n) + ' دقائق' : f(n) + ' دقيقة';
}
function toArNum(val) {
  return String(val).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
}

/* ===== v251: ⚡ تحدّي الدقيقة — ٦٠ ثانية أسئلة منوّعة من نفس مولّدات الألعاب المراجَعة. كل ٣ صح متتالية +٤ ثوانٍ، والخطأ −٢ ثانية ===== */
(function () {
  if (typeof pxGamesView !== 'function' || typeof gmStart !== 'function') return;
  const DUR = 60, BONUS = 4, PEN = 2, STREAK = 3, WIN = 8, BEST_KEY = 'blz_best';
  const MEDALS = [[16, '🥇 ميدالية ذهبية'], [12, '🥈 ميدالية فضية'], [8, '🥉 ميدالية برونزية']];
  const bestGet = () => { const n = parseInt(safeStorageGet(BEST_KEY) || '0', 10); return isNaN(n) ? 0 : n; };
  let tm = 0, lastSec = -1;
  const stop = () => { clearInterval(tm); tm = 0; };
  const snd = k => { try { if (typeof gmSnd === 'function') gmSnd(k); } catch (e) {} };
  const TEACH = () => typeof STU === 'undefined'; /* صفحة المعلم: يختار اللاعب قبل البدء وتُسجَّل نتيجته تلقائيًا */
  const boardHtml = () => { try { return typeof window.tbBlzBoardHtml === 'function' ? window.tbBlzBoardHtml() : ''; } catch (e) { return ''; } };
  function pool(g) {
    const makers = [gmMakeQuiz, gmMakeLaqab, gmMakeStories, gmMakeTaj].filter(f => typeof f === 'function');
    const fresh = [];
    for (let r = 0; r < 3; r++) makers.forEach(f => {
      try { f().forEach(q => { const k = q.q + '|' + q.a + '|' + (q.verse || ''); if (!g.seen.has(k)) { g.seen.add(k); fresh.push(q); } }); } catch (e) {}
    });
    g.qs = g.qs.concat(gmShuffle(fresh));
  }
  function init() {
    stop();
    const g = { state: 'ready', qs: [], seen: new Set(), i: 0, score: 0, wrong: 0, streak: 0, end: 0, pick: null, flash: '', newBest: false, left: false };
    pxG.mode = 'blz'; pxG.blz = g; pool(g); renderPoints();
  }
  function start() {
    const g = pxG.blz; if (!g || g.state !== 'ready' || !g.qs.length) return;
    g.state = 'run'; g.end = Date.now() + DUR * 1000; lastSec = -1;
    stop(); tm = setInterval(tick, 200); renderPoints();
  }
  function finish(g, left) {
    stop(); g.state = 'over'; g.left = !!left;
    const b = bestGet(); g.newBest = !left && !TEACH() && g.score > b && g.score > 0;
    if (g.newBest) safeStorageSet(BEST_KEY, String(g.score));
    if (!left && typeof window.tbBlzOnFinish === 'function') { try { window.tbBlzOnFinish(g); } catch (e) {} }
    snd('end'); renderPoints();
  }
  function tick() {
    const g = pxG.blz;
    if (!g || pxG.mode !== 'blz' || g.state !== 'run') { stop(); return; }
    const body = document.getElementById('pxBody');
    if (!body || !body.offsetParent) { finish(g, true); return; }
    const left = g.end - Date.now();
    if (left <= 0) { finish(g, false); return; }
    const sec = Math.ceil(left / 1000), c = document.getElementById('blzClock'), b = document.getElementById('blzBar');
    if (c) c.textContent = toArNum(sec);
    if (b) b.style.width = Math.min(100, left / (DUR * 1000) * 100) + '%';
    if (sec <= 5 && sec !== lastSec) { lastSec = sec; snd('tick'); }
  }
  function answer(idx) {
    const g = pxG.blz; if (!g || g.state !== 'run' || g.pick != null) return;
    const q = g.qs[g.i]; if (!q || idx < 0 || idx >= q.o.length) return;
    g.pick = q.o[idx]; const ok = q.o[idx] === q.a;
    if (ok) { g.score++; g.streak++; g.flash = (g.streak % STREAK === 0) ? '🔥 وقت إضافي +' + toArNum(BONUS) + ' ثوانٍ' : ''; if (g.streak % STREAK === 0) g.end += BONUS * 1000; }
    else { g.streak = 0; g.wrong++; g.end -= PEN * 1000; g.flash = 'الصح: ' + q.a + ' (−' + toArNum(PEN) + ' ثانية)'; }
    renderPoints();
    setTimeout(() => {
      if (pxG.blz !== g || g.state !== 'run') return;
      g.i++; g.pick = null; g.flash = '';
      if (g.i >= g.qs.length - 3) pool(g);
      if (Date.now() >= g.end) { finish(g, false); return; }
      renderPoints();
    }, ok ? 260 : 900);
  }
  function view(stu) {
    const g = pxG.blz;
    const back = '<div class="gm-top"><button type="button" class="secondary" data-gm="hub">رجوع</button><span class="px-badge">⚡ تحدّي الدقيقة</span></div>';
    if (g.state === 'ready') {
      const b = bestGet();
      return back + (TEACH() ? gmStuBar(stu) : '') + '<div class="px-card gm-res"><div class="big">⚡</div><div class="px-sub" style="line-height:1.9">' + toArNum(DUR) + ' ثانية: أجب عن أكبر عدد من الأسئلة. كل ' + toArNum(STREAK) + ' إجابات صح متتالية تزيد ' + toArNum(BONUS) + ' ثوانٍ، والخطأ يخصم ' + toArNum(PEN) + ' ثانية. ' + toArNum(WIN) + ' إجابات صح تكسب مكافأة.</div>' + (b && !TEACH() ? '<div class="px-sub">أفضل رقم لك: <b>' + toArNum(b) + '</b></div>' : '') + '</div>' + boardHtml() + '<button type="button" data-bz="start" style="width:100%">ابدأ الآن</button>';
    }
    if (g.state === 'over') {
      const win = !g.left && g.score >= WIN, md = MEDALS.find(m => g.score >= m[0]);
      return back.replace(/<\/div>$/, '') + '<span class="px-badge info">انتهى الوقت</span></div>' + (TEACH() ? '' : gmStuBar(stu)) + '<div class="px-card gm-res"><div class="big">' + toArNum(g.score) + '</div><div class="px-sub">إجابة صحيحة في دقيقة' + (g.wrong ? ' · ' + toArNum(g.wrong) + ' خطأ' : '') + '</div>' + (md && !g.left ? '<div class="px-sub"><b>' + md[1] + '</b></div>' : '') + (g.newBest ? '<div class="px-sub"><b>🎉 رقم قياسي جديد!</b></div>' : '') + (g.rec ? '<div class="px-sub">' + escapeHTML(g.rec) + '</div>' : '') + (g.left ? '<div class="px-sub">خرجت قبل انتهاء الوقت، فلا مكافأة لهذه الجولة</div>' : win ? '<div class="px-sub">ممتاز، يستحق مكافأة</div>' : '<div class="px-sub">محاولة جيدة، جرّب مرة أخرى</div>') + '</div>' + boardHtml() + (win ? gmAwardBtn(stu, 'تحدّي الدقيقة') : '') + '<button type="button" class="secondary" data-gm="blz">العب مرة أخرى</button>';
    }
    const q = g.qs[g.i], left = Math.max(0, g.end - Date.now());
    return back.replace('</div>', '') + '<span class="px-badge">⏱ <b id="blzClock">' + toArNum(Math.ceil(left / 1000)) + '</b></span><span class="px-badge">الصح ' + toArNum(g.score) + '</span><span class="px-badge">🔥 ' + toArNum(g.streak % STREAK) + '/' + toArNum(STREAK) + '</span></div>' +
      '<div class="px-bar"><i id="blzBar" style="width:' + Math.min(100, left / (DUR * 1000) * 100) + '%"></i></div>' +
      '<div class="px-sub" style="text-align:center;min-height:1.7em;font-weight:800">' + escapeHTML(g.flash) + '</div>' +
      (q.verse ? '<div class="gm-verse">' + q.verse + '</div>' : '') + (q.hints ? '<ol class="gm-hints">' + q.hints.map(h => '<li>' + escapeHTML(h) + '</li>').join('') + '</ol>' : '') +
      '<p class="gm-q">' + escapeHTML(q.q) + '</p><div class="gm-opts">' +
      q.o.map((o, i) => '<button type="button" class="gm-opt' + (q.verse ? ' ar' : '') + (g.pick != null ? (o === q.a ? ' right' : o === g.pick ? ' wrong' : '') : '') + '" data-bz="o' + i + '"' + (g.pick != null ? ' disabled' : '') + '>' + escapeHTML(o) + '</button>').join('') + '</div>';
  }
  const _v = pxGamesView;
  pxGamesView = function (stu) {
    if (pxG.mode === 'blz' && pxG.blz && stu && stu.size) return view(stu);
    const h = _v.apply(this, arguments);
    if (pxG.mode !== 'hub' || typeof h !== 'string') return h;
    const mk = '<button type="button" class="gm-tile" data-gm="ln">', i = h.indexOf(mk);
    if (i < 0) return h;
    return h.slice(0, i) + '<button type="button" class="gm-tile wide" data-gm="blz"><b>⚡ تحدّي الدقيقة <span class="px-badge info">جديد</span></b><span>' + toArNum(DUR) + ' ثانية، أسئلة منوّعة، وكل ' + toArNum(STREAK) + ' صح متتالية تزيد وقتك</span></button>' + (boardHtml() ? '<div data-blzboard style="grid-column:1/-1">' + boardHtml() + '</div>' : '') + h.slice(i);
  };
  const _gs = gmStart;
  gmStart = function (m) { if (m === 'blz') { init(); return; } stop(); return _gs.apply(this, arguments); };
  document.addEventListener('click', e => {
    const t = e.target; if (!t || !t.closest || !t.closest('#pxBody')) return;
    const b = t.closest('[data-bz]'); if (!b) return;
    const v = b.dataset.bz;
    if (v === 'start') start(); else if (/^o\d+$/.test(v)) answer(Number(v.slice(1)));
  });
})();

/* ===== v254: ألعاب جديدة: 🎯 الأقرب؟ · 🔗 سلسلة السور · ✔✖ صح أم خطأ — من بيانات السور (الترتيب وعدد الآيات) وحقائق أساسية متفق عليها ===== */
(function () {
  if (typeof pxGamesView !== 'function' || typeof gmStart !== 'function') return;
  const MODES = ['est', 'chn', 'tf', 'grp'];
  const rnd = n => Math.floor(Math.random() * n), pick = a => a[rnd(a.length)];
  const shuf = a => { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = rnd(i + 1); [r[i], r[j]] = [r[j], r[i]]; } return r; };
  const SU = () => ALL_114_SURAHS;
  const TEACH = () => typeof STU === 'undefined';
  const sn = s => 'سورة ' + s[1];
  const topBar = t => '<div class="gm-top"><button type="button" class="secondary" data-gm="hub">رجوع</button><span class="px-badge">' + t + '</span>';
  const back = t => topBar(t) + '</div>';
  const bestGet = k => { const n = parseInt(safeStorageGet(k) || '0', 10); return isNaN(n) ? 0 : n; };
  const finish = (stu, title, big, lines, win, why, again) => back(title).replace(/<\/div>$/, '') + '<span class="px-badge info">النتيجة</span></div>' + gmStuBar(stu) +
    '<div class="px-card gm-res"><div class="big">' + big + '</div>' + lines.map(l => '<div class="px-sub">' + l + '</div>').join('') + '</div>' +
    (win ? gmAwardBtn(stu, why) : '') + '<button type="button" class="secondary" data-gm="' + again + '">العب مرة أخرى</button>';

  /* ---------- 🎯 الأقرب؟ (لوحدك · على جهاز واحد · غرفة بالكود) ---------- */
  const TIERS = [[3, 12], [13, 40], [41, 90], [91, 150], [151, 286]], EST_WIN = 10, ES_MAX = 6;
  const CODE_AL = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', RK = 'est_room', MED = ['🥇', '🥈', '🥉'];
  const hashS = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const prng = seed => { let a = hashS(String(seed)); return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  function rsFor(seed) { /* نفس الكود = نفس السور بنفس الترتيب على أي جهاز */
    const r = prng(seed), p = a => a[Math.floor(r() * a.length)];
    const picks = TIERS.map(t => p(SU().filter(s => s[2] >= t[0] && s[2] <= t[1])));
    for (let i = picks.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [picks[i], picks[j]] = [picks[j], picks[i]]; }
    return picks;
  }
  const newCode = () => { let c = ''; for (let i = 0; i < 6; i++) c += CODE_AL[rnd(CODE_AL.length)]; return c; };
  const clean = s => String(s || '').replace(/\s+/g, ' ').trim().slice(0, 14);
  const b64e = o => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const b64d = s => JSON.parse(decodeURIComponent(escape(atob(String(s).replace(/-/g, '+').replace(/_/g, '/')))));
  const roomLoad = () => { try { const o = JSON.parse(safeStorageGet(RK) || 'null'); return (o && /^[A-Z2-9]{6}$/.test(o.code) && Array.isArray(o.board)) ? o : null; } catch (e) { return null; } };
  const roomSave = o => safeStorageSet(RK, JSON.stringify(o));
  const toast = m => { try { if (typeof showToast === 'function') showToast(m); } catch (e) {} };
  function estStars(a, v) {
    const e = Math.abs(a - v);
    return e <= Math.max(1, Math.round(a * 0.1)) ? 3 : e <= Math.max(2, Math.round(a * 0.25)) ? 2 : e <= Math.max(4, Math.round(a * 0.5)) ? 1 : 0;
  }
  function score(rs, gs) { let s = 0, e = 0; rs.forEach((r, i) => { s += estStars(r[2], gs[i]); e += Math.abs(r[2] - gs[i]); }); return { s, e }; }
  function rank(list) {
    const a = list.slice().sort((x, y) => y.s - x.s || x.e - y.e || x.n.localeCompare(y.n, 'ar')); let rk = 0;
    a.forEach((x, i) => { if (!i || x.s !== a[i - 1].s || x.e !== a[i - 1].e) rk = i + 1; x.rk = rk; }); return a;
  }
  const rankRow = x => '<div style="display:flex;justify-content:space-between;gap:8px;padding:7px 10px;border-radius:12px;margin-top:4px;background:' + (x.rk === 1 ? '#fff3d6' : '#faf5f6') + '"><span>' + (MED[x.rk - 1] || toArNum(x.rk)) + ' ' + escapeHTML(x.n) + '</span><b>' + toArNum(x.s) + ' ⭐</b></div>';
  const stack = html => '<div style="display:grid;gap:10px;margin-top:10px">' + html + '</div>';
  const inputStyle = 'width:100%;padding:12px;border-radius:12px;border:2px solid #d9c9a8;font:inherit;font-size:16px;box-sizing:border-box';
  const val = id => { const e = document.getElementById(id); return e ? e.value : ''; };
  const TTL = '🎯 الأقرب؟';

  function estMenu() { pxG.mode = 'est'; pxG.est = { kind: 'menu' }; renderPoints(); }
  function soloStart(room) {
    const seed = room ? room.code : Math.random().toString(36).slice(2);
    pxG.mode = 'est'; pxG.est = { kind: 'solo', rs: rsFor(seed), i: 0, val: 50, ph: 'ask', stars: 0, err: 0, gs: [], last: null, done: false, room: room || null, added: false };
    renderPoints();
  }
  const guessUI = (r, who) => '<p class="gm-q">' + (who ? escapeHTML(who) + '، ' : '') + 'كم عدد آيات <b>' + escapeHTML(sn(r)) + '</b>؟</p><div class="px-card gm-res"><div class="big" id="esVal">' + toArNum(50) + '</div><input type="range" id="esRange" min="1" max="300" step="1" value="50" style="width:100%" aria-label="تخمين عدد الآيات"></div>' +
    '<div class="gm-opts"><button type="button" class="gm-opt" data-es="-10">−١٠</button><button type="button" class="gm-opt" data-es="-1">−١</button><button type="button" class="gm-opt" data-es="1">+١</button><button type="button" class="gm-opt" data-es="10">+١٠</button></div>' +
    '<button type="button" data-es="ok" style="width:100%">ثبّت إجابتي</button>';

  /* القائمة */
  function menuView() {
    const rm = roomLoad();
    return back(TTL) + '<div class="px-card gm-res"><div class="px-sub" style="line-height:1.9">خمّن عدد آيات السورة: كلما اقتربت زادت نجومك. اختر طريقة اللعب:</div></div>' +
      stack('<button type="button" data-es="solo">🎯 لوحدك (نقاط ومكافأة)</button><button type="button" class="secondary" data-es="hot">👥 سوا على جهاز واحد</button><button type="button" class="secondary" data-es="rmenu">🔑 غرفة بالكود مع أصحابك' + (rm ? ' (غرفتك ' + rm.code + ')' : '') + '</button>');
  }

  /* ---------- سوا على جهاز واحد ---------- */
  function hotSetup() {
    const g = pxG.est, names = g.names, chips = TEACH() ? (() => { try { return [...pxCompute().values()].map(s => s.name); } catch (e) { return []; } })() : [];
    return back(TTL) + '<div class="px-card gm-res"><div class="px-sub" style="line-height:1.9">اكتبوا الأسماء (٢ إلى ' + toArNum(ES_MAX) + ' لاعبين). الجهاز يتمرّر بينكم، وكل واحد يخمّن في دوره من غير ما يشوف تخمين غيره.</div></div>' +
      stack(names.map((n, i) => '<input class="es-name" maxlength="14" placeholder="اسم اللاعب ' + toArNum(i + 1) + '" value="' + escapeHTML(n) + '" style="' + inputStyle + '">').join('')) +
      (chips.length ? '<div class="px-sub" style="margin-top:8px">أو اضغط على اسم طالب:</div><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:4px">' + chips.slice(0, 40).map((c, i) => '<button type="button" class="secondary" data-es="hpick:' + i + '" style="padding:6px 10px">' + escapeHTML(c) + '</button>').join('') + '</div>' : '') +
      stack((names.length < ES_MAX ? '<button type="button" class="secondary" data-es="hadd">+ إضافة لاعب</button>' : '') + (names.length > 2 ? '<button type="button" class="secondary" data-es="hdel">− إزالة آخر لاعب</button>' : '') + '<button type="button" data-es="hgo">ابدأ اللعب</button>') +
      (g.msg ? '<div class="px-sub" style="margin-top:8px;color:#c62828">' + escapeHTML(g.msg) + '</div>' : '');
  }
  function hotView(stu) {
    const g = pxG.est;
    if (g.ph === 'setup') return hotSetup();
    const head = topBar(TTL) + '<span class="px-badge">' + toArNum(g.round + 1) + ' / ' + toArNum(g.rs.length) + '</span><span class="px-badge">👥 ' + toArNum(g.players.length) + '</span></div>';
    if (g.ph === 'cover') { const p = g.players[g.turn]; return head + '<div class="px-card gm-res"><div class="big">🔒</div><div class="px-sub" style="font-size:18px;line-height:1.9">مرّر الجهاز إلى<br><b style="font-size:26px">' + escapeHTML(p.n) + '</b></div></div><button type="button" data-es="hready" style="width:100%">جاهز، أرني السؤال</button>'; }
    if (g.ph === 'guess') return head + guessUI(g.rs[g.round], g.players[g.turn].n).replace('id="esVal">' + toArNum(50), 'id="esVal">' + toArNum(g.val));
    if (g.ph === 'rev') {
      const r = g.rs[g.round], rows = rank(g.cur.map(c => ({ n: c.n, s: c.s, e: Math.abs(r[2] - c.v), v: c.v })));
      return head + '<p class="gm-q">عدد آيات <b>' + escapeHTML(sn(r)) + '</b> هو <b>' + toArNum(r[2]) + '</b></p>' + rows.map(x => '<div style="display:flex;justify-content:space-between;gap:8px;padding:7px 10px;border-radius:12px;margin-top:4px;background:' + (x.rk === 1 ? '#fff3d6' : '#faf5f6') + '"><span>' + (MED[x.rk - 1] || toArNum(x.rk)) + ' ' + escapeHTML(x.n) + ' · خمّن ' + toArNum(x.v) + '</span><b>' + '⭐'.repeat(x.s) + (x.s ? '' : '—') + '</b></div>').join('') +
        '<button type="button" data-es="hnext" style="width:100%;margin-top:10px">' + (g.round + 1 >= g.rs.length ? 'عرض الترتيب النهائي' : 'الجولة التالية') + '</button>';
    }
    const rows = rank(g.players.map(p => ({ n: p.n, s: p.s, e: p.e }))), top = rows.filter(x => x.rk === 1);
    return back(TTL).replace(/<\/div>$/, '') + '<span class="px-badge info">الترتيب النهائي</span></div><div class="px-card gm-res"><div class="big">🏆</div><div class="px-sub"><b>' + (top.length === 1 ? 'الفائز: ' + escapeHTML(top[0].n) : 'تعادل: ' + top.map(x => escapeHTML(x.n)).join(' و')) + '</b></div></div>' + rows.map(rankRow).join('') +
      (TEACH() ? gmStuBar(stu) + gmAwardBtn(stu, 'الأقرب (غرفة)') : '') + stack('<button type="button" data-es="hagain">العبوا مرة أخرى بنفس اللاعبين</button><button type="button" class="secondary" data-es="esmenu">قائمة الأقرب</button>');
  }
  function hotAct(v) {
    const g = pxG.est;
    const readNames = () => { const ins = [...document.querySelectorAll('#pxBody .es-name')]; if (ins.length) g.names = ins.map(i => clean(i.value)); };
    if (v === 'hadd') { readNames(); if (g.names.length < ES_MAX) g.names.push(''); g.msg = ''; renderPoints(); }
    else if (v === 'hdel') { readNames(); if (g.names.length > 2) g.names.pop(); g.msg = ''; renderPoints(); }
    else if (v.startsWith('hpick:')) {
      readNames(); let chips = []; try { chips = [...pxCompute().values()].map(s => s.name); } catch (e) {}
      const nm = chips[Number(v.slice(6))]; if (nm && !g.names.includes(clean(nm))) { const k = g.names.findIndex(n => !n); if (k >= 0) g.names[k] = clean(nm); else if (g.names.length < ES_MAX) g.names.push(clean(nm)); }
      g.msg = ''; renderPoints();
    }
    else if (v === 'hgo') {
      readNames(); const ns = g.names.filter(Boolean);
      if (ns.length < 2) { g.msg = 'اكتبوا اسمين على الأقل'; renderPoints(); return; }
      if (new Set(ns).size !== ns.length) { g.msg = 'الأسماء لازم تكون مختلفة'; renderPoints(); return; }
      g.players = ns.map(n => ({ n, s: 0, e: 0 })); g.rs = rsFor(Math.random().toString(36).slice(2)); g.round = 0; g.turn = 0; g.cur = []; g.val = 50; g.ph = 'cover'; g.msg = ''; renderPoints();
    }
    else if (v === 'hready' && g.ph === 'cover') { g.val = 50; g.ph = 'guess'; renderPoints(); }
    else if (v === 'ok' && g.ph === 'guess') {
      const r = g.rs[g.round], p = g.players[g.turn], s = estStars(r[2], g.val); p.s += s; p.e += Math.abs(r[2] - g.val); g.cur.push({ n: p.n, v: g.val, s });
      g.turn++; if (g.turn >= g.players.length) g.ph = 'rev'; else g.ph = 'cover'; renderPoints();
    }
    else if (v === 'hnext' && g.ph === 'rev') { g.round++; g.turn = 0; g.cur = []; g.ph = g.round >= g.rs.length ? 'final' : 'cover'; renderPoints(); }
    else if (v === 'hagain' && g.ph === 'final') { g.players.forEach(p => { p.s = 0; p.e = 0; }); g.rs = rsFor(Math.random().toString(36).slice(2)); g.round = 0; g.turn = 0; g.cur = []; g.ph = 'cover'; renderPoints(); }
  }

  /* ---------- غرفة بالكود ---------- */
  function rmenuView() {
    const rm = roomLoad();
    return back(TTL) + '<div class="px-card gm-res"><div class="px-sub" style="line-height:1.9">كل اللاعبين يلعبون <b>نفس الأسئلة</b> بنفس الكود، كل واحد على جهازه وفي الوقت اللي يناسبه، ثم يرسل نتيجته برسالة لصاحب الغرفة فيجمعها في ترتيب واحد.</div></div>' +
      stack((rm ? '<button type="button" data-es="rresume">↩️ ارجع لغرفتي (' + rm.code + ' · ' + toArNum(rm.board.length) + ' لاعب)</button>' : '') + '<button type="button" ' + (rm ? 'class="secondary" ' : '') + 'data-es="rnew">➕ أنشئ غرفة جديدة</button><button type="button" class="secondary" data-es="rjoin">🔑 انضم بكود</button><button type="button" class="secondary" data-es="esmenu">رجوع</button>');
  }
  function nameForm(title, withCode, btn, act) {
    const g = pxG.est;
    return back(TTL) + '<div class="px-card gm-res"><div class="px-sub"><b>' + title + '</b></div></div>' +
      stack((withCode ? '<input id="esCode" maxlength="20" placeholder="كود الغرفة (٦ حروف وأرقام)" autocapitalize="characters" style="' + inputStyle + ';text-align:center;letter-spacing:4px;direction:ltr" value="' + escapeHTML(g.codeIn || '') + '">' : '') +
        '<input id="esName" maxlength="14" placeholder="اسمك" style="' + inputStyle + '" value="' + escapeHTML(g.nameIn || '') + '"><button type="button" data-es="' + act + '">' + btn + '</button><button type="button" class="secondary" data-es="rmenu">رجوع</button>') +
      (g.msg ? '<div class="px-sub" style="margin-top:8px;color:#c62828">' + escapeHTML(g.msg) + '</div>' : '');
  }
  const inviteText = code => '🎯 تعال نلعب «الأقرب؟» في تِبيان!\nافتح التطبيق ← الألعاب ← الأقرب؟ ← غرفة بالكود ← انضم بكود، وأدخل الكود: ' + code + '\nكلنا هنلعب نفس الأسئلة ونشوف مين الأقرب 💪';
  function lobbyView() {
    const g = pxG.est, rm = roomLoad(); if (!rm) { return menuView(); }
    const rows = rank(rm.board.map(b => ({ n: b.n, s: b.s, e: b.e })));
    const hostPlayed = rm.board.some(b => b.n === rm.host);
    return back(TTL).replace(/<\/div>$/, '') + '<span class="px-badge">🔑 غرفتك</span></div><div class="px-card gm-res"><div class="px-sub">كود الغرفة</div><div class="big" style="letter-spacing:6px;direction:ltr">' + rm.code + '</div></div>' +
      stack('<button type="button" data-es="rinvite">📲 ادعُ أصحابك على واتساب</button>' + (hostPlayed ? '' : '<button type="button" class="secondary" data-es="rplay">🎯 العب جولتك (' + escapeHTML(rm.host) + ')</button>')) +
      '<div class="px-card" style="margin-top:10px"><b>الترتيب (' + toArNum(rows.length) + ')</b>' + (rows.length ? rows.map(rankRow).join('') : '<div class="px-sub" style="margin-top:6px">لسه محدش أرسل نتيجته.</div>') + '</div>' +
      '<div class="px-card"><b>أضف نتيجة صديق</b><div class="px-sub" style="margin:4px 0">ألصق رسالة النتيجة اللي وصلتك منه:</div><textarea id="esPaste" rows="3" placeholder="🎯 نتيجتي في «الأقرب؟» ... EST1.xxxx" style="' + inputStyle + ';direction:ltr;text-align:left"></textarea><button type="button" data-es="radd" style="width:100%;margin-top:8px">أضف للترتيب</button>' + (g.msg ? '<div class="px-sub" style="margin-top:6px;color:' + (g.ok ? '#2e7d32' : '#c62828') + '">' + escapeHTML(g.msg) + '</div>' : '') + '</div>' +
      stack('<button type="button" class="secondary" data-es="rend">إنهاء الغرفة ومسحها</button><button type="button" class="secondary" data-es="esmenu">رجوع</button>');
  }
  function addResult(rm, text) {
    const m = /EST1\.([A-Za-z0-9_-]+)/.exec(String(text || '')); if (!m) return 'لم أجد كود النتيجة في الرسالة';
    let o; try { o = b64d(m[1]); } catch (e) { return 'كود النتيجة تالف، اطلب منه إعادة الإرسال'; }
    if (!o || o.c !== rm.code) return 'الكود ده لغرفة تانية';
    const n = clean(o.n), gs = Array.isArray(o.g) ? o.g.map(Number) : [];
    if (!n || gs.length !== 5 || gs.some(x => !(x >= 1 && x <= 300) || x !== Math.floor(x))) return 'بيانات النتيجة غير صالحة';
    const sc = score(rsFor(rm.code), gs), i = rm.board.findIndex(b => b.n === n);
    const e = { n, g: gs, s: sc.s, e: sc.e };
    if (i >= 0) { if (rm.board[i].s > e.s || (rm.board[i].s === e.s && rm.board[i].e <= e.e)) return n + ' موجود بنتيجة أفضل أو مساوية'; rm.board[i] = e; } else rm.board.push(e);
    if (rm.board.length > 60) rm.board = rm.board.slice(-60);
    roomSave(rm); return { n, s: sc.s };
  }
  function roomFinal(g) {
    const rm = roomLoad(), me = g.room;
    const payload = { c: me.code, n: me.name, g: g.gs }, code = 'EST1.' + b64e(payload);
    g.share = '🎯 نتيجتي في «الأقرب؟» (غرفة ' + me.code + ')\n' + me.name + ': ⭐ ' + toArNum(g.stars) + ' من ' + toArNum(15) + '\nللصق عند صاحب الغرفة:\n' + code;
    if (me.role === 'host' && rm && !g.added) { g.added = true; addResult(rm, code); }
    return back(TTL).replace(/<\/div>$/, '') + '<span class="px-badge info">نتيجتك</span></div><div class="px-card gm-res"><div class="big">' + toArNum(g.stars) + ' / ' + toArNum(15) + '</div><div class="px-sub">' + escapeHTML(me.name) + ' · غرفة ' + me.code + '</div></div>' +
      (me.role === 'host' ? stack('<button type="button" data-es="rresume">↩️ ارجع لغرفتي وشوف الترتيب</button>') : '<div class="px-sub" style="margin:8px 0;line-height:1.8">أرسل نتيجتك لصاحب الغرفة ليضيفها للترتيب:</div>' + stack('<button type="button" data-es="rshare">📲 أرسل النتيجة على واتساب</button><button type="button" class="secondary" data-es="rcopy">📋 انسخ رسالة النتيجة</button><button type="button" class="secondary" data-es="esmenu">قائمة الأقرب</button>'));
  }

  function roomAct(v) {
    const g = pxG.est;
    if (v === 'rmenu') { pxG.est = { kind: 'rmenu' }; renderPoints(); }
    else if (v === 'rnew') { pxG.est = { kind: 'rhost', msg: '' }; renderPoints(); }
    else if (v === 'rjoin') { pxG.est = { kind: 'rjoinf', msg: '' }; renderPoints(); }
    else if (v === 'rcreate') {
      const name = clean(val('esName')); if (!name) { g.nameIn = ''; g.msg = 'اكتب اسمك'; renderPoints(); return; }
      roomSave({ code: newCode(), host: name, board: [], t: Date.now() }); pxG.est = { kind: 'lobby', msg: '' }; renderPoints();
    }
    else if (v === 'rresume') { if (roomLoad()) { pxG.est = { kind: 'lobby', msg: '' }; renderPoints(); } else { pxG.est = { kind: 'rmenu' }; renderPoints(); } }
    else if (v === 'rgo') {
      const code = val('esCode').toUpperCase().replace(/[^A-Z2-9]/g, ''), name = clean(val('esName'));
      g.codeIn = code; g.nameIn = name;
      if (!/^[A-Z2-9]{6}$/.test(code)) { g.msg = 'الكود لازم يكون ٦ حروف وأرقام'; renderPoints(); return; }
      if (!name) { g.msg = 'اكتب اسمك'; renderPoints(); return; }
      soloStart({ code, name, role: 'guest' });
    }
    else if (v === 'rplay') { const rm = roomLoad(); if (rm) soloStart({ code: rm.code, name: rm.host, role: 'host' }); }
    else if (v === 'rinvite') { const rm = roomLoad(); if (rm) { try { window.open('https://wa.me/?text=' + encodeURIComponent(inviteText(rm.code)), '_blank'); } catch (e) {} } }
    else if (v === 'radd') {
      const rm = roomLoad(); if (!rm) return; const r = addResult(rm, val('esPaste'));
      if (typeof r === 'string') { g.ok = false; g.msg = r; } else { g.ok = true; g.msg = '✔ أُضيفت نتيجة ' + r.n + ' (' + toArNum(r.s) + ' نجمة)'; }
      renderPoints();
    }
    else if (v === 'rend') { if (confirm0()) { safeStorageSet(RK, ''); pxG.est = { kind: 'rmenu' }; renderPoints(); } }
    else if (v === 'rshare') { if (g.share) { try { window.open('https://wa.me/?text=' + encodeURIComponent(g.share), '_blank'); } catch (e) {} } }
    else if (v === 'rcopy') { if (g.share) { try { navigator.clipboard.writeText(g.share).then(() => toast('تم نسخ رسالة النتيجة'), () => toast('تعذّر النسخ، استخدم زر واتساب')); } catch (e) { toast('تعذّر النسخ، استخدم زر واتساب'); } } }
  }
  const confirm0 = () => { try { return window.confirm('هتمسح الغرفة وكل النتائج اللي جمعتها. متأكد؟'); } catch (e) { return true; } };

  /* ---------- الفردي + التوجيه ---------- */
  function estView(stu) {
    const g = pxG.est;
    if (g.kind === 'menu') return menuView();
    if (g.kind === 'hot') return hotView(stu);
    if (g.kind === 'rmenu') return rmenuView();
    if (g.kind === 'rhost') return nameForm('اكتب اسمك لتنشئ الغرفة', false, 'أنشئ الغرفة', 'rcreate');
    if (g.kind === 'rjoinf') return nameForm('أدخل كود الغرفة واسمك', true, 'ابدأ اللعب', 'rgo');
    if (g.kind === 'lobby') return lobbyView();
    if (g.done) {
      if (g.room) return roomFinal(g);
      const win = g.stars >= EST_WIN;
      return finish(stu, TTL, toArNum(g.stars) + ' / ' + toArNum(15), ['نجومك في ' + toArNum(g.rs.length) + ' سور', g.stars >= 13 ? '<b>🥇 تقدير ممتاز</b>' : win ? 'أحسنت، يستحق مكافأة' : 'محاولة جيدة، جرّب مرة أخرى'], win, 'الأقرب', 'est').replace('data-gm="est">العب مرة أخرى', 'data-es="solo">العب مرة أخرى');
    }
    const r = g.rs[g.i], head = topBar(TTL) + '<span class="px-badge">' + toArNum(g.i + 1) + ' / ' + toArNum(g.rs.length) + '</span><span class="px-badge">⭐ ' + toArNum(g.stars) + '</span>' + (g.room ? '<span class="px-badge">🔑 ' + g.room.code + '</span>' : '') + '</div>';
    if (g.ph === 'rev') {
      const st = g.last;
      return head + '<p class="gm-q">عدد آيات <b>' + escapeHTML(sn(r)) + '</b> هو <b>' + toArNum(r[2]) + '</b></p><div class="px-card gm-res"><div class="big">' + '⭐'.repeat(st.s) + (st.s ? '' : '—') + '</div><div class="px-sub">تخمينك: ' + toArNum(st.v) + (st.v === r[2] ? ' · بالضبط!' : ' · الفرق ' + toArNum(Math.abs(st.v - r[2]))) + '</div></div><button type="button" data-es="next" style="width:100%">' + (g.i + 1 >= g.rs.length ? 'عرض النتيجة' : 'التالي') + '</button>';
    }
    return head + guessUI(r, '').replace('id="esVal">' + toArNum(50), 'id="esVal">' + toArNum(g.val)).replace('value="50"', 'value="' + g.val + '"') + '<div class="px-sub" style="text-align:center;margin-top:6px">كلما اقتربت من العدد الصحيح زادت نجومك (حتى ٣)</div>';
  }
  function estSet(v) {
    const g = pxG.est; if (!g || (g.ph !== 'ask' && g.ph !== 'guess')) return;
    g.val = Math.min(300, Math.max(1, Math.round(v)));
    const a = document.getElementById('esVal'), b = document.getElementById('esRange');
    if (a) a.textContent = toArNum(g.val); if (b) b.value = g.val;
  }
  function estAct(v) {
    const g = pxG.est; if (!g) return;
    if (v === 'esmenu') { estMenu(); return; }
    if (v === 'solo') { soloStart(null); return; }
    if (v === 'hot') { pxG.est = { kind: 'hot', ph: 'setup', names: ['', ''], msg: '' }; renderPoints(); return; }
    if (v === 'rmenu' || v === 'rnew' || v === 'rjoin' || v === 'rcreate' || v === 'rresume' || v === 'rgo' || v === 'rplay' || v === 'rinvite' || v === 'radd' || v === 'rend' || v === 'rshare' || v === 'rcopy') { roomAct(v); return; }
    if (g.kind === 'hot') { if (/^-?\d+$/.test(v)) estSet(g.val + Number(v)); else hotAct(v); return; }
    if (g.kind !== 'solo') return;
    if (v === 'ok' && g.ph === 'ask') { const r = g.rs[g.i], s = estStars(r[2], g.val); g.stars += s; g.err += Math.abs(r[2] - g.val); g.gs.push(g.val); g.last = { v: g.val, s }; g.ph = 'rev'; renderPoints(); }
    else if (v === 'next' && g.ph === 'rev') { g.i++; g.val = 50; g.ph = 'ask'; if (g.i >= g.rs.length) g.done = true; renderPoints(); }
    else if (/^-?\d+$/.test(v)) estSet(g.val + Number(v));
  }

  /* ---------- 🔗 سلسلة السور ---------- */
  const CH_WIN = 8;
  function chMake(g) {
    const n = SU().length, dirs = []; if (g.cur < n) dirs.push('next', 'next'); if (g.cur > 1) dirs.push('prev');
    const dir = pick(dirs), ans = dir === 'next' ? g.cur + 1 : g.cur - 1;
    const near = []; for (let k = g.cur - 5; k <= g.cur + 5; k++) if (k >= 1 && k <= n && k !== g.cur && k !== ans) near.push(k);
    const far = []; for (let k = 1; k <= n; k++) if (k !== g.cur && k !== ans && !near.includes(k)) far.push(k);
    const ds = shuf(near).slice(0, 2); shuf(far).forEach(k => { if (ds.length < 3) ds.push(k); });
    g.q = { dir, ans, opts: shuf([ans].concat(ds)) }; g.pick = null;
  }
  function chInit() {
    const g = { cur: 2 + rnd(99), lives: 2, score: 0, pick: null, q: null, over: false, best0: bestGet('chn_best') };
    chMake(g); pxG.mode = 'chn'; pxG.chn = g; renderPoints();
  }
  function chView(stu) {
    const g = pxG.chn, ttl = '🔗 سلسلة السور';
    if (g.over) {
      const win = g.score >= CH_WIN, nb = g.score > g.best0 && g.score > 0;
      return finish(stu, ttl, toArNum(g.score), ['سورة متتالية صحيحة', nb ? '<b>🎉 رقم قياسي جديد!</b>' : (g.best0 ? 'أفضل رقم لك: ' + toArNum(g.best0) : ''), win ? 'ممتاز، يستحق مكافأة' : 'محاولة جيدة، جرّب مرة أخرى'].filter(Boolean), win, 'سلسلة السور', 'chn');
    }
    const cs = SU()[g.cur - 1], q = g.q;
    return topBar(ttl) + '<span class="px-badge">' + '❤️'.repeat(g.lives) + (g.lives < 2 ? '🤍'.repeat(2 - g.lives) : '') + '</span><span class="px-badge">🔗 ' + toArNum(g.score) + '</span></div>' +
      '<div class="px-card gm-res"><div class="px-sub">السورة الحالية</div><div class="big">' + toArNum(cs[0]) + '</div><div class="px-sub"><b>' + escapeHTML(sn(cs)) + '</b></div></div>' +
      '<p class="gm-q">ما السورة التي ' + (q.dir === 'next' ? 'تأتي بعدها' : 'تأتي قبلها') + ' مباشرة في المصحف؟</p><div class="gm-opts">' +
      q.opts.map((k, i) => '<button type="button" class="gm-opt' + (g.pick != null ? (k === q.ans ? ' right' : k === g.pick ? ' wrong' : '') : '') + '" data-ch="o' + i + '"' + (g.pick != null ? ' disabled' : '') + '>' + escapeHTML(SU()[k - 1][1]) + '</button>').join('') + '</div>';
  }
  function chAnswer(i) {
    const g = pxG.chn; if (!g || g.over || g.pick != null) return;
    const q = g.q; if (i < 0 || i >= q.opts.length) return;
    g.pick = q.opts[i]; const ok = g.pick === q.ans;
    if (ok) g.score++; else g.lives--;
    renderPoints();
    setTimeout(() => {
      if (pxG.chn !== g || g.over) return;
      if (g.lives <= 0) { g.over = true; if (g.score > g.best0) safeStorageSet('chn_best', String(g.score)); renderPoints(); return; }
      g.cur = q.ans; chMake(g); renderPoints();
    }, ok ? 450 : 1100);
  }

  /* ---------- ✔✖ صح أم خطأ ---------- */
  const TF_WIN = 8;
  const BASIC = [
    ['عدد الصلوات المفروضة في اليوم والليلة خمس صلوات', 1, ''], ['صلاة الفجر ركعتان', 1, ''], ['صلاة الفجر أربع ركعات', 0, 'صلاة الفجر ركعتان'],
    ['صلاة الظهر أربع ركعات', 1, ''], ['صلاة المغرب ثلاث ركعات', 1, ''], ['صلاة المغرب أربع ركعات', 0, 'صلاة المغرب ثلاث ركعات'],
    ['صلاة العصر أربع ركعات', 1, ''], ['صلاة العشاء ركعتان', 0, 'صلاة العشاء أربع ركعات'], ['أركان الإسلام خمسة', 1, ''],
    ['أركان الإيمان ستة', 1, ''], ['أركان الإيمان خمسة', 0, 'أركان الإيمان ستة'], ['صيام شهر رمضان من أركان الإسلام', 1, ''],
    ['الزكاة من أركان الإسلام', 1, ''], ['الحج من أركان الإسلام', 1, ''], ['شهر رمضان هو الشهر التاسع في السنة الهجرية', 1, ''],
    ['شهر رمضان هو الشهر الأول في السنة الهجرية', 0, 'الشهر الأول في السنة الهجرية هو المحرّم'], ['ذو الحجة هو آخر شهور السنة الهجرية', 1, ''],
    ['عدد سور القرآن الكريم مئة وأربع عشرة سورة', 1, ''], ['عدد سور القرآن الكريم مئة وعشرون سورة', 0, 'عدد سور القرآن مئة وأربع عشرة سورة'],
    ['أول سورة في المصحف هي سورة الفاتحة', 1, ''], ['أول سورة في المصحف هي سورة البقرة', 0, 'أول سورة في المصحف هي الفاتحة']
  ];
  function tfData() {
    const S = SU(), t = rnd(4), truth = rnd(2);
    if (t === 0) { const s = pick(S); let n = s[0]; if (!truth) { do { n = Math.max(1, Math.min(114, s[0] + (rnd(2) ? 1 : -1) * (1 + rnd(8)))); } while (n === s[0]); } return [sn(s) + ' ترتيبها ' + toArNum(n) + ' في المصحف', truth, 'ترتيب ' + sn(s) + ': ' + toArNum(s[0])]; }
    if (t === 1) { const s = pick(S); let k = s[2]; if (!truth) { do { k = Math.max(1, s[2] + (rnd(2) ? 1 : -1) * (1 + rnd(Math.max(3, Math.round(s[2] * 0.2))))); } while (k === s[2]); } return ['عدد آيات ' + sn(s) + ' هو ' + toArNum(k), truth, 'عدد آيات ' + sn(s) + ': ' + toArNum(s[2])]; }
    let a, b; do { a = pick(S); b = pick(S); } while (a === b || a[2] === b[2]);
    if (t === 2) { const more = a[2] > b[2]; return ['عدد آيات ' + sn(a) + ' أكثر من عدد آيات ' + sn(b), more, sn(a) + ': ' + toArNum(a[2]) + ' آية، و' + sn(b) + ': ' + toArNum(b[2]) + ' آية']; }
    const bef = a[0] < b[0]; return [sn(a) + ' تأتي قبل ' + sn(b) + ' في المصحف', bef, 'ترتيب ' + sn(a) + ': ' + toArNum(a[0]) + '، وترتيب ' + sn(b) + ': ' + toArNum(b[0])];
  }
  function tfInit() {
    const qs = [], seen = new Set();
    const add = q => { if (!seen.has(q[0])) { seen.add(q[0]); qs.push({ t: q[0], v: !!q[1], e: q[2] || '' }); return true; } return false; };
    shuf(BASIC).slice(0, 4).forEach(add);
    let guard = 0; while (qs.length < 10 && guard++ < 80) add(tfData());
    pxG.mode = 'tf'; pxG.tf = { qs: shuf(qs), i: 0, score: 0, streak: 0, pick: null, miss: [], done: false }; renderPoints();
  }
  function tfView(stu) {
    const g = pxG.tf, ttl = '✔✖ صح أم خطأ';
    if (g.done) {
      const win = g.score >= TF_WIN;
      const ms = g.miss.slice(0, 3).map(m => '<li>' + escapeHTML(m.t) + '<br><b>' + escapeHTML(m.e || (m.v ? 'العبارة صحيحة' : 'العبارة خاطئة')) + '</b></li>').join('');
      return finish(stu, ttl, toArNum(g.score) + ' / ' + toArNum(g.qs.length), [win ? 'ممتاز، يستحق مكافأة' : 'محاولة جيدة، جرّب مرة أخرى'], win, 'صح أم خطأ', 'tf').replace('</div></div>', '</div>' + (ms ? '<div class="px-sub" style="text-align:right;line-height:1.9;margin-top:8px">لتتعلّم من أخطائك:<ul style="margin:4px 0 0">' + ms + '</ul></div>' : '') + '</div>');
    }
    const q = g.qs[g.i], rv = g.pick != null, ok = rv && g.pick === q.v;
    const btn = (val, lab, col) => '<button type="button" class="gm-opt' + (rv ? (val === q.v ? ' right' : val === g.pick ? ' wrong' : '') : '') + '" data-tf="' + (val ? 1 : 0) + '" style="flex:1;font-size:20px;font-weight:800' + (rv ? '' : ';border-color:' + col) + '"' + (rv ? ' disabled' : '') + '>' + lab + '</button>';
    return topBar(ttl) + '<span class="px-badge">' + toArNum(g.i + 1) + ' / ' + toArNum(g.qs.length) + '</span><span class="px-badge">🔥 ' + toArNum(g.streak) + '</span></div>' +
      '<div class="px-card gm-res"><div class="gm-q" style="font-size:19px;line-height:1.9;margin:6px 0">' + escapeHTML(q.t) + '</div></div>' +
      '<div class="px-sub" style="text-align:center;min-height:2.6em;font-weight:800;line-height:1.7">' + (rv ? (ok ? 'أحسنت!' : escapeHTML(q.e || (q.v ? 'العبارة صحيحة' : 'العبارة خاطئة'))) : '') + '</div>' +
      '<div style="display:flex;gap:10px">' + btn(true, '✔ صح', '#2e7d32') + btn(false, '✖ خطأ', '#c62828') + '</div>';
  }
  function tfAnswer(v) {
    const g = pxG.tf; if (!g || g.done || g.pick != null) return;
    const q = g.qs[g.i]; g.pick = !!v;
    if (g.pick === q.v) { g.score++; g.streak++; } else { g.streak = 0; g.miss.push(q); }
    renderPoints();
    setTimeout(() => { if (pxG.tf !== g || g.done) return; g.i++; g.pick = null; if (g.i >= g.qs.length) g.done = true; renderPoints(); }, g.pick === q.v ? 500 : 1500);
  }

  /* ---------- 🏁 تحدّي الأصحاب: أي لعبة أسئلة تتلعب جماعي (جهاز واحد أو غرفة بالكود) ---------- */
  const GQ = 8, GRK = 'grp_room';
  const CATS = [
    ['quiz', 'سؤال وجواب', 'Q', '📖', 'q'], ['ln', 'ألقاب السور', 'L', '🏷️', 'q'], ['wh', 'مَن أنا؟', 'W', '🕵️', 'q'], ['qs', 'قصص القرآن', 'S', '📚', 'q'], ['tj', 'أحكام التجويد', 'T', '🗣️', 'q'], ['tf', 'صح أم خطأ', 'F', '✔✖', 'q'], ['mix', 'مختلط', 'M', '🎲', 'q'],
    ['pn', 'ما اسم الصورة؟', 'N', '🖼️', 'k'], ['pc', 'ما اللون؟', 'C', '🎨', 'k'], ['pk', 'كم عددها؟', 'P', '🔢', 'k'], ['po', 'أيهما مختلف؟', 'E', '🔍', 'k'], ['sh', 'ظل الصورة', 'D', '🌓', 'k'], ['sn', 'أصوات الحيوانات', 'U', '🔊', 'k'], ['lp', 'من الحرف للصورة', 'H', '🔤', 'k'], ['ak', 'أخلاق وآداب', 'K', '🤝', 'k'], ['ap', 'أكمل النمط', 'A', '🧩', 'k']
  ];
  const HOT_ONLY = [['sq', 'أحداث السيرة', '', '🕌', 't'], ['mm', 'مكي أم مدني؟', '', '🕋', 't'], ['mt', 'أكمل المتن', '', '📜', 't']]; /* لعبات المعلم: جهاز واحد فقط (إعداداتها بتختلف بين الأجهزة) */
  const catOf = id => CATS.concat(HOT_ONLY).find(c => c[0] === id);
  const catName = id => { const c = catOf(id); return c ? c[3] + ' ' + c[1] : id; };
  function withSeed(seed, fn) { const o = Math.random; Math.random = prng(seed); try { return fn(); } finally { Math.random = o; } }
  function capture(m) { /* بنشغّل اللعبة الأصلية على صامت ونقرأ أسئلتها، من غير ما نعرض حاجة */
    const save = { mode: pxG.mode, quiz: pxG.quiz }, rp = renderPoints; let out = null;
    renderPoints = function () {};
    try { pxG.quiz = null; gmStart(m); out = (pxG.mode === 'quiz' && pxG.quiz && Array.isArray(pxG.quiz.qs)) ? pxG.quiz.qs : null; } catch (e) { out = null; }
    finally { renderPoints = rp; pxG.mode = save.mode; pxG.quiz = save.quiz; }
    return out;
  }
  function tfQs() {
    const out = [], seen = new Set(), add = q => { if (!seen.has(q[0])) { seen.add(q[0]); out.push({ q: q[0], a: q[1] ? '✔ صح' : '✖ خطأ', o: ['✔ صح', '✖ خطأ'] }); } };
    shuf(BASIC).slice(0, 3).forEach(add); let n = 0; while (out.length < GQ && n++ < 80) add(tfData());
    return shuf(out);
  }
  function build(cat, seed) {
    return withSeed(seed, () => {
      const out = [], seen = new Set();
      const add = q => {
        if (!q || !Array.isArray(q.o) || q.o.length < 2 || !q.o.includes(q.a)) return;
        const k = q.q + '|' + q.a + '|' + (q.verse || ''); if (seen.has(k)) return; seen.add(k);
        out.push({ q: String(q.q), a: q.a, o: q.o.slice(), verse: q.verse || '', hints: q.hints || null, big: !!q.big });
      };
      const mk = c => c === 'tf' ? tfQs() : (capture(c) || []);
      if (cat === 'mix') { const ord = ['quiz', 'ln', 'qs', 'tj', 'wh', 'tf']; for (let r = 0; r < 6 && out.length < GQ; r++) ord.forEach(c => { if (out.length < GQ) mk(c).slice(0, 2).forEach(add); }); return shuf(out.slice(0, GQ)); }
      for (let r = 0; r < 8 && out.length < GQ; r++) mk(cat).forEach(add);
      return out.slice(0, GQ);
    });
  }
  const gScore = (qs, ans) => qs.reduce((s, q, i) => s + (q.o[ans[i]] === q.a ? 1 : 0), 0);
  const secs = ms => Math.max(0, Math.round(ms / 1000));
  const optStyle = (q, o) => (q.big || /^[\p{Extended_Pictographic}\u200d\ufe0f\s]+$/u.test(o)) ? ' style="font-size:2em;line-height:1.3"' : '';
  const grpRows = list => rank(list).map(x => '<div style="display:flex;justify-content:space-between;gap:8px;padding:7px 10px;border-radius:12px;margin-top:4px;background:' + (x.rk === 1 ? '#fff3d6' : '#faf5f6') + '"><span>' + (MED[x.rk - 1] || toArNum(x.rk)) + ' ' + escapeHTML(x.n) + '</span><b>' + toArNum(x.s) + ' / ' + toArNum(GQ) + ' · ' + toArNum(secs(x.e)) + ' ث</b></div>').join('');
  const gTitle = g => topBar('🏁 ' + (g.cat ? catName(g.cat) : 'تحدّي الأصحاب'));
  const gBack = () => back('🏁 تحدّي الأصحاب');
  const gRoomLoad = () => { try { const o = JSON.parse(safeStorageGet(GRK) || 'null'); return (o && /^G[A-Z][A-Z2-9]{5}$/.test(o.code) && Array.isArray(o.board)) ? o : null; } catch (e) { return null; } };
  const gRoomSave = o => safeStorageSet(GRK, JSON.stringify(o));
  const codeCat = code => { const c = CATS.find(x => x[2] === code[1]); return c ? c[0] : null; };
  const newGCode = cat => { let c = 'G' + CATS.find(x => x[0] === cat)[2]; for (let i = 0; i < 5; i++) c += CODE_AL[rnd(CODE_AL.length)]; return c; };

  function grpMenu() { pxG.mode = 'grp'; pxG.grp = { kind: 'menu' }; renderPoints(); }
  function menuV() {
    const rm = gRoomLoad(), grid = list => '<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:6px">' + list.map(c => '<button type="button" class="secondary" data-gp="cat:' + c[0] + '" style="padding:12px 6px">' + c[3] + ' ' + escapeHTML(c[1]) + '</button>').join('') + '</div>';
    return gBack() + '<div class="px-card gm-res"><div class="px-sub" style="line-height:1.9">اختر اللعبة اللي تلعبوها سوا، ثم اختر طريقة اللعب. كلكم بتلعبوا <b>نفس الأسئلة</b>، والإجابات الصحيحة تظهر في الآخر.</div></div>' +
      '<div class="px-sub" style="margin-top:10px"><b>قرآن وعلوم</b></div>' + grid(CATS.filter(c => c[4] === 'q')) + '<div class="px-sub" style="margin-top:12px"><b>للصغار</b></div>' + grid(CATS.filter(c => c[4] === 'k')) +
      (TEACH() ? '<div class="px-sub" style="margin-top:12px"><b>للمعلم (على جهاز واحد فقط)</b></div>' + grid(HOT_ONLY) : '') +
      stack((rm ? '<button type="button" data-gp="rresume">↩️ ارجع لغرفتي (' + rm.code + ' · ' + toArNum(rm.board.length) + ' لاعب)</button>' : '') + '<button type="button" class="secondary" data-gp="rjoin">🔑 انضم لغرفة بكود</button>');
  }
  function modeV(g) {
    const room = CATS.some(c => c[0] === g.cat);
    return gBack().replace(/<\/div>$/, '') + '<span class="px-badge">' + escapeHTML(catName(g.cat)) + '</span></div><div class="px-card gm-res"><div class="px-sub">إزاي تحبوا تلعبوا؟</div></div>' +
      stack('<button type="button" data-gp="hot">👥 سوا على جهاز واحد</button>' + (room ? '<button type="button" class="secondary" data-gp="rnew">🔑 غرفة بالكود (كل واحد على جهازه)</button>' : '<div class="px-sub">هذه اللعبة للجهاز الواحد فقط.</div>') + '<button type="button" class="secondary" data-gp="menu">رجوع</button>');
  }
  const qHtml = (q, ctrl) => (q.verse ? '<div class="gm-verse">' + q.verse + '</div>' : '') + (q.hints ? '<ol class="gm-hints">' + q.hints.map(h => '<li>' + escapeHTML(h) + '</li>').join('') + '</ol>' : '') + '<p class="gm-q">' + escapeHTML(q.q) + '</p><div class="gm-opts">' + ctrl + '</div>';
  function playV(g) {
    const p = g.play, q = p.qs[p.i];
    return gTitle(g) + '<span class="px-badge">' + toArNum(p.i + 1) + ' / ' + toArNum(p.qs.length) + '</span>' + (p.who ? '<span class="px-badge">👤 ' + escapeHTML(p.who) + '</span>' : '') + '</div><div class="px-bar"><i style="width:' + Math.round(p.i / p.qs.length * 100) + '%"></i></div>' +
      qHtml(q, q.o.map((o, i) => '<button type="button" class="gm-opt' + (q.verse ? ' ar' : '') + '" data-gp="o' + i + '"' + optStyle(q, o) + '>' + escapeHTML(o) + '</button>').join('')) +
      '<div class="px-sub" style="text-align:center;margin-top:8px">الإجابات الصحيحة تظهر لكم في الآخر</div>';
  }
  /* ---- جهاز واحد ---- */
  function hotSetupV(g) {
    const chips = TEACH() ? (() => { try { return [...pxCompute().values()].map(s => s.name); } catch (e) { return []; } })() : [];
    return gTitle(g) + '</div><div class="px-card gm-res"><div class="px-sub" style="line-height:1.9">اكتبوا الأسماء (٢ إلى ' + toArNum(ES_MAX) + '). كل واحد يلعب مجموعته بدوره، والجهاز يتمرّر بينكم. لو تعادلتم يفوز الأسرع.</div></div>' +
      stack(g.names.map((n, i) => '<input class="es-name" maxlength="14" placeholder="اسم اللاعب ' + toArNum(i + 1) + '" value="' + escapeHTML(n) + '" style="' + inputStyle + '">').join('')) +
      (chips.length ? '<div class="px-sub" style="margin-top:8px">أو اضغط على اسم طالب:</div><div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:4px">' + chips.slice(0, 40).map((c, i) => '<button type="button" class="secondary" data-gp="hpick:' + i + '" style="padding:6px 10px">' + escapeHTML(c) + '</button>').join('') + '</div>' : '') +
      stack((g.names.length < ES_MAX ? '<button type="button" class="secondary" data-gp="hadd">+ إضافة لاعب</button>' : '') + (g.names.length > 2 ? '<button type="button" class="secondary" data-gp="hdel">− إزالة آخر لاعب</button>' : '') + '<button type="button" data-gp="hgo">ابدأ اللعب</button>') +
      (g.msg ? '<div class="px-sub" style="margin-top:8px;color:#c62828">' + escapeHTML(g.msg) + '</div>' : '');
  }
  function hotV(g, stu) {
    if (g.ph === 'setup') return hotSetupV(g);
    if (g.ph === 'cover') { const p = g.players[g.turn]; return gTitle(g) + '<span class="px-badge">' + toArNum(g.turn + 1) + ' / ' + toArNum(g.players.length) + '</span></div><div class="px-card gm-res"><div class="big">🔒</div><div class="px-sub" style="font-size:18px;line-height:1.9">مرّر الجهاز إلى<br><b style="font-size:26px">' + escapeHTML(p.n) + '</b></div></div><button type="button" data-gp="hready" style="width:100%">جاهز، ابدأ الأسئلة</button>'; }
    if (g.ph === 'play') return playV(g);
    if (g.ph === 'review') {
      return gTitle(g) + '</div>' + g.qs.map((q, i) => { const miss = g.players.filter(p => q.o[p.ans[i]] !== q.a).map(p => escapeHTML(p.n)); return '<div class="px-card" style="margin-top:8px">' + (q.verse ? '<div class="gm-verse" style="font-size:.7em">' + q.verse + '</div>' : '') + '<div><b>' + toArNum(i + 1) + '.</b> ' + escapeHTML(q.q) + '</div><div class="px-sub" style="margin-top:4px">الصح: <b>' + escapeHTML(q.a) + '</b></div><div class="px-sub">' + (miss.length ? 'أخطأ: ' + miss.join('، ') : '✔ أجاب الكل صح') + '</div></div>'; }).join('') + stack('<button type="button" data-gp="hres">رجوع للترتيب</button>');
    }
    const rows = rank(g.players.map(p => ({ n: p.n, s: p.s, e: p.ms }))), top = rows.filter(x => x.rk === 1);
    return gTitle(g).replace(/<\/div>$/, '') + '<span class="px-badge info">الترتيب النهائي</span></div><div class="px-card gm-res"><div class="big">🏆</div><div class="px-sub"><b>' + (top.length === 1 ? 'الفائز: ' + escapeHTML(top[0].n) : 'تعادل: ' + top.map(x => escapeHTML(x.n)).join(' و')) + '</b></div></div>' + grpRows(g.players.map(p => ({ n: p.n, s: p.s, e: p.ms }))) +
      (TEACH() ? gmStuBar(stu) + gmAwardBtn(stu, 'تحدّي الأصحاب') : '') + stack('<button type="button" class="secondary" data-gp="hrev">📋 راجع الأسئلة والإجابات الصحيحة</button><button type="button" data-gp="hagain">العبوا مرة أخرى بنفس اللاعبين</button><button type="button" class="secondary" data-gp="menu">قائمة تحدّي الأصحاب</button>');
  }
  function startSet(g, who, ctx) { g.play = { qs: g.qs, i: 0, ans: [], t0: Date.now(), who, ctx }; }
  function gHotAct(v) {
    const g = pxG.grp;
    const readNames = () => { const ins = [...document.querySelectorAll('#pxBody .es-name')]; if (ins.length) g.names = ins.map(i => clean(i.value)); };
    if (v === 'hadd') { readNames(); if (g.names.length < ES_MAX) g.names.push(''); g.msg = ''; renderPoints(); }
    else if (v === 'hdel') { readNames(); if (g.names.length > 2) g.names.pop(); g.msg = ''; renderPoints(); }
    else if (v.startsWith('hpick:')) {
      readNames(); let chips = []; try { chips = [...pxCompute().values()].map(s => s.name); } catch (e) {}
      const nm = chips[Number(v.slice(6))]; if (nm && !g.names.includes(clean(nm))) { const k = g.names.findIndex(n => !n); if (k >= 0) g.names[k] = clean(nm); else if (g.names.length < ES_MAX) g.names.push(clean(nm)); }
      g.msg = ''; renderPoints();
    }
    else if (v === 'hgo' || v === 'hagain') {
      if (v === 'hgo') {
        readNames(); const ns = g.names.filter(Boolean);
        if (ns.length < 2) { g.msg = 'اكتبوا اسمين على الأقل'; renderPoints(); return; }
        if (new Set(ns).size !== ns.length) { g.msg = 'الأسماء لازم تكون مختلفة'; renderPoints(); return; }
        g.players = ns.map(n => ({ n, ans: [], ms: 0, s: 0 }));
      } else g.players = g.players.map(p => ({ n: p.n, ans: [], ms: 0, s: 0 }));
      g.qs = build(g.cat, Math.random().toString(36).slice(2));
      if (g.qs.length < 3) { g.ph = 'setup'; g.msg = 'تعذّر تجهيز الأسئلة، جرّب لعبة تانية'; renderPoints(); return; }
      g.turn = 0; g.ph = 'cover'; g.msg = ''; renderPoints();
    }
    else if (v === 'hready' && g.ph === 'cover') { startSet(g, g.players[g.turn].n, 'hot'); g.ph = 'play'; renderPoints(); }
    else if (v === 'hrev') { g.ph = 'review'; renderPoints(); }
    else if (v === 'hres') { g.ph = 'done'; renderPoints(); }
  }
  function onPick(i) {
    const g = pxG.grp; if (!g || !g.play || g.play.i >= g.play.qs.length) return;
    const p = g.play, q = p.qs[p.i]; if (i < 0 || i >= q.o.length) return;
    p.ans.push(i); p.i++;
    if (p.i < p.qs.length) { renderPoints(); return; }
    const ms = Date.now() - p.t0;
    if (p.ctx === 'hot') { const pl = g.players[g.turn]; pl.ans = p.ans; pl.ms = ms; pl.s = gScore(p.qs, p.ans); g.play = null; g.turn++; g.ph = g.turn >= g.players.length ? 'done' : 'cover'; }
    else { g.fin = { ans: p.ans, ms, s: gScore(p.qs, p.ans), qs: p.qs }; g.play = null; g.kind = 'rfinal'; if (p.room.role === 'host') gAddResult(gRoomLoad(), 'GRP1.' + b64e({ c: p.room.code, n: p.room.name, a: p.ans, t: secs(ms) })); }
    renderPoints();
  }
  /* ---- غرفة بالكود ---- */
  function gNameForm(g, title, withCode, btn, act) {
    return gBack() + '<div class="px-card gm-res"><div class="px-sub"><b>' + title + '</b></div></div>' + stack((withCode ? '<input id="esCode" maxlength="20" placeholder="كود الغرفة" autocapitalize="characters" style="' + inputStyle + ';text-align:center;letter-spacing:4px;direction:ltr" value="' + escapeHTML(g.codeIn || '') + '">' : '') +
      '<input id="esName" maxlength="14" placeholder="اسمك" style="' + inputStyle + '" value="' + escapeHTML(g.nameIn || '') + '"><button type="button" data-gp="' + act + '">' + btn + '</button><button type="button" class="secondary" data-gp="menu">رجوع</button>') + (g.msg ? '<div class="px-sub" style="margin-top:8px;color:#c62828">' + escapeHTML(g.msg) + '</div>' : '');
  }
  const gInvite = rm => '🏁 تعال نلعب «' + catOf(codeCat(rm.code))[1] + '» في تِبيان!\nافتح التطبيق ← الألعاب ← تحدّي الأصحاب ← انضم لغرفة بكود، وأدخل الكود: ' + rm.code + '\nكلنا هنلعب نفس الأسئلة ونشوف مين الأسرع والأذكى 💪';
  function lobbyV(g) {
    const rm = gRoomLoad(); if (!rm) return menuV();
    const hostPlayed = rm.board.some(b => b.n === rm.host);
    return gBack().replace(/<\/div>$/, '') + '<span class="px-badge">🔑 غرفتك</span></div><div class="px-card gm-res"><div class="px-sub">' + escapeHTML(catName(codeCat(rm.code))) + ' · كود الغرفة</div><div class="big" style="letter-spacing:4px;direction:ltr">' + rm.code + '</div></div>' +
      stack('<button type="button" data-gp="rinvite">📲 ادعُ أصحابك على واتساب</button>' + (hostPlayed ? '' : '<button type="button" class="secondary" data-gp="rplay">▶️ العب جولتك (' + escapeHTML(rm.host) + ')</button>')) +
      '<div class="px-card" style="margin-top:10px"><b>الترتيب (' + toArNum(rm.board.length) + ')</b>' + (rm.board.length ? grpRows(rm.board.map(b => ({ n: b.n, s: b.s, e: b.t * 1000 }))) : '<div class="px-sub" style="margin-top:6px">لسه محدش أرسل نتيجته.</div>') + '</div>' +
      '<div class="px-card"><b>أضف نتيجة صديق</b><div class="px-sub" style="margin:4px 0">ألصق رسالة النتيجة اللي وصلتك منه:</div><textarea id="esPaste" rows="3" placeholder="🏁 نتيجتي ... GRP1.xxxx" style="' + inputStyle + ';direction:ltr;text-align:left"></textarea><button type="button" data-gp="radd" style="width:100%;margin-top:8px">أضف للترتيب</button>' + (g.msg ? '<div class="px-sub" style="margin-top:6px;color:' + (g.ok ? '#2e7d32' : '#c62828') + '">' + escapeHTML(g.msg) + '</div>' : '') + '</div>' +
      stack('<button type="button" class="secondary" data-gp="rend">إنهاء الغرفة ومسحها</button><button type="button" class="secondary" data-gp="menu">رجوع</button>');
  }
  function gAddResult(rm, text) {
    if (!rm) return 'لا توجد غرفة';
    const m = /GRP1\.([A-Za-z0-9_-]+)/.exec(String(text || '')); if (!m) return 'لم أجد كود النتيجة في الرسالة';
    let o; try { o = b64d(m[1]); } catch (e) { return 'كود النتيجة تالف، اطلب منه إعادة الإرسال'; }
    if (!o || o.c !== rm.code) return 'الكود ده لغرفة تانية';
    const qs = build(codeCat(rm.code), rm.code), n = clean(o.n), a = Array.isArray(o.a) ? o.a.map(Number) : [], t = Number(o.t);
    if (!n || !qs.length || a.length !== qs.length || a.some((x, i) => !(x >= 0 && x < qs[i].o.length) || x !== Math.floor(x)) || !(t >= 0 && t <= 3600)) return 'بيانات النتيجة غير صالحة';
    const e = { n, a, s: gScore(qs, a), t: Math.round(t) }, i = rm.board.findIndex(b => b.n === n);
    if (i >= 0) { if (rm.board[i].s > e.s || (rm.board[i].s === e.s && rm.board[i].t <= e.t)) return n + ' موجود بنتيجة أفضل أو مساوية'; rm.board[i] = e; } else rm.board.push(e);
    if (rm.board.length > 60) rm.board = rm.board.slice(-60);
    gRoomSave(rm); return { n, s: e.s };
  }
  function rfinalV(g) {
    const me = g.me, f = g.fin, code = 'GRP1.' + b64e({ c: me.code, n: me.name, a: f.ans, t: secs(f.ms) });
    g.share = '🏁 نتيجتي في «' + catOf(codeCat(me.code))[1] + '» (غرفة ' + me.code + ')\n' + me.name + ': ' + toArNum(f.s) + ' من ' + toArNum(f.qs.length) + ' في ' + toArNum(secs(f.ms)) + ' ثانية\nللصق عند صاحب الغرفة:\n' + code;
    return gBack().replace(/<\/div>$/, '') + '<span class="px-badge info">نتيجتك</span></div><div class="px-card gm-res"><div class="big">' + toArNum(f.s) + ' / ' + toArNum(f.qs.length) + '</div><div class="px-sub">' + escapeHTML(me.name) + ' · ' + toArNum(secs(f.ms)) + ' ثانية · غرفة ' + me.code + '</div></div>' +
      '<div style="margin-top:8px">' + f.qs.map((q, i) => '<div class="px-card" style="margin-top:6px"><div><b>' + toArNum(i + 1) + '.</b> ' + escapeHTML(q.q) + '</div><div class="px-sub">الصح: <b>' + escapeHTML(q.a) + '</b> · ' + (q.o[f.ans[i]] === q.a ? '✔ إجابتك صح' : '✖ إجابتك: ' + escapeHTML(q.o[f.ans[i]])) + '</div></div>').join('') + '</div>' +
      (me.role === 'host' ? stack('<button type="button" data-gp="rresume">↩️ ارجع لغرفتي وشوف الترتيب</button>') : '<div class="px-sub" style="margin:8px 0;line-height:1.8">أرسل نتيجتك لصاحب الغرفة ليضيفها للترتيب:</div>' + stack('<button type="button" data-gp="rshare">📲 أرسل النتيجة على واتساب</button><button type="button" class="secondary" data-gp="rcopy">📋 انسخ رسالة النتيجة</button><button type="button" class="secondary" data-gp="menu">قائمة تحدّي الأصحاب</button>'));
  }
  function gRoomAct(v) {
    const g = pxG.grp;
    if (v === 'rnew') { pxG.grp = { kind: 'rhost', cat: g.cat, msg: '' }; renderPoints(); }
    else if (v === 'rjoin') { pxG.grp = { kind: 'rjoinf', msg: '' }; renderPoints(); }
    else if (v === 'rcreate') {
      const name = clean(val('esName')); if (!name) { g.msg = 'اكتب اسمك'; renderPoints(); return; }
      gRoomSave({ code: newGCode(g.cat), host: name, board: [], t: Date.now() }); pxG.grp = { kind: 'lobby', msg: '' }; renderPoints();
    }
    else if (v === 'rresume') { if (gRoomLoad()) pxG.grp = { kind: 'lobby', msg: '' }; else pxG.grp = { kind: 'menu' }; renderPoints(); }
    else if (v === 'rgo') {
      const code = val('esCode').toUpperCase().replace(/[^A-Z2-9]/g, ''), name = clean(val('esName'));
      g.codeIn = code; g.nameIn = name;
      if (!/^G[A-Z][A-Z2-9]{5}$/.test(code) || !codeCat(code)) { g.msg = 'الكود ده غير صحيح. لازم يبدأ بحرف G ويكون ٧ حروف وأرقام'; renderPoints(); return; }
      if (!name) { g.msg = 'اكتب اسمك'; renderPoints(); return; }
      const qs = build(codeCat(code), code); if (qs.length < 3) { g.msg = 'اللعبة دي مش متاحة في تطبيقك'; renderPoints(); return; }
      pxG.grp = { kind: 'rplay', qs, me: { code, name, role: 'guest' } }; pxG.grp.play = { qs, i: 0, ans: [], t0: Date.now(), who: name, ctx: 'room', room: pxG.grp.me }; renderPoints();
    }
    else if (v === 'rplay') {
      const rm = gRoomLoad(); if (!rm) return; const qs = build(codeCat(rm.code), rm.code); if (qs.length < 3) return;
      const me = { code: rm.code, name: rm.host, role: 'host' }; pxG.grp = { kind: 'rplay', qs, me }; pxG.grp.play = { qs, i: 0, ans: [], t0: Date.now(), who: rm.host, ctx: 'room', room: me }; renderPoints();
    }
    else if (v === 'rinvite') { const rm = gRoomLoad(); if (rm) { try { window.open('https://wa.me/?text=' + encodeURIComponent(gInvite(rm)), '_blank'); } catch (e) {} } }
    else if (v === 'radd') { const rm = gRoomLoad(); if (!rm) return; const r = gAddResult(rm, val('esPaste')); if (typeof r === 'string') { g.ok = false; g.msg = r; } else { g.ok = true; g.msg = '✔ أُضيفت نتيجة ' + r.n + ' (' + toArNum(r.s) + ' من ' + toArNum(GQ) + ')'; } renderPoints(); }
    else if (v === 'rend') { if (confirm0()) { safeStorageSet(GRK, ''); pxG.grp = { kind: 'menu' }; renderPoints(); } }
    else if (v === 'rshare') { if (g.share) { try { window.open('https://wa.me/?text=' + encodeURIComponent(g.share), '_blank'); } catch (e) {} } }
    else if (v === 'rcopy') { if (g.share) { try { navigator.clipboard.writeText(g.share).then(() => toast('تم نسخ رسالة النتيجة'), () => toast('تعذّر النسخ، استخدم زر واتساب')); } catch (e) { toast('تعذّر النسخ، استخدم زر واتساب'); } } }
  }
  function grpView(stu) {
    const g = pxG.grp;
    if (g.kind === 'menu') return menuV();
    if (g.kind === 'mode') return modeV(g);
    if (g.kind === 'hot') return hotV(g, stu);
    if (g.kind === 'rhost') return gNameForm(g, 'اكتب اسمك لتنشئ الغرفة', false, 'أنشئ الغرفة', 'rcreate');
    if (g.kind === 'rjoinf') return gNameForm(g, 'أدخل كود الغرفة واسمك', true, 'ابدأ اللعب', 'rgo');
    if (g.kind === 'lobby') return lobbyV(g);
    if (g.kind === 'rplay') return g.play ? playV(g) : menuV();
    if (g.kind === 'rfinal') return rfinalV(g);
    return menuV();
  }
  function grpAct(v) {
    const g = pxG.grp; if (!g) return;
    if (v === 'menu') { grpMenu(); return; }
    if (v.startsWith('cat:')) { const id = v.slice(4); if (catOf(id)) { pxG.grp = { kind: 'mode', cat: id }; renderPoints(); } return; }
    if (v === 'hot') { pxG.grp = { kind: 'hot', ph: 'setup', cat: g.cat, names: ['', ''], msg: '' }; renderPoints(); return; }
    if (/^o\d+$/.test(v)) { onPick(Number(v.slice(1))); return; }
    if (v[0] === 'h') { if (g.kind === 'hot') gHotAct(v); return; }
    if (v[0] === 'r') gRoomAct(v);
  }

  /* ---------- ربط الألعاب بالواجهة ---------- */
  const VIEWS = { est: estView, chn: chView, tf: tfView, grp: grpView };
  const TILES = [
    ['est', '🎯 الأقرب؟', 'خمّن عدد الآيات: لوحدك، أو سوا على جهاز واحد، أو في غرفة بالكود'],
    ['chn', '🔗 سلسلة السور', 'كمّل ترتيب المصحف سورة بعد سورة'],
    ['tf', '✔✖ صح أم خطأ', 'عشر جمل سريعة، وتعرف أخطاءك في الآخر'],
    ['grp', '🏁 تحدّي الأصحاب', 'العبوا أي لعبة أسئلة سوا: على جهاز واحد أو بغرفة بالكود']
  ];
  const _v = pxGamesView;
  pxGamesView = function (stu) {
    if (MODES.includes(pxG.mode) && pxG[pxG.mode] && stu && stu.size) return VIEWS[pxG.mode](stu);
    const h = _v.apply(this, arguments);
    if (pxG.mode !== 'hub' || typeof h !== 'string') return h;
    const mk = '<button type="button" class="gm-tile" data-gm="ln">', i = h.indexOf(mk);
    if (i < 0) return h;
    return h.slice(0, i) + TILES.map(t => '<button type="button" class="gm-tile wide" data-gm="' + t[0] + '"><b>' + t[1] + ' <span class="px-badge info">جديد</span></b><span>' + t[2] + '</span></button>').join('') + h.slice(i);
  };
  const _gs = gmStart;
  gmStart = function (m) { if (m === 'est') { estMenu(); return; } if (m === 'chn') { chInit(); return; } if (m === 'tf') { tfInit(); return; } if (m === 'grp') { grpMenu(); return; } return _gs.apply(this, arguments); };
  document.addEventListener('click', e => {
    const t = e.target; if (!t || !t.closest || !t.closest('#pxBody')) return;
    let b = t.closest('[data-es]'); if (b) { estAct(b.dataset.es); return; }
    b = t.closest('[data-ch]'); if (b && /^o\d+$/.test(b.dataset.ch)) { chAnswer(Number(b.dataset.ch.slice(1))); return; }
    b = t.closest('[data-tf]'); if (b) { tfAnswer(b.dataset.tf === '1'); return; }
    b = t.closest('[data-gp]'); if (b) grpAct(b.dataset.gp);
  });
  document.addEventListener('input', e => { if (e.target && e.target.id === 'esRange') estSet(Number(e.target.value)); });
})();
/* ===== v253: لوحة متصدّري «تحدّي الدقيقة» — المعلم يسجّل نتائج اللاعبين (لعبها بنفسه أو استلمها من ملخص الطالب)، وتظهر في «المتصدرون» وفي رابط الطالب ===== */
(function () {
  const KEY = 'quran_platform_blz_v1', MAXS = 60;
  const rd = () => { try { const a = JSON.parse(safeStorageGet(KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
  const wr = a => safeStorageSet(KEY, JSON.stringify(a.slice(-800)));
  window.tbBlzAdd = function (name, score, date) {
    score = Math.floor(Number(score));
    if (!name || !(score >= 0 && score <= MAXS) || !/^\d{4}-\d{2}-\d{2}$/.test(String(date || ''))) return false;
    const k = studentKey(name), a = rd(), i = a.findIndex(x => x.k === k && x.d === date);
    if (i >= 0) { if (a[i].s >= score) return false; a[i].s = score; a[i].n = String(name); }
    else a.push({ k, n: String(name), d: date, s: score });
    wr(a); return true;
  };
  function rows(w) {
    let roster = null; try { roster = pxCompute(); } catch (e) {}
    const best = new Map();
    rd().forEach(x => {
      if (x.d < w.s || x.d > w.e || (roster && !roster.has(x.k))) return;
      const c = best.get(x.k);
      if (!c || x.s > c.s) best.set(x.k, { k: x.k, n: (roster && roster.get(x.k)) ? roster.get(x.k).name : x.n, s: x.s });
    });
    const r = [...best.values()].filter(x => x.s > 0).sort((a, b) => b.s - a.s || a.n.localeCompare(b.n, 'ar'));
    let rk = 0; r.forEach((x, i) => { if (!i || x.s !== r[i - 1].s) rk = i + 1; x.rk = rk; });
    return r;
  }
  function labels(r) {
    const fn = n => normalizeStudentName(n).split(' ')[0], cnt = {}; r.forEach(x => { const f = fn(x.n); cnt[f] = (cnt[f] || 0) + 1; });
    return r.map(x => { const f = fn(x.n); if (cnt[f] > 1) { const p = normalizeStudentName(x.n).split(' ')[1]; return f + (p ? ' ' + p[0] + '.' : ''); } return f; });
  }
  const M = ['🥇', '🥈', '🥉'];
  window.tbBlzBoardFor = function (name) {
    const r = rows(pxWeek(0)); if (!r.length) return null;
    const lb = labels(r), me = studentKey(name), idx = r.findIndex(x => x.k === me);
    const b = { r: r.slice(0, 5).map((x, i) => [lb[i], x.s]), c: r.length };
    if (idx >= 0) { b.me = r[idx].rk; b.mn = r[idx].s; const up = r.filter(x => x.s > r[idx].s).pop(); if (up) b.nx = [lb[r.indexOf(up)], up.s - r[idx].s]; }
    return b;
  };
  window.tbBlzBoardHtml = function () {
    const r = rows(pxWeek(0)); if (!r.length) return '';
    const lb = labels(r);
    return '<div class="px-card"><b>⚡ متصدّرو تحدّي الدقيقة هذا الأسبوع</b>' + r.slice(0, 5).map((x, i) => '<div class="px-row"><span>' + (M[x.rk - 1] || toArNum(x.rk)) + ' ' + escapeHTML(lb[i]) + '</span><b>' + toArNum(x.s) + '</b></div>').join('') + '</div>';
  };
  window.tbBlzOnFinish = function (g) {
    if (!(g.score > 0)) return;
    let s = null; try { s = pxCompute().get(pxG.stu); } catch (e) {}
    if (!s) return;
    g.rec = tbBlzAdd(s.name, g.score, getTodayISO()) ? '✔ سُجّلت نتيجة ' + s.name + ' في لوحة المتصدرين' : 'لم تُسجَّل: لـ ' + s.name + ' رقم أعلى اليوم';
  };
  const _pl = pxLeadersView;
  pxLeadersView = function (stu) {
    const h = _pl.apply(this, arguments), r = rows(pxWeek(pxWeekOff));
    if (!r.length) return h;
    return h + '<div class="px-card"><b>⚡ تحدّي الدقيقة (أفضل نتيجة في الأسبوع)</b>' + r.slice(0, 10).map(x => '<div class="px-row"><span>' + (M[x.rk - 1] || toArNum(x.rk)) + ' ' + escapeHTML(x.n) + '</span><b>' + toArNum(x.s) + '</b></div>').join('') + '</div>';
  };
})();
/* v146: استلام ملخص الطالب بضغطة واحدة، مع منع التكرار وسقف يومي. */
/* v129: ركن الطالب يعمل بدون إنترنت ويُثبَّت كتطبيق، رقم واتساب المعلم داخل الرابط، والواجب داخل رسالة التذكير. */
/* v128: ركن الطالب (student.html): واجب وموعد تسميع ورابط واتساب، وألعاب للطالب. */
/* v127: تحويل الرقم المحلي للصيغة الدولية، والتحقق من رقم واتساب، وتنبيه عند فشل الحفظ، والتنبيهات فوق النوافذ. */
/* v126: أُزيلت واجهة الإنجليزية (قالبا رسالة التذكير بالعربي والإنجليزي باقيان). */
/* ياسمينة الماء (v125): كل كوب يفتح بتلة، وست بتلات عند اكتمال هدف اليوم */
function tbJasmine(p, wilted, cls) {
  const P = 'M0 0 C-12 -10 -10 -27 0 -38 C10 -27 12 -10 0 0 Z', D = '#4A3040';
  const lf = (a, f, st, k) => '<ellipse cx="0" cy="-31" rx="7" ry="14" fill="' + f + '" stroke="' + st + '" stroke-width="1" transform="rotate(' + a + ') scale(' + k + ')"/>';
  const ck = (x, y, o) => '<ellipse cx="-' + x + '" cy="' + y + '" rx="2.8" ry="1.9" fill="#FF9DB5" opacity="' + o + '"/><ellipse cx="' + x + '" cy="' + y + '" rx="2.8" ry="1.9" fill="#FF9DB5" opacity="' + o + '"/>';
  const ln = (d, w) => '<path d="' + d + '" stroke="' + D + '" stroke-width="' + w + '" fill="none" stroke-linecap="round"/>';
  let b = '';
  if (wilted) {
    b += lf(240, '#C9DDBB', '#AFC79F', .85) + lf(120, '#C9DDBB', '#AFC79F', .85);
    [100, 140, 180, 220, 260].forEach(a => { b += '<path d="' + P + '" fill="url(#jasWilt)" stroke="#D9C0AE" stroke-width="1.1" transform="rotate(' + a + ') scale(.85)"/>'; });
    b += '<circle cx="0" cy="-3" r="11" fill="#EBCB92"/>' + ln('M-6.5 -3.5 Q-4 -1 -1.5 -3.5', 1.3) + ln('M1.5 -3.5 Q4 -1 6.5 -3.5', 1.3) + ln('M-2.5 2 Q0 .5 2.5 2', 1.2) + ck(7.5, 0, .7) + '<path d="M36 -34 Q41 -25 36 -19 Q31 -25 36 -34 Z" fill="#8FCBEA"/>';
  } else if (p <= 0) {
    b += '<path d="M0 22 L0 46" stroke="#8ED3A0" stroke-width="3.5" stroke-linecap="round"/>' +
      '<g transform="translate(0 28)">' + lf(245, '#A8E0B7', '#86C897', .8) + lf(115, '#A8E0B7', '#86C897', .8) + '</g>' +
      '<path d="M0 24 C-15 15 -13 -9 0 -28 C13 -9 15 15 0 24 Z" fill="url(#jasPetal)" stroke="#E58FAE" stroke-width="1.1"/>' +
      ln('M-7 4 Q-4.5 7 -2 4', 1.4) + ln('M2 4 Q4.5 7 7 4', 1.4) + ck(9, 10, .75) + ln('M-2 11 Q0 13.5 2 11', 1.1);
  } else {
    b += lf(210, '#A8E0B7', '#86C897', 1) + lf(150, '#A8E0B7', '#86C897', 1);
    [0, 180, 60, 240, 120, 300].forEach((a, i) => {
      b += '<path d="' + P + '" transform="rotate(' + a + ')" ' + (i < p ? 'fill="url(#jasPetal)" stroke="#E58FAE" stroke-width="1.1"' : 'fill="none" stroke="#D9B8CC" stroke-width="1" stroke-dasharray="3 3"') + '/>';
    });
    b += '<circle cx="0" cy="0" r="14.5" fill="#FFC857"/><ellipse cx="-4.6" cy="-1.5" rx="2.4" ry="3.2" fill="' + D + '"/><ellipse cx="4.6" cy="-1.5" rx="2.4" ry="3.2" fill="' + D + '"/>' +
      '<circle cx="-3.9" cy="-2.7" r=".9" fill="#fff"/><circle cx="5.3" cy="-2.7" r=".9" fill="#fff"/>' + ln('M-3.5 3.5 Q0 7.5 3.5 3.5', 1.3) + ck(8.5, 3.5, .8);
    if (p >= 6) b += '<path d="M44 -42 L46 -35 L53 -33 L46 -31 L44 -24 L42 -31 L35 -33 L42 -35 Z" fill="#FFC857"/><path d="M-46 -38 L-44.5 -33 L-39.5 -31.5 L-44.5 -30 L-46 -25 L-47.5 -30 L-52.5 -31.5 L-47.5 -33 Z" fill="#FF9DB5"/><circle cx="-50" cy="30" r="2.2" fill="#FFC857"/><circle cx="50" cy="28" r="2" fill="#FF9DB5"/>';
  }
  return '<svg class="jas-svg ' + (cls || '') + '" viewBox="-60 -62 120 124" aria-hidden="true" focusable="false">' + b + '</svg>';
}
function waterPetals(n, goal) {
  if (!n || n <= 0) return 0;
  if (n >= goal) return 6;
  return Math.max(1, Math.min(5, Math.floor(6 * n / goal)));
}
const WATER_STREAK_KEY = 'quran_platform_water_streak_v1';
function waterStreakRead() {
  let st = { last: '', c: 0 };
  try { const x = JSON.parse(safeStorageGet(WATER_STREAK_KEY) || 'null'); if (x && typeof x.last === 'string') st = { last: x.last, c: Math.max(0, parseInt(x.c, 10) || 0) }; } catch (e) {}
  return st;
}
function waterYesterdayKey() { const d = new Date(); d.setDate(d.getDate() - 1); return d.toLocaleDateString('en-CA'); }
function waterStreakCurrent() {
  const st = waterStreakRead();
  return (st.last === todayKeyStr() || st.last === waterYesterdayKey()) ? st.c : 0;
}
function waterStreakTouch() {
  const st = waterStreakRead(), t = todayKeyStr();
  if (st.last === t) return st.c;
  const c = st.last === waterYesterdayKey() ? st.c + 1 : 1;
  safeStorageSet(WATER_STREAK_KEY, JSON.stringify({ last: t, c: c }));
  return c;
}
function waterStreakText(c, doneToday) {
  if (c <= 0) return 'أكمل هدف اليوم لتبدأ سلسلة الأيام المتتالية';
  const w = c === 1 ? 'يوم واحد' : c === 2 ? 'يومان' : c <= 10 ? toArNum(c) + ' أيام' : toArNum(c) + ' يومًا';
  return doneToday ? 'سلسلة الأيام المتتالية: ' + w : 'سلسلتك ' + w + '، أكمل اليوم لتحافظ عليها';
}
function waterCheerMsg(n, goal) {
  const left = goal - n;
  if (n > goal) return 'ما شاء الله، كوب زيادة في الخير';
  if (n >= goal) return 'ما شاء الله، اكتملت الياسمينة وتم هدف اليوم';
  if (n === 1) return 'بداية طيبة، تفتحت أول بتلة';
  if (left === 1) return 'كوب واحد وتكتمل الياسمينة';
  if (n * 2 >= goal && (n - 1) * 2 < goal) return 'وصلت نصف الطريق، ما شاء الله';
  const cups = left === 2 ? 'كوبان' : left <= 10 ? toArNum(left) + ' أكواب' : toArNum(left) + ' كوبًا';
  return (waterPetals(n, goal) > waterPetals(n - 1, goal) ? 'تفتحت بتلة جديدة، ' : 'تقدّم جميل، ') + 'باقي ' + cups;
}
function waterCelebrate(full) {
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  document.querySelectorAll('[data-jasmine="fab"],[data-jasmine="big"]').forEach(el => {
    if (!el.getClientRects().length) return;
    el.classList.remove('jas-cheer'); void el.offsetWidth; el.classList.add('jas-cheer');
    const k = full ? 10 : 6;
    for (let i = 0; i < k; i++) {
      const p = document.createElement('i');
      p.className = 'jas-pt';
      p.innerHTML = i % 2 ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.4 7.6L22 12l-7.6 2.4L12 22l-2.4-7.6L2 12l7.6-2.4z"/></svg>' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21s-7-4.6-9.5-9C.9 8.6 3 5 6.5 5c2 0 3.5 1.2 5.5 3.2C14 6.2 15.5 5 17.5 5 21 5 23.1 8.6 21.5 12 19 16.4 12 21 12 21z"/></svg>';
      p.style.setProperty('--dx', Math.round(Math.random() * 90 - 45) + 'px');
      p.style.setProperty('--dy', Math.round(-30 - Math.random() * 45) + 'px');
      p.style.animationDelay = (i * 40) + 'ms';
      p.style.color = i % 3 === 0 ? '#FFC857' : '#FF7FA6';
      el.appendChild(p);
      setTimeout(() => p.remove(), 1200);
    }
    setTimeout(() => el.classList.remove('jas-cheer'), 800);
  });
}
function renderWaterJasmine(n, goal) {
  const p = waterPetals(n, goal);
  const fab = document.getElementById('waterReminderPopup');
  const due = !!(fab && fab.classList.contains('due'));
  document.querySelectorAll('[data-jasmine]').forEach(el => {
    const isFab = el.getAttribute('data-jasmine') === 'fab';
    const wilt = isFab && due && n > 0 && n < goal;
    const html = tbJasmine(p, wilt, isFab ? 'water-drop' : '');
    if (el._jas !== html) { el.innerHTML = html; el._jas = html; }
  });
}
try {
  const fabEl = document.getElementById('waterReminderPopup');
  if (fabEl) new MutationObserver(() => renderWaterJasmine(readWaterTodayData().n, waterCfg().goal)).observe(fabEl, { attributes: true, attributeFilter: ['class'] });
} catch (e) {}

function updateWaterBadge(n) {
  if (n === undefined) n = readWaterTodayData().n;
  const cfg = waterCfg();
  const pct = Math.min(100, Math.round(100 * n / cfg.goal));
  const pb = document.getElementById('waterProgress');
  const pt = document.getElementById('waterProgressText');
  const dn = document.getElementById('waterDailyNotice');
  if (pb) pb.style.width = pct + '%';
  if (pt) pt.textContent = toArNum(n) + ' من ' + toArNum(cfg.goal) + ' أكواب اليوم';
  if (dn) {
    dn.textContent = n >= cfg.goal
      ? 'اكتمل هدف اليوم؛ تختفي الأيقونة تلقائيًا وتُجدَّد غدًا.'
      : 'يتجدد العداد يوميًا تلقائيًا مع تنبيه يومي إذا لم يكتمل الهدف.';
  }
  const el = document.getElementById('waterCount');
  if (el) {
    el.textContent = toArNum(n);
    el.style.display = n > 0 ? 'grid' : 'none';
  }
  const chEl = document.getElementById('waterCheer');
  if (chEl) chEl.textContent = n <= 0 ? 'ابدأ بأول كوب لتتفتح أول بتلة' : waterCheerMsg(n, cfg.goal);
  if (n >= cfg.goal) waterStreakTouch();
  const stEl = document.getElementById('waterStreak');
  if (stEl) stEl.textContent = waterStreakText(waterStreakCurrent(), n >= cfg.goal);
  renderWaterJasmine(n, cfg.goal);
  syncWaterVisibility(n);
}

function openWaterModal() {
  updateWaterBadge();
  const cfg = waterCfg();
  const wm = document.getElementById('waterMins');
  const wg = document.getElementById('waterGoal');
  if (wm) wm.value = String(cfg.mins);
  if (wg) wg.value = String(cfg.goal);
  document.getElementById('waterModalBackdrop')?.classList.add('open');
}

function closeWaterModal() {
  document.getElementById('waterModalBackdrop')?.classList.remove('open');
}

let actionPillTimer = null;
function showActionPill(label, fn, ms = 8000) {
  document.getElementById('actionPill')?.remove();
  clearTimeout(actionPillTimer);
  const b = document.createElement('button');
  b.type = 'button'; b.id = 'actionPill'; b.className = 'action-pill'; b.textContent = label;
  b.addEventListener('click', () => { b.remove(); fn(); });
  document.body.appendChild(b);
  actionPillTimer = setTimeout(() => b.remove(), ms);
}

let waterUndoTimer = null;
function hideWaterUndo() {
  clearTimeout(waterUndoTimer);
  document.getElementById('waterUndo')?.remove();
}

function showWaterUndo(icon, prevAlert, wasDue) {
  hideWaterUndo();
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'waterUndo';
  btn.className = 'water-undo';
  btn.textContent = '↩ تراجع';
  document.body.appendChild(btn);
  const r = icon.getBoundingClientRect(), w = btn.offsetWidth, h = btn.offsetHeight;
  const top = r.top - h - 10 >= 8 ? r.top - h - 10 : r.bottom + 10;
  btn.style.top = top + 'px';
  btn.style.left = Math.min(Math.max(8, r.left), window.innerWidth - w - 8) + 'px';
  btn.addEventListener('click', () => {
    try {
      const data = readWaterTodayData();
      data.n = Math.max(0, data.n - 1);
      safeStorageSet(WATER_COUNT_KEY, JSON.stringify(data));
    } catch (e) {}
    if (prevAlert) safeStorageSet(WATER_STORAGE_KEY, prevAlert);
    updateWaterBadge();
    if (wasDue && !isWaterGoalReached()) showWaterIconPopup(false);
    hideWaterUndo();
    showToast('تم التراجع');
  });
  waterUndoTimer = setTimeout(hideWaterUndo, 7000);
}

function checkDailyWaterReminder() {
  const today = todayKeyStr();
  const { n } = readWaterTodayData();
  const goal = waterCfg().goal;
  if (n >= goal) return;
  if (window.tbQuiet && window.tbQuiet()) return;
  const hour = new Date().getHours();
  if (hour >= 16) {
    const lastRemDay = safeStorageGet(WATER_DAILY_REM_KEY);
    if (lastRemDay !== today) {
      safeStorageSet(WATER_DAILY_REM_KEY, today);
      showWaterIconPopup(true);
      showToast('تنبيه يومي: لم تكتمل كمية الماء المطلوبة اليوم (' + toArNum(n) + '/' + toArNum(goal) + ')');
    }
  }
}

function checkHourlyWaterReminder() {
  const { n } = readWaterTodayData();
  if (n >= waterCfg().goal) {
    syncWaterVisibility(n);
    return;
  }
  const now = Date.now();
  const rawLast = Number(safeStorageGet(WATER_STORAGE_KEY) || 0);
  if (!rawLast) {
    safeStorageSet(WATER_STORAGE_KEY, String(now));
    return;
  }
  if (now - rawLast >= waterCfg().mins * 60000) {
    safeStorageSet(WATER_STORAGE_KEY, String(now));
    showWaterIconPopup(true);
  }
  checkDailyWaterReminder();
}

function recordWaterDrink(iconEl) {
  const prevAlert = safeStorageGet(WATER_STORAGE_KEY);
  const wasDue = !!(iconEl && iconEl.classList.contains('due'));
  safeStorageSet(WATER_STORAGE_KEY, String(Date.now()));
  clearTimeout(waterHideTimer);
  if (iconEl) {
    iconEl.classList.remove('due');
    iconEl.classList.add('drank');
    setTimeout(() => iconEl.classList.remove('drank'), 480);
  }
  const n = bumpWaterCount();
  updateWaterBadge(n);
  const goal = waterCfg().goal;
  waterCelebrate(n >= goal);
  if (n >= goal) { try { tbJasBloom(); } catch (e) {} }
  if (n >= goal) {
    showToast(waterCheerMsg(n, goal));
  } else {
    showToast(waterCheerMsg(n, goal) + ' (' + toArNum(n) + ' من ' + toArNum(goal) + ')');
    if (iconEl) showWaterUndo(iconEl, prevAlert, wasDue);
  }
}

const SND = { modeKey: 'tibyan_snd_mode', volKey: 'tibyan_snd_vol' };
function initWaterReminder() {
  readWaterTodayData();
  if (!Number(safeStorageGet(WATER_STORAGE_KEY) || 0)) {
    safeStorageSet(WATER_STORAGE_KEY, String(Date.now()));
  }
  const icon = document.getElementById('waterReminderPopup');
  const wm = document.getElementById('waterMins');
  const wg = document.getElementById('waterGoal');
  const cfg = waterCfg();
  if (wm) {
    wm.value = String(cfg.mins);
    wm.addEventListener('change', () => {
      safeStorageSet('quran_platform_water_cfg_v1', JSON.stringify({ mins: Number(wm.value), goal: waterCfg().goal }));
      showToast('تم حفظ المدة');
    });
  }
  if (wg) {
    wg.value = String(cfg.goal);
    const saveGoalInput = () => {
      const parsed = parseArOrEnInt(wg.value);
      if (!Number.isFinite(parsed)) {
        wg.value = String(waterCfg().goal);
        return;
      }
      const nextGoal = Math.min(50, Math.max(1, parsed));
      wg.value = String(nextGoal);
      safeStorageSet('quran_platform_water_cfg_v1', JSON.stringify({ mins: waterCfg().mins, goal: nextGoal }));
      updateWaterBadge();
      showToast('تم حفظ الهدف اليومي (' + toArNum(nextGoal) + ')');
    };
    wg.addEventListener('change', saveGoalInput);
    wg.addEventListener('blur', saveGoalInput);
  }
  document.getElementById('btnOpenWaterModal')?.addEventListener('click', openWaterModal);
  document.getElementById('waterModalClose')?.addEventListener('click', closeWaterModal);
  document.getElementById('waterModalBackdrop')?.addEventListener('click', e => {
    if (e.target.id === 'waterModalBackdrop') closeWaterModal();
  });
  document.getElementById('waterDrinkNowBtn')?.addEventListener('click', () => {
    if (wg && document.activeElement === wg) {
      const parsed = parseArOrEnInt(wg.value);
      if (Number.isFinite(parsed)) {
        const nextGoal = Math.min(50, Math.max(1, parsed));
        wg.value = String(nextGoal);
        safeStorageSet('quran_platform_water_cfg_v1', JSON.stringify({ mins: waterCfg().mins, goal: nextGoal }));
      }
    }
    recordWaterDrink(icon);
  });

  updateWaterBadge();
  if (icon) {
    try { const pos = JSON.parse(safeStorageGet(WATER_POS_KEY) || 'null'); if (pos) placeWaterIcon(icon, pos.x, pos.y); } catch (e) {}
    let sx, sy, ox, oy, down = false;
    icon.addEventListener('pointerdown', e => { down = true; sx = e.clientX; sy = e.clientY; const r = icon.getBoundingClientRect(); ox = r.left; oy = r.top; icon._dragged = false; icon.setPointerCapture(e.pointerId); });
    icon.addEventListener('pointermove', e => {
      if (!down) return;
      if (Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy) > 8) icon._dragged = true;
      if (icon._dragged) placeWaterIcon(icon, ox + e.clientX - sx, oy + e.clientY - sy);
    });
    const end = () => { if (down && icon._dragged) { const r = icon.getBoundingClientRect(); safeStorageSet(WATER_POS_KEY, JSON.stringify({ x: r.left, y: r.top })); } down = false; };
    icon.addEventListener('pointerup', end); icon.addEventListener('pointercancel', end);
    window.addEventListener('resize', () => { const r = icon.getBoundingClientRect(); placeWaterIcon(icon, r.left, r.top); });
  }
  icon?.addEventListener('click', () => {
    if (icon._dragged) { icon._dragged = false; return; }
    if (icon.classList.contains('drank')) return;
    recordWaterDrink(icon);
  });
  if (icon) {
    let lpTimer = null;
    icon.addEventListener('pointerdown', () => {
      clearTimeout(lpTimer);
      lpTimer = setTimeout(() => { if (!icon._dragged) openWaterModal(); }, 600);
    });
    ['pointerup', 'pointercancel', 'pointermove'].forEach(ev => icon.addEventListener(ev, () => clearTimeout(lpTimer)));
  }

  setTimeout(checkDailyWaterReminder, 120000);
  setInterval(() => {
    updateWaterBadge();
    checkHourlyWaterReminder();
  }, 30000);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      updateWaterBadge();
      checkHourlyWaterReminder();
    }
  });
}
try { initWaterReminder(); } catch (e) { console.error('water init', e); }
setInterval(updateLiveDateAndTime, 1000);

// ===== المصحف الميسر بالتجويد والحركات (114 سورة كاملة) =====
const MUSHAF_BOOKMARK_KEY = 'quran_platform_mushaf_bm_v1';
const MUSHAF_CACHE_PREFIX = 'quran_platform_surah_v1_';

const ALL_114_SURAHS = [
  [1,"الفاتحة",7],[2,"البقرة",286],[3,"آل عمران",200],[4,"النساء",176],[5,"المائدة",120],
  [6,"الأنعام",165],[7,"الأعراف",206],[8,"الأنفال",75],[9,"التوبة",129],[10,"يونس",109],
  [11,"هود",123],[12,"يوسف",111],[13,"الرعد",43],[14,"إبراهيم",52],[15,"الحجر",99],
  [16,"النحل",128],[17,"الإسراء",111],[18,"الكهف",110],[19,"مريم",98],[20,"طه",135],
  [21,"الأنبياء",112],[22,"الحج",78],[23,"المؤمنون",118],[24,"النور",64],[25,"الفرقان",77],
  [26,"الشعراء",227],[27,"النمل",93],[28,"القصص",88],[29,"العنكبوت",69],[30,"الروم",60],
  [31,"لقمان",34],[32,"السجدة",30],[33,"الأحزاب",73],[34,"سبأ",54],[35,"فاطر",45],
  [36,"يس",83],[37,"الصافات",182],[38,"ص",88],[39,"الزمر",75],[40,"غافر",85],
  [41,"فصلت",54],[42,"الشورى",53],[43,"الزخرف",89],[44,"الدخان",59],[45,"الجاثية",37],
  [46,"الأحقاف",35],[47,"محمد",38],[48,"الفتح",29],[49,"الحجرات",18],[50,"ق",45],
  [51,"الذاريات",60],[52,"الطور",49],[53,"النجم",62],[54,"القمر",55],[55,"الرحمن",78],
  [56,"الواقعة",96],[57,"الحديد",29],[58,"المجادلة",22],[59,"الحشر",24],[60,"الممتحنة",13],
  [61,"الصف",14],[62,"الجمعة",11],[63,"المنافقون",11],[64,"التغابن",18],[65,"الطلاق",12],
  [66,"التحريم",12],[67,"الملك",30],[68,"القلم",52],[69,"الحاقة",52],[70,"المعارج",44],
  [71,"نوح",28],[72,"الجن",28],[73,"المزمل",20],[74,"المدثر",56],[75,"القيامة",40],
  [76,"الإنسان",31],[77,"المرسلات",50],[78,"النبأ",40],[79,"النازعات",46],[80,"عبس",42],
  [81,"التكوير",29],[82,"الانفطار",19],[83,"المطففين",36],[84,"الانشقاق",25],[85,"البروج",22],
  [86,"الطارق",17],[87,"الأعلى",19],[88,"الغاشية",26],[89,"الفجر",30],[90,"البلد",20],
  [91,"الشمس",15],[92,"الليل",21],[93,"الضحى",11],[94,"الشرح",8],[95,"التين",8],
  [96,"العلق",19],[97,"القدر",5],[98,"البينة",8],[99,"الزلزلة",8],[100,"العاديات",11],
  [101,"القارعة",11],[102,"التكاثر",8],[103,"العصر",3],[104,"الهمزة",9],[105,"الفيل",5],
  [106,"قريش",4],[107,"الماعون",7],[108,"الكوثر",3],[109,"الكافرون",6],[110,"النصر",3],
  [111,"المسد",5],[112,"الإخلاص",4],[113,"الفلق",5],[114,"الناس",6]
];

const BUILTIN_SURAHS = {
  1: [
    'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
    'الْحَمْدُ لِلَّهِ رَبِّ الْعَالَمِينَ',
    'الرَّحْمَٰنِ الرَّحِيمِ',
    'مَالِكِ يَوْمِ الدِّينِ',
    'إِيَّاكَ نَعْبُدُ وَإِيَّاكَ نَسْتَعِينُ',
    'اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ',
    'صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ'
  ],
  112: [
    'قُلْ هُوَ اللَّهُ أَحَدٌ',
    'اللَّهُ الصَّمَدُ',
    'لَمْ يَلِدْ وَلَمْ يُولَدْ',
    'وَلَمْ يَكُنْ لَهُ كُفُوًا أَحَدٌ'
  ],
  113: [
    'قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ',
    'مِنْ شَرِّ مَا خَلَقَ',
    'وَمِنْ شَرِّ غَاسِقٍ إِذَا وَقَبَ',
    'وَمِنْ شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ',
    'وَمِنْ شَرِّ حَاسِدٍ إِذَا حَسَدَ'
  ],
  114: [
    'قُلْ أَعُوذُ بِرَبِّ النَّاسِ',
    'مَلِكِ النَّاسِ',
    'إِلَٰهِ النَّاسِ',
    'مِنْ شَرِّ الْوَسْوَاسِ الْخَنَّاسِ',
    'الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ',
    'مِنَ الْجِنَّةِ وَالنَّاسِ'
  ]
};

function applyTajweedHighlights(text) {
  const t = String(text || ''), MK = /[\u064B-\u065F\u0670\u06D6-\u06ED]/, cl = [];
  for (const ch of t) { if (MK.test(ch) && cl.length) cl[cl.length - 1].m += ch; else cl.push({ b: ch, m: '' }); }
  const IK = 'تثجدذزسشصضطظفقك', has = (c, x) => c.m.includes(x);
  const nextBase = i => { for (let j = i + 1; j < cl.length; j++) { const b = cl[j].b; if (b !== ' ' && b !== '\u0640') return b; } return ''; };
  return cl.map((c, i) => {
    const p = cl[i - 1] || { b: '', m: '' }; let k = '';
    if ('قطبجد'.includes(c.b) && has(c, '\u0652')) k = 'qalqalah';
    else if ('نم'.includes(c.b) && has(c, '\u0651')) k = 'ghunnah';
    else if (has(c, '\u0653') || has(c, '\u0670') || (!c.m && ((c.b === 'ا' && has(p, '\u064E')) || (c.b === 'و' && has(p, '\u064F')) || (c.b === 'ي' && has(p, '\u0650'))))) k = 'madd';
    else if (((c.b === 'ن' && (has(c, '\u0652') || !/[\u064E\u064F\u0650\u0651]/.test(c.m))) || /[\u064B-\u064D]/.test(c.m)) && IK.includes(nextBase(i))) k = 'ikhfa';
    return k ? '<span class="tj-' + k + '">' + c.b + c.m + '</span>' : c.b + c.m;
  }).join('');
}

async function fetchSurahVerses(surahNum) {
  const cacheKey = MUSHAF_CACHE_PREFIX + surahNum;
  try {
    const cached = JSON.parse(safeStorageGet(cacheKey) || 'null');
    if (Array.isArray(cached) && cached.length > 0) return cached;
  } catch (e) {}
  if (BUILTIN_SURAHS[surahNum]) {
    safeStorageSet(cacheKey, JSON.stringify(BUILTIN_SURAHS[surahNum]));
    return BUILTIN_SURAHS[surahNum];
  }
  try {
    const json = await tbFetchJson('https://api.alquran.cloud/v1/surah/' + surahNum + '/quran-uthmani', 15000);
    const ayahs = json?.data?.ayahs?.map(a => a.text) || [];
    if (ayahs.length > 0) {
      safeStorageSet(cacheKey, JSON.stringify(ayahs));
      return ayahs;
    }
  } catch (e) {}
  const meta = ALL_114_SURAHS.find(x => x[0] === surahNum) || [surahNum, 'سورة', 1];
  return Array.from({ length: meta[2] }, (_, idx) => 'آية ' + toArNum(idx + 1) + ' — ' + meta[1] + ' (يتطلب اتصالًا بالإنترنت لتحميل نصها الكامل أول مرة)');
}

(function initMushafPages() {
  const zone = document.getElementById('mushafZone'), box = document.getElementById('mushafContent');
  if (!zone || !box) return;
  const $ = id => document.getElementById(id);
  const PK = 'quran_platform_mushaf_pos_v2', LK = 'tbq_last_v2', PC = 'tbq_page_v1_', MAXP = 604;
  const START = [1,2,50,77,106,128,151,177,187,208,221,235,249,255,262,267,282,293,305,312,322,332,342,350,359,367,377,385,396,404,411,415,418,428,434,440,446,453,458,467,477,483,489,496,499,502,507,511,515,518,520,523,526,528,531,534,537,542,545,549,551,553,554,556,558,560,562,564,566,568,570,572,574,575,577,578,580,582,583,585,586,587,587,589,590,591,591,592,593,594,595,595,596,596,597,597,598,598,599,599,600,600,601,601,601,602,602,603,603,603,604,604,604,604];
  const REC = [['ar.alafasy','مشاري العفاسي','ar.alafasy','Alafasy_128kbps'],['ar.husary','الحصري','ar.husary','Husary_128kbps'],['ar.husarymujawwad','الحصري (مجوّد)','ar.husarymujawwad','Husary_Mujawwad_128kbps'],['husary.muallim','الحصري (المعلّم)',null,'Husary_Muallim_128kbps'],['ar.minshawi','المنشاوي (مرتّل)','ar.minshawi','Minshawy_Murattal_128kbps'],['minshawy.mujawwad','المنشاوي (مجوّد)',null,'Minshawy_Mujawwad_192kbps'],['ar.abdulbasitmurattal','عبد الباسط (مرتّل)','ar.abdulbasitmurattal','Abdul_Basit_Murattal_192kbps'],['basit.mujawwad','عبد الباسط (مجوّد)',null,'Abdul_Basit_Mujawwad_128kbps'],['ayyoub','محمد أيوب','ar.muhammadayyoub','Muhammad_Ayyoub_128kbps'],['ar.mahermuaiqly','ماهر المعيقلي','ar.mahermuaiqly','Maher_AlMuaiqly_128kbps'],['sudais','السديس',null,'Abdurrahmaan_As-Sudais_192kbps'],['shuraym','الشريم',null,'Saood_ash-Shuraym_128kbps'],['shaatree','أبو بكر الشاطري',null,'Abu_Bakr_Ash-Shaatree_128kbps'],['wdod','عبد الودود حنيف (سورة كاملة)',null,null,'https://server8.mp3quran.net/wdod/']];
  const sel = $('mushafSurah'), pin = $('mushafPageIn'), rec = $('mushafReciter'), rep = $('mushafRepeat'), spd = $('mushafSpeed'), playBtn = $('mushafPlay'), bar = $('mushafAyahBar');
  const get = k => { try { return JSON.parse(safeStorageGet(k) || 'null'); } catch (e) { return null; } };
  const sname = n => (ALL_114_SURAHS.find(x => x[0] === n) || [0, ''])[1];
  sel.innerHTML = ALL_114_SURAHS.map(([n, nm]) => '<option value="' + n + '">' + toArNum(n) + '. سورة ' + nm + '</option>').join('');
  rec.innerHTML = REC.map(r => '<option value="' + r[0] + '">' + r[1] + '</option>').join('');
  try { const r = localStorage.getItem('tbq_reciter'); if (r && REC.some(x => x[0] === r)) rec.value = r; } catch (e) {}
  const setSum = () => { const r = REC.find(x => x[0] === rec.value); $('mushafRecSum').textContent = '' + (r ? r[1] : '') + ' · التكرار والسرعة'; };
  setSum();
  let page = 1, ayahs = [], cur = -1, pl = -1, left = 1, tok = 0, br = 0, started = false, playing = false, pTok = 0, have = new Set();
  const aud = new Audio(); aud.preload = 'auto';
  const DIA = /[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
  function norm(a) {
    if (a[2] === 1 && a[1] !== 1 && a[1] !== 9) {
      const w = a[3].split(' ');
      if (w.length > 4 && w[0].replace(DIA, '').replace(/ٱ/g, 'ا') === 'بسم') a[3] = w.slice(4).join(' ');
    }
    return a;
  }
  async function getPage(p) {
    const c = await tbPages.get(p); if (c) return c;
    try {
      const j = await tbFetchJson('https://api.alquran.cloud/v1/page/' + p + '/quran-uthmani', 15000);
      const a = (j.data.ayahs || []).map(x => norm([x.number, x.surah.number, x.numberInSurah, x.text]));
      if (a.length) { tbPages.set(p, a); return a; }
    } catch (e) {}
    return null;
  }
  /* ===== v342: طريقة العرض + لوحة الآية (ضغطة مطوّلة) (صفحة بصفحة / متصلة) ===== */
  const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; };
  let view = ls('tbq_view') === 'scroll' ? 'scroll' : 'page';
  let lastP = 1, moreJob = null;
  const css = document.createElement('style');
  css.textContent = '.mq-opts button.on{background:var(--primary);color:#fff;border-color:var(--primary)}' +
    '#mushafContent .mq-a{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}' +
    '.mq-sep{display:block;text-align:center;font:12px Tajawal,sans-serif;opacity:.65;border-bottom:1px dashed currentColor;margin:10px 0}.mq-more{text-align:center;padding:12px}' +
    '.mq-veil{position:fixed;inset:0;z-index:9000;background:rgba(0,0,0,.45);display:flex;align-items:flex-end;justify-content:center}.mq-veil[hidden]{display:none}' +
    '.mq-sheet{width:100%;max-width:640px;max-height:80vh;display:flex;flex-direction:column;background:var(--bg,#fff);color:var(--text,#222);border-radius:22px 22px 0 0;padding:14px 16px calc(16px + env(safe-area-inset-bottom,0px));font-family:Tajawal,Cairo,system-ui,sans-serif;direction:rtl}' +
    '.mq-head{display:flex;justify-content:space-between;align-items:center;gap:8px;font-weight:700}.mq-body{overflow:auto;margin-top:10px}' +
    '.mq-ayat{font-family:Amiri,serif;font-size:23px;line-height:2.1;text-align:center;padding:8px;border-bottom:1px solid var(--border,#ddd)}' +
    '.mq-menu{display:grid;gap:8px;margin-top:12px}.mq-menu button{padding:14px;font-size:16px}' +
    '.mq-text{font-size:17px;line-height:2.1;white-space:pre-line;padding:10px 2px}.mq-src{font-size:12px;opacity:.7}' +
    '.mq-tabs{display:flex;gap:6px;margin-top:10px}.mq-tabs button{flex:1;padding:8px 4px;font-size:13px}.mq-tabs button.on{background:var(--primary);color:#fff}';
  document.head.appendChild(css);
  const opts = document.createElement('div');
  opts.className = 'mushaf-toolbar mq-row mq-opts';
  opts.innerHTML = '<button type="button" class="secondary" data-view="page">صفحة بصفحة</button><button type="button" class="secondary" data-view="scroll">صفحة واحدة</button>';
  zone.querySelector('details.mq-set').before(opts);
  const more = document.createElement('div');
  more.className = 'mq-more'; more.hidden = true;
  more.innerHTML = '<button type="button" class="secondary">تحميل الصفحة التالية</button>';
  box.after(more);
  /* v343: لا تكرار مع لوحة الآية — لا شريط للآية، وزر الإيقاف يطفو أثناء التلاوة فقط */
  css.textContent += '#mushafAyahBar{display:none!important}#mushafPlay.mq-float{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(96px + env(safe-area-inset-bottom,0px));z-index:8000;width:auto;padding:12px 24px;border-radius:999px;box-shadow:0 6px 20px rgba(0,0,0,.3)}#mushafPlay.mq-idle{display:none}.mq-hint{text-align:center;font-size:13px;opacity:.7;margin:8px 0}';
  const hint = document.createElement('p');
  hint.className = 'mq-hint'; hint.textContent = 'اضغط مطوّلًا على الآية للتلاوة أو التفسير أو المعاني';
  box.before(hint);
  /* v344: تنبيه عند دخول المصحف ليعرف القارئ الضغطة المطوّلة */
  const tip = document.createElement('div');
  tip.className = 'mq-veil mq-tip'; tip.hidden = true; tip.style.alignItems = 'center'; tip.style.padding = '20px';
  tip.innerHTML = '<div class="mq-sheet" role="alertdialog" aria-modal="true" aria-labelledby="mqTipT" style="border-radius:22px;padding:22px 18px;text-align:center"><h3 id="mqTipT" style="margin:6px 0">تنبيه</h3><p style="line-height:2;margin:0 0 14px">اضغط <b>مطوّلًا</b> على أي آية لتختار:<br>التلاوة، أو التفسير، أو معاني الكلمات، أو حفظ موضع الوقف.</p><div class="mq-menu"><button type="button" data-tip="ok">فهمت</button><button type="button" class="secondary" data-tip="never">لا تُذكّرني مرة أخرى</button></div></div>';
  document.body.appendChild(tip);
  tip.onclick = e => { const b = e.target.closest('[data-tip]'); if (!b) return; if (b.dataset.tip === 'never') ls('tbq_tip', '1'); tip.hidden = true; };
  new IntersectionObserver(es => { const on = es[es.length - 1].isIntersecting; if (!on) tip.hidden = true; else if (ls('tbq_tip') !== '1') tip.hidden = false; }).observe(zone);
  document.body.appendChild(playBtn);
  const idle = () => playBtn.classList.toggle('mq-idle', playBtn.textContent.trim() === 'استماع');
  playBtn.classList.add('mq-float'); idle();
  new MutationObserver(idle).observe(playBtn, { childList: true, characterData: true, subtree: true });

  const tafMem = new Map();
  let tafDb = null;
  const tafIdb = (mode, fn) => new Promise(res => {
    try {
      if (!tafDb) tafDb = new Promise((ok, no) => { const q = indexedDB.open('tibyan-tafsir', 1); q.onupgradeneeded = () => q.result.createObjectStore('p'); q.onsuccess = () => ok(q.result); q.onerror = no; });
      tafDb.then(db => { const r = fn(db.transaction('p', mode).objectStore('p')); r.onsuccess = () => res(r.result); r.onerror = () => res(null); }).catch(() => res(null));
    } catch (e) { res(null); }
  });
  async function cached(k, load) {
    if (tafMem.has(k)) return tafMem.get(k);
    let m = await tafIdb('readonly', s => s.get(k));
    if (!m) {
      try { m = await load(); } catch (e) { return null; }
      if (!m) return null;
      tafIdb('readwrite', s => s.put(m, k));
    }
    tafMem.set(k, m); return m;
  }
  /* التفسير الميسر: يُجلب صفحةً صفحة (المفتاح رقم الآية العام) */
  const getTafsir = a => cached('ar.muyassar/' + a.pg, async () => {
    const j = await tbFetchJson('https://api.alquran.cloud/v1/page/' + a.pg + '/ar.muyassar', 15000), l = j.data.ayahs || [], m = {};
    l.forEach(x => { m[x.number] = x.text; }); return l.length ? m : null;
  });
  /* معاني الكلمات (السراج): تُجلب سورةً سورة (المفتاح رقم الآية في السورة) */
  const getMeanings = a => cached('seraj/' + a[1], async () => {
    const j = await tbFetchJson('https://quranenc.com/api/v1/translation/sura/arabic_seraj/' + a[1], 15000), l = j.result || [], m = {};
    l.forEach(x => { m[+x.aya] = String(x.translation || '').trim(); }); return l.length ? m : null;
  });
  const KINDS = {
    taf: { tab: 'التفسير', src: 'التفسير الميسر — مجمع الملك فهد لطباعة المصحف الشريف', get: getTafsir, key: a => a[0] },
    mean: { tab: 'معاني الكلمات', src: 'السراج في بيان غريب القرآن — موسوعة القرآن الكريم QuranEnc.com', get: getMeanings, key: a => a[2] }
  };
  const veil = document.createElement('div');
  veil.className = 'mq-veil'; veil.hidden = true;
  veil.innerHTML = '<div class="mq-sheet" role="dialog" aria-modal="true" aria-labelledby="mqTitle"><div class="mq-head"><span id="mqTitle"></span><button type="button" class="secondary" data-k="close" aria-label="إغلاق">✕</button></div><div class="mq-body"></div></div>';
  document.body.appendChild(veil);
  let sA = null, sKind = '', sTok = 0, openedAt = 0;
  const btn = (k, t, on) => '<button type="button" class="secondary' + (on ? ' on' : '') + '" data-k="' + k + '">' + t + '</button>';
  function closeSheet() { veil.hidden = true; sTok++; }
  async function paintSheet() {
    const a = sA, my = ++sTok, body = veil.querySelector('.mq-body'), i = ayahs.indexOf(a);
    $('mqTitle').textContent = 'سورة ' + sname(a[1]) + ' · الآية ' + toArNum(a[2]);
    body.innerHTML = '<div class="mq-ayat"></div>';
    body.firstChild.textContent = '﴿ ' + a[3] + ' ﴾';
    body.scrollTop = 0;
    if (!sKind) {
      body.insertAdjacentHTML('beforeend', '<div class="mq-menu"><b>ماذا تريد؟</b>' + btn('play', 'التلاوة') + btn('taf', KINDS.taf.tab) + btn('mean', KINDS.mean.tab) + btn('mark', 'حفظ موضع الوقف') + '</div>');
      return;
    }
    const K = KINDS[sKind];
    body.insertAdjacentHTML('beforeend', '<div class="mq-tabs">' + btn('play', 'التلاوة') + btn('taf', KINDS.taf.tab, sKind === 'taf') + btn('mean', KINDS.mean.tab, sKind === 'mean') + '</div><div class="mq-text">جارٍ التحميل…</div><div class="mq-src"></div><div class="mq-tabs">' + (i > 0 ? btn('prev', 'الآية السابقة') : '') + (i >= 0 && i < ayahs.length - 1 ? btn('next', 'الآية التالية') : '') + '</div>');
    const m = await K.get(a); if (my !== sTok) return;
    const out = body.querySelector('.mq-text');
    if (!m) { out.textContent = 'تعذّر التحميل. يلزم الاتصال بالإنترنت في المرة الأولى.'; return; }
    out.textContent = m[K.key(a)] || (sKind === 'mean' ? 'لا توجد ألفاظ غريبة مشروحة في هذه الآية.' : 'لا يوجد تفسير لهذه الآية.');
    body.querySelector('.mq-src').textContent = 'المصدر: ' + K.src;
  }
  function openSheet(i) {
    if (!ayahs[i]) return;
    cur = i; mark(); sA = ayahs[i]; sKind = ''; openedAt = Date.now(); veil.hidden = false; paintSheet();
  }
  veil.addEventListener('click', e => {
    if (Date.now() - openedAt < 450) return;
    if (e.target === veil) return closeSheet();
    const b = e.target.closest('[data-k]'); if (!b) return;
    const k = b.dataset.k, i = ayahs.indexOf(sA);
    if (k === 'close') return closeSheet();
    if (k === 'play') { closeSheet(); if (i >= 0) playAt(i, true); return; }
    if (k === 'mark') { closeSheet(); if (i >= 0) { cur = i; $('mushafAyahMark').click(); } return; }
    if (k === 'prev' || k === 'next') { const n = i + (k === 'next' ? 1 : -1); if (!ayahs[n]) return; sA = ayahs[n]; cur = n; mark(); return paintSheet(); }
    sKind = k; paintSheet();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !veil.hidden) closeSheet(); });
  /* الضغطة المطوّلة: تُلغى إن تحرّك الإصبع (تمرير أو سحب) */
  let hold = 0, hx = 0, hy = 0, held = false;
  const drop = () => { clearTimeout(hold); hold = 0; };
  box.addEventListener('pointerdown', e => {
    const el = e.target.closest('.mq-a'); held = false; drop(); if (!el || e.button) return;
    hx = e.clientX; hy = e.clientY;
    hold = setTimeout(() => { held = true; try { navigator.vibrate && navigator.vibrate(20); } catch (x) {} openSheet(+el.dataset.i); }, 500);
  });
  box.addEventListener('pointermove', e => { if (hold && Math.hypot(e.clientX - hx, e.clientY - hy) > 10) drop(); });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(n => box.addEventListener(n, drop));
  box.addEventListener('contextmenu', e => { const el = e.target.closest('.mq-a'); if (!el) return; e.preventDefault(); drop(); if (veil.hidden) openSheet(+el.dataset.i); });
  /* ===== v346: البحث في المصحف + القراءة الهادئة ===== */
  css.textContent += '.mq-quiet{position:fixed;inset:0;z-index:7000;overflow:auto;background:var(--bg,#fff);padding:calc(12px + env(safe-area-inset-top,0px)) 10px calc(90px + env(safe-area-inset-bottom,0px))}.mq-quiet[hidden],.mq-qbar[hidden]{display:none}.mq-quiet>*{max-width:640px;margin-left:auto;margin-right:auto}' +
    '.mq-qbar{position:fixed;left:0;right:0;bottom:0;z-index:7001;display:flex;gap:8px;justify-content:center;padding:10px 10px calc(10px + env(safe-area-inset-bottom,0px));background:var(--bg,#fff)}.mq-qbar button{padding:10px 16px;font-size:13px}' +
    '.mq-find input{width:100%;box-sizing:border-box;font-size:16px;padding:12px;margin-top:10px}.mq-res{display:block;width:100%;text-align:right;margin-top:8px;padding:10px 12px;line-height:2}.mq-res b{display:block;font-size:12px;opacity:.75}';
  const tools = document.createElement('div');
  tools.className = 'mushaf-toolbar mq-row';
  tools.innerHTML = '<button type="button" class="secondary" id="mushafSearch">البحث في المصحف</button><button type="button" class="secondary" id="mushafQuiet">قراءة هادئة</button>';
  opts.after(tools);

  const find = document.createElement('div');
  find.className = 'mq-veil mq-find'; find.hidden = true;
  find.innerHTML = '<div class="mq-sheet" role="dialog" aria-modal="true" aria-labelledby="mqFindT" style="height:85vh;max-height:85vh"><div class="mq-head"><span id="mqFindT">البحث في المصحف</span><button type="button" class="secondary" data-f="close" aria-label="إغلاق">✕</button></div><input type="search" placeholder="اكتب كلمة أو جزءًا من آية" aria-label="نص البحث" enterkeyhint="search"><div class="mq-src" aria-live="polite" style="margin-top:8px"></div><div class="mq-body"></div></div>';
  document.body.appendChild(find);
  const fIn = find.querySelector('input'), fMsg = find.querySelector('.mq-src'), fList = find.querySelector('.mq-body');
  /* توحيد الكتابة حتى يطابق البحثُ النصَّ مع التشكيل أو دونه */
  const plain = s => String(s).replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim();
  let index = null, indexJob = null, fTimer = 0;
  async function loadIndex() {
    let rows = await tafIdb('readonly', s => s.get('search/simple'));
    if (!rows) {
      const j = await tbFetchJson('https://api.alquran.cloud/v1/quran/quran-simple', 60000);
      rows = [];
      j.data.surahs.forEach(s => s.ayahs.forEach(x => { const r = norm([x.number, s.number, x.numberInSurah, x.text]); r.push(x.page); rows.push(r); }));
      if (!rows.length) throw 0;
      if (rows.length >= 6236) tafIdb('readwrite', s => s.put(rows, 'search/simple'));
    }
    return rows.map(r => ({ r, k: plain(r[3]) }));
  }
  async function runSearch() {
    const q = plain(fIn.value);
    fList.textContent = '';
    if (q.length < 2) { fMsg.textContent = 'اكتب حرفين على الأقل.'; return; }
    if (!index) {
      fMsg.textContent = 'جارٍ تجهيز البحث…';
      if (!indexJob) indexJob = loadIndex().then(x => { index = x; }).catch(() => {}).finally(() => { indexJob = null; });
      await indexJob;
      if (!index) { fMsg.textContent = 'تعذّر تجهيز البحث. يلزم الاتصال بالإنترنت في المرة الأولى.'; return; }
      if (q !== plain(fIn.value)) return;
      fList.textContent = '';
    }
    const hit = index.filter(x => x.k.includes(q));
    fMsg.textContent = !hit.length ? 'لا توجد نتائج.' : 'عدد الآيات: ' + toArNum(hit.length) + (hit.length > 100 ? ' (تظهر أول ' + toArNum(100) + ' منها)' : '');
    hit.slice(0, 100).forEach(({ r }) => {
      const b = document.createElement('button'), h = document.createElement('b');
      b.type = 'button'; b.className = 'secondary mq-res';
      h.textContent = 'سورة ' + sname(r[1]) + ' · الآية ' + toArNum(r[2]) + ' · صفحة ' + toArNum(r[4]);
      b.append(h, r[3]);
      b.onclick = async () => {
        find.hidden = true;
        if (await go(r[4], { g: r[0] })) { cur = ayahs.findIndex(a => a[0] === r[0]); mark(); }
      };
      fList.appendChild(b);
    });
  }
  $('mushafSearch').onclick = () => { find.hidden = false; fIn.focus(); };
  fIn.oninput = () => { clearTimeout(fTimer); fTimer = setTimeout(runSearch, 300); };
  find.onclick = e => { if (e.target === find || e.target.closest('[data-f="close"]')) find.hidden = true; };

  const qz = document.createElement('div'), qbar = document.createElement('div'), slot = document.createElement('div');
  qz.className = 'mq-quiet'; qz.hidden = true; qbar.className = 'mq-qbar'; qbar.hidden = true;
  qbar.innerHTML = '<button type="button" class="secondary" data-q="prev">السابقة</button><button type="button" data-q="exit">إنهاء القراءة الهادئة</button><button type="button" class="secondary" data-q="next">التالية</button>';
  document.body.append(qz, qbar);
  let quiet = false, oldOverflow = '';
  function setQuiet(on) {
    if (on === quiet) return;
    quiet = on;
    if (on) {
      slot.style.height = box.offsetHeight + 'px';
      box.before(slot); qz.append(box, more);
      oldOverflow = document.body.style.overflow; document.body.style.overflow = 'hidden';
    } else {
      slot.replaceWith(box); box.after(more);
      document.body.style.overflow = oldOverflow;
    }
    qz.hidden = qbar.hidden = !on; qz.scrollTop = 0;
    if (on) setTimeout(fillScreen, 100); else box.scrollIntoView({ block: 'start' });
  }
  $('mushafQuiet').onclick = () => setQuiet(true);
  qbar.onclick = e => {
    const b = e.target.closest('[data-q]'); if (!b) return;
    if (b.dataset.q === 'exit') return setQuiet(false);
    go(page + (b.dataset.q === 'next' ? 1 : -1), { top: true });
  };
  document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (!find.hidden) find.hidden = true; else if (veil.hidden) setQuiet(false); });
  function pageHtml(from) {
    let h = '<div class="mq-pg" data-p="' + ayahs[from].pg + '">';
    if (view === 'scroll') h += '<div class="mq-sep">صفحة ' + toArNum(ayahs[from].pg) + '</div>';
    for (let i = from; i < ayahs.length; i++) {
      const a = ayahs[i];
      if (a[2] === 1) h += '<div class="mushaf-surah-banner">سورة ' + sname(a[1]) + '</div>' + (a[1] !== 1 && a[1] !== 9 ? '<div class="mq-basm">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</div>' : '');
      h += '<span class="mq-a" data-i="' + i + '">' + applyTajweedHighlights(a[3]) + ' <span class="ayah-num">' + toArNum(a[2]) + '</span></span> ';
    }
    return h + '</div>';
  }
  const tagPage = (a, p) => a.map(x => { const y = x.slice(); y.pg = p; return y; });
  function paintMore() { more.hidden = !(view === 'scroll' && ayahs.length && lastP < MAXP); }
  function loadMore() {
    if (moreJob) return moreJob;
    if (view !== 'scroll' || !ayahs.length || lastP >= MAXP) return Promise.resolve(false);
    const my = tok, p = lastP + 1, btn = more.firstChild;
    btn.textContent = 'جاري التحميل...';
    const job = moreJob = getPage(p).then(a => {
      if (my !== tok) return false;
      if (!a) { btn.textContent = 'تعذّر التحميل — اضغط للمحاولة مرة أخرى'; return false; }
      const from = ayahs.length;
      ayahs = ayahs.concat(tagPage(a, p)); lastP = p;
      box.insertAdjacentHTML('beforeend', pageHtml(from)); mark(); paintMore();
      btn.textContent = 'تحميل الصفحة التالية';
      return true;
    }).finally(() => { if (moreJob === job) moreJob = null; });
    return job;
  }
  const near = () => !more.hidden && more.getClientRects().length && more.getBoundingClientRect().top < innerHeight + 500;
  const fillScreen = () => { if (near()) loadMore().then(ok => { if (ok) setTimeout(fillScreen, 60); }); };
  function showPageNo(p) {
    page = p; pin.value = p;
    $('statsMushaf').innerHTML = '<span class="stat-pill">صفحة ' + toArNum(p) + ' من ' + toArNum(MAXP) + '</span>';
    ls(LK, JSON.stringify({ p }));
  }
  let raf = 0;
  document.addEventListener('scroll', () => {
    if (raf || view !== 'scroll') return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      if (!box.getClientRects().length) return;
      let cp = null;
      box.querySelectorAll('.mq-pg').forEach(el => { if (!cp || el.getBoundingClientRect().top < innerHeight / 3) cp = el; });
      if (cp && +cp.dataset.p !== page) {
        showPageNo(+cp.dataset.p);
        const first = ayahs.find(a => a.pg === page); if (first) sel.value = String(first[1]);
      }
      fillScreen();
    });
  }, { passive: true, capture: true });
  const paintOpts = () => { opts.querySelectorAll('[data-view]').forEach(b => { const on = b.dataset.view === view; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); };
  paintOpts();
  opts.querySelectorAll('[data-view]').forEach(b => b.onclick = () => { if (view === b.dataset.view) return; view = b.dataset.view; ls('tbq_view', view); paintOpts(); go(page); });
  more.onclick = () => loadMore();
  function mark() {
    const bm = get(PK);
    box.querySelectorAll('.mq-a').forEach(el => {
      const i = +el.dataset.i;
      el.classList.toggle('sel', i === cur); el.classList.toggle('play', i === pl);
      el.classList.toggle('bm', !!bm && ayahs[i] && bm.g === ayahs[i][0]);
    });
    bar.hidden = cur < 0;
    if (cur >= 0 && ayahs[cur]) $('mushafAyahLbl').textContent = 'سورة ' + sname(ayahs[cur][1]) + ' · آية ' + toArNum(ayahs[cur][2]);
  }
  function render() {
    box.innerHTML = ayahs.length ? pageHtml(0) : ''; mark();
  }
  function stop() { playing = false; pTok++; pl = -1; aud.pause(); if (MS) MS.playbackState = 'none'; playBtn.textContent = 'استماع'; mark(); }
  async function go(p, o) {
    o = o || {};
    p = Math.min(MAXP, Math.max(1, Math.round(+p) || 1));
    const my = ++tok;
    moreJob = null; more.hidden = true; more.firstChild.textContent = 'تحميل الصفحة التالية';
    if (!o.keepAudio) stop();
    page = p; pin.value = p;
    box.innerHTML = '<div class="hint-text">جاري تحميل الصفحة...</div>';
    const a = await getPage(p);
    if (my !== tok) return false;
    if (!a) { box.innerHTML = '<div class="hint-text">تعذّر تحميل الصفحة. أول مرة تحتاج إنترنت، أو حمّل المصحف من الزر بالأعلى.</div>'; return false; }
    ayahs = tagPage(a, p); lastP = p; cur = -1; pl = -1; render(); paintMore(); if (view === 'scroll') setTimeout(fillScreen, 300);
    sel.value = String(a[0][1]); try { updateDl(); } catch (e) {}
    $('statsMushaf').innerHTML = '<span class="stat-pill">صفحة ' + toArNum(p) + ' من ' + toArNum(MAXP) + '</span>';
    try { localStorage.setItem(LK, JSON.stringify({ p })); } catch (e) {}
    if (o.g) { const i = a.findIndex(x => x[0] === o.g); if (i >= 0) { const el = box.querySelector('.mq-a[data-i="' + i + '"]'); el && el.scrollIntoView({ block: 'center' }); } }
    else if (o.top) { if (quiet) qz.scrollTop = 0; else zone.scrollIntoView({ block: 'start' }); }
    return true;
  }
  const pad = n => String(n).padStart(3, '0');
  const srcs = (a, id) => { const r = REC.find(x => x[0] === (id || rec.value)) || REC[0], o = []; if (r[4]) return [r[4] + pad(a[1]) + '.mp3']; if (r[3]) o.push('https://everyayah.com/data/' + r[3] + '/' + pad(a[1]) + pad(a[2]) + '.mp3'); if (r[2]) [128, 64].forEach(b => o.push('https://cdn.islamic.network/quran/audio/' + b + '/' + r[2] + '/' + a[0] + '.mp3')); return o; };
  const sm = () => { const r = REC.find(x => x[0] === rec.value); return r && r[4] ? r : null; };
  const url = a => srcs(a)[br] || '';
  const MS = 'mediaSession' in navigator ? navigator.mediaSession : null;
  function meta(i) {
    if (!MS || !window.MediaMetadata) return;
    const a = ayahs[i], r = REC.find(x => x[0] === rec.value);
    MS.metadata = new MediaMetadata({ title: 'سورة ' + sname(a[1]) + ' · آية ' + toArNum(a[2]), artist: r ? r[1] : '', album: 'تبيان · صفحة ' + toArNum(page), artwork: [{ src: 'icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icon-512.png', sizes: '512x512', type: 'image/png' }] });
    MS.playbackState = 'playing';
  }
  function playSurah(n) {
    if (n < 1 || n > 114) return;
    aud.pause();
    go(START[n - 1], { keepAudio: true }).then(ok => { if (!ok) return stop(); const i = ayahs.findIndex(a => a[1] === n && a[2] === 1); playAt(i >= 0 ? i : 0); });
  }
  const curSurah = () => (ayahs[pl >= 0 ? pl : Math.max(cur, 0)] || [0, 1])[1];
  if (MS) {
    const sh = (n, f) => { try { MS.setActionHandler(n, f); } catch (e) {} };
    sh('play', () => { if (playing) { aud.play().catch(() => {}); MS.playbackState = 'playing'; playBtn.textContent = 'إيقاف'; } });
    sh('pause', () => { aud.pause(); MS.playbackState = 'paused'; playBtn.textContent = 'استئناف'; });
    sh('previoustrack', () => playSurah(curSurah() - 1));
    sh('nexttrack', () => playSurah(curSurah() + 1));
  }
  /* ===== v160: تشغيل بلا فواصل — الآية التالية تُحمَّل مسبقًا في الذاكرة (أو من الصوت المحمّل أوفلاين) فتبدأ فور انتهاء السابقة ===== */
  const AC = 'tibyan-audio-v1', HAS_CACHE = 'caches' in window && /^https?:$/.test(location.protocol);
  const pre = new Map(), inflight = new Map();
  const akey = (id, g) => new URL('_tbaudio/' + id + '/' + g, location.href).href;
  function setSrc(u, isBlob) {
    const old = aud._blob; aud._blob = isBlob ? u : ''; aud.src = u;
    if (old && old !== u) setTimeout(() => URL.revokeObjectURL(old), 3000);
  }
  function dropPre(keep) {
    pre.forEach((u, g) => { if (!keep || !keep.includes(g)) { URL.revokeObjectURL(u); pre.delete(g); } });
  }
  async function fromCache(a) {
    if (!HAS_CACHE || !have.has(a[0])) return null;
    try {
      const c = await caches.open(AC), r = await c.match(akey(rec.value, a[0]));
      return r ? URL.createObjectURL(await r.blob()) : null;
    } catch (e) { return null; }
  }
  async function fromNet(a) {
    for (const sUrl of srcs(a)) {
      let t = 0;
      try {
        const ac = typeof AbortController === 'function' ? new AbortController() : null;
        t = setTimeout(() => ac && ac.abort(), 12000);
        const r = await fetch(sUrl, ac ? { mode: 'cors', signal: ac.signal } : { mode: 'cors' });
        if (!r.ok) continue;
        const b = await r.blob();
        if (b.size > 1500) return URL.createObjectURL(b);
      } catch (e) {} finally { clearTimeout(t); }
    }
    return null;
  }
  async function blobFor(a) {
    const g = a[0];
    if (pre.has(g)) { const u = pre.get(g); pre.delete(g); return u; }
    if (inflight.has(g)) { await inflight.get(g); if (pre.has(g)) { const u = pre.get(g); pre.delete(g); return u; } }
    return await fromCache(a);
  }
  async function prefetch(i, my) {
    const want = [];
    for (let k = 1; k <= 2; k++) if (ayahs[i + k]) want.push(ayahs[i + k]);
    if (!want.length && lastP < MAXP) { const np = await getPage(lastP + 1); if (np && np[0]) want.push(np[0]); }
    dropPre(want.map(a => a[0]));
    for (const a of want) {
      if (my !== pTok || !playing) return;
      const g = a[0]; if (pre.has(g) || inflight.has(g)) continue;
      const job = (async () => {
        let u = await fromCache(a);
        if (!u && navigator.onLine !== false) u = await fromNet(a);
        if (u) { if (my === pTok && playing) pre.set(g, u); else URL.revokeObjectURL(u); }
        else if (my === pTok && playing && srcs(a)[0]) { const w = new Audio(); w.preload = 'auto'; w.src = srcs(a)[0]; window._tbPre = w; } /* لو المصدر لا يسمح بالتحميل المسبق: نسخّن الكاش على الأقل */
      })();
      inflight.set(g, job);
      try { await job; } finally { inflight.delete(g); }
    }
  }
  let smN = 0, smToast = 0;
  /* قارئ بملفات سور كاملة (بدون فواصل آيات): يشغّل السورة من أولها ثم ينتقل للتي بعدها */
  function playSm(i) {
    const a = ayahs[i]; ++pTok;
    playing = true; pl = i; cur = i; br = 0; left = 1; smN = a[1];
    setSrc(srcs(a)[0], false); aud.defaultPlaybackRate = aud.playbackRate = +spd.value || 1; aud.play().catch(() => {});
    playBtn.textContent = 'إيقاف'; mark(); meta(i);
    if (!smToast) { smToast = 1; showToast('هذا القارئ يشغّل السورة كاملة من أولها'); }
  }
  function playAt(i, gesture) {
    if (i < 0 || i >= ayahs.length) return;
    if (sm()) return playSm(i);
    const my = ++pTok, a = ayahs[i];
    playing = true; pl = i; cur = i; br = 0; left = +rep.value || 1;
    playBtn.textContent = 'إيقاف'; mark(); meta(i);
    const begin = () => {
      aud.defaultPlaybackRate = aud.playbackRate = +spd.value || 1;
      aud.play().catch(() => {});
      prefetch(i, my);
      const el = box.querySelector('.mq-a[data-i="' + i + '"]'); el && el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    };
    if (pre.has(a[0])) { const u = pre.get(a[0]); pre.delete(a[0]); setSrc(u, true); return begin(); }
    /* أول ضغطة من المستخدم: نبدأ فورًا من الشبكة (متصفحات الآيفون تشترط ذلك) */
    if (gesture && navigator.onLine !== false) { setSrc(url(a), false); return begin(); }
    blobFor(a).then(u => { if (my !== pTok || !playing) { if (u) URL.revokeObjectURL(u); return; } setSrc(u || url(a), !!u); begin(); });
  }
  aud.addEventListener('ended', async () => {
    if (!playing) return;
    if (sm()) { if (smN < 114) return playSurah(smN + 1); return stop(); }
    if (--left > 0) { aud.currentTime = 0; aud.play().catch(() => {}); return; }
    if (pl + 1 < ayahs.length) return playAt(pl + 1);
    if (view === 'scroll') { const n = ayahs.length; await loadMore(); if (!playing) return; if (ayahs.length > n) playAt(n); else stop(); return; }
    if (page < MAXP && await go(page + 1, { keepAudio: true })) playAt(0); else stop();
  });
  aud.addEventListener('error', () => {
    if (!playing) return;
    if (sm()) { stop(); showToast('تعذّر تشغيل الصوت. تأكد من الإنترنت أو جرّب قارئًا آخر'); return; }
    if (aud._blob) { const bad = aud._blob; aud._blob = ''; br = 0; aud.src = url(ayahs[pl]); aud.play().catch(() => {}); setTimeout(() => URL.revokeObjectURL(bad), 3000); return; }
    if (br < srcs(ayahs[pl]).length - 1) { br++; aud.src = url(ayahs[pl]); aud.play().catch(() => {}); }
    else { stop(); showToast('تعذّر تشغيل الصوت. تأكد من الإنترنت أو جرّب قارئًا آخر'); }
  });
  box.addEventListener('click', e => {
    const el = e.target.closest('.mq-a'); if (!el) return;
    cur = +el.dataset.i; mark();
  });
  let tx = 0, ty = 0;
  box.addEventListener('touchstart', e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
  box.addEventListener('touchend', e => {
    const t = e.changedTouches[0], dx = t.clientX - tx, dy = t.clientY - ty;
    if (view === 'page' && Math.abs(dx) > 80 && Math.abs(dy) < 40) go(page + (dx > 0 ? 1 : -1), { top: true });
  }, { passive: true });
  $('mushafPrevPage').onclick = () => go(page - 1, { top: true });
  $('mushafNextPage').onclick = () => go(page + 1, { top: true });
  pin.onchange = () => go(pin.value);
  sel.onchange = () => go(START[(+sel.value || 1) - 1]);
  playBtn.onclick = () => { if (playing && aud.paused) { aud.play().catch(() => {}); playBtn.textContent = 'إيقاف'; if (MS) MS.playbackState = 'playing'; } else if (playing) stop(); else playAt(cur >= 0 ? cur : 0, true); };
  $('mushafAyahPlay').onclick = () => playAt(cur, true);
  rec.onchange = () => { setSum(); try { localStorage.setItem('tbq_reciter', rec.value); } catch (e) {} dropPre(); loadHave(); if (playing) playAt(pl); };
  spd.onchange = () => { aud.defaultPlaybackRate = aud.playbackRate = +spd.value || 1; };
  $('mushafAyahMark').onclick = () => {
    const a = ayahs[cur]; if (!a) return;
    safeStorageSet(PK, JSON.stringify({ p: a.pg, g: a[0], s: a[1], n: a[2] }));
    mark(); showToast('تم حفظ علامة الوقوف: سورة ' + sname(a[1]) + ' آية ' + toArNum(a[2]));
  };
  $('mushafGoBookmark').onclick = () => {
    const bm = get(PK);
    if (bm && bm.p) return go(bm.p, { g: bm.g });
    const old = get('quran_platform_mushaf_bm_v1');
    if (old && old.surahNum) return go(START[old.surahNum - 1]);
    showToast('لا توجد علامة وقوف بعد. اضغط مطوّلًا على آية ثم اختر «حفظ موضع الوقف»');
  };
  const dlBtn = $('mushafDownload');
  dlBtn.onclick = async () => {
    if (dlBtn.disabled) return;
    dlBtn.disabled = true;
    await tbPages.migrate();
    if ((await tbPages.count()) >= MAXP) { dlBtn.disabled = false; return showToast('المصحف محمّل بالكامل عندك'); }
    showToast('جاري تحميل المصحف (مرة واحدة)...');
    try {
      const j = await tbFetchJson('https://api.alquran.cloud/v1/quran/quran-uthmani', 60000), by = {};
      j.data.surahs.forEach(s => s.ayahs.forEach(x => (by[x.page] = by[x.page] || []).push(norm([x.number, s.number, x.numberInSurah, x.text]))));
      if (Object.keys(by).length < MAXP) throw 0;
      if (!(await tbPages.setMany(by))) throw 0;
      showToast('تم تحميل المصحف كاملًا للعمل بدون إنترنت');
    } catch (e) { showToast('تعذّر التحميل. تأكد من الإنترنت أو من المساحة المتاحة'); }
    finally { dlBtn.disabled = false; }
  };
  /* ===== v160: تحميل صوت القارئ (سورة أو القرآن كاملًا) للاستماع أوفلاين وبلا فواصل ===== */
  const cum = [0]; ALL_114_SURAHS.forEach(x => cum.push(cum[cum.length - 1] + x[2]));
  const TOTAL = cum[114];
  const dlSt = { run: false, cancel: false };
  const ar = n => (typeof toArNum === 'function' ? toArNum(n) : String(n));
  const dlSurahNo = () => (cur >= 0 && ayahs[cur]) ? ayahs[cur][1] : (+sel.value || 1);
  const listSurah = n => { const o = []; for (let k = 1; k <= ALL_114_SURAHS[n - 1][2]; k++) o.push([cum[n - 1] + k, n, k]); return o; };
  const listAll = () => { let o = []; for (let n = 1; n <= 114; n++) o = o.concat(listSurah(n)); return o; };
  const haveCount = (from, to) => { let c = 0; for (let g = from; g <= to; g++) if (have.has(g)) c++; return c; };
  const kbps = id => { const r = REC.find(x => x[0] === id) || REC[0]; const m = /(\d+)kbps/.exec(r[3] || ''); return m ? +m[1] : 128; };
  const mb = (cnt, id) => Math.max(1, Math.round(cnt * kbps(id) * 125 * 4.2 / 1048576));
  function updateDl() {
    const info = $('mushafDlInfo'); if (!info) return;
    if (!HAS_CACHE) { info.textContent = 'التحميل الصوتي يعمل من الرابط المنشور (https) فقط.'; ['mushafDlSurah', 'mushafDlAll', 'mushafDlClear'].forEach(i => { $(i).disabled = true; }); return; }
    if (sm()) { info.textContent = 'هذا القارئ يشغّل السورة كاملة من الإنترنت (دون إمكانية التحميل).'; ['mushafDlSurah', 'mushafDlAll'].forEach(i => { $(i).disabled = true; }); $('mushafDlClear').hidden = true; return; }
    ['mushafDlSurah', 'mushafDlAll'].forEach(i => { $(i).disabled = false; });
    const n = dlSurahNo(), cnt = ALL_114_SURAHS[n - 1][2], d1 = haveCount(cum[n - 1] + 1, cum[n]), dAll = have.size;
    info.textContent = 'سورة ' + sname(n) + ': ' + (d1 >= cnt ? 'محمّلة ✓' : ar(d1) + ' من ' + ar(cnt) + ' آية') + ' · القرآن: ' + ar(dAll) + ' من ' + ar(TOTAL) + ' آية';
    $('mushafDlSurah').textContent = d1 >= cnt ? '✓ صوت السورة محمّل' : 'تحميل صوت السورة';
    $('mushafDlAll').textContent = dAll >= TOTAL ? '✓ القرآن محمّل كاملًا' : 'تحميل القرآن كاملًا';
    $('mushafDlClear').hidden = !dAll;
  }
  async function loadHave() {
    const id = rec.value; have = new Set();
    if (HAS_CACHE) {
      try {
        const c = await caches.open(AC), pfx = akey(id, '');
        (await c.keys()).forEach(r => { if (r.url.indexOf(pfx) === 0) have.add(+r.url.slice(pfx.length)); });
      } catch (e) {}
    }
    if (id === rec.value) updateDl();
  }
  async function runDownload(list, label) {
    if (dlSt.run || !HAS_CACHE) return;
    const id = rec.value, rname = (REC.find(x => x[0] === id) || REC[0])[1];
    const todo = list.filter(a => !have.has(a[0]));
    if (!todo.length) { showToast('هذا الصوت محمّل بالفعل'); return; }
    let est = ''; try { if (navigator.storage && navigator.storage.estimate) { const e = await navigator.storage.estimate(); if (e.quota && e.quota - (e.usage || 0) < mb(todo.length, id) * 1048576 * 1.1) est = '\n⚠ المساحة المتاحة قد لا تكفي.'; } } catch (e) {}
    const okc = await tbConfirm('تحميل ' + label + ' بصوت «' + rname + '» (' + ar(todo.length) + ' آية، حوالي ' + ar(mb(todo.length, id)) + ' ميجابايت) للاستماع بدون إنترنت؟\nأبقِ التطبيق مفتوحًا أثناء التحميل. ولو انقطع تكمل من حيث وقف.' + est, 'ابدأ التحميل');
    if (!okc) return;
    try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {}
    dlSt.run = true; dlSt.cancel = false;
    const bar = $('mushafDlBar'), cancelBtn = $('mushafDlCancel');
    ['mushafDlSurah', 'mushafDlAll', 'mushafDlClear'].forEach(i => { $(i).disabled = true; });
    bar.hidden = false; cancelBtn.hidden = false; bar.max = todo.length; bar.value = 0;
    let done = 0, fail = 0, quota = false, firstFails = 0, idx = 0;
    const c = await caches.open(AC);
    async function one(a) {
      const k = akey(id, a[0]);
      for (const sUrl of srcs(a, id)) {
        for (let t = 0; t < 2; t++) {
          let tm = 0;
          try {
            const ac = typeof AbortController === 'function' ? new AbortController() : null;
            tm = setTimeout(() => ac && ac.abort(), 30000);
            const r = await fetch(sUrl, ac ? { mode: 'cors', signal: ac.signal } : { mode: 'cors' });
            if (!r.ok) break;
            const b = await r.blob();
            if (b.size < 1500) break;
            await c.put(k, new Response(b, { headers: { 'Content-Type': 'audio/mpeg' } }));
            return true;
          } catch (e) {
            if (e && (e.name === 'QuotaExceededError' || /quota/i.test(String(e.message)))) { quota = true; return false; }
          } finally { clearTimeout(tm); }
        }
      }
      return false;
    }
    async function worker() {
      while (!dlSt.cancel && !quota && idx < todo.length) {
        const a = todo[idx++];
        const ok = await one(a);
        if (ok) { done++; firstFails = 0; if (id === rec.value) have.add(a[0]); } else { fail++; if (!done) firstFails++; }
        bar.value = done + fail;
        if (!done && firstFails >= 8) { dlSt.cancel = true; }
        if ((done + fail) % 10 === 0 && id === rec.value) updateDl();
      }
    }
    await Promise.all([worker(), worker(), worker(), worker()]);
    dlSt.run = false; bar.hidden = true; cancelBtn.hidden = true;
    ['mushafDlSurah', 'mushafDlAll', 'mushafDlClear'].forEach(i => { $(i).disabled = false; });
    await loadHave();
    if (quota) showToast('المساحة امتلأت. تم تحميل ' + ar(done) + ' آية، احذف شيئًا ثم أعد المحاولة');
    else if (!done && fail) showToast('تعذّر التحميل. تأكد من الإنترنت، أو أن المصدر يسمح بالتحميل داخل التطبيق');
    else if (dlSt.cancel) showToast('تم إيقاف التحميل (حُمّلت ' + ar(done) + ' آية، والباقي يكمل لاحقًا)');
    else if (fail) showToast('تم تحميل ' + ar(done) + ' آية وتعذّر ' + ar(fail) + '. اضغط الزر مرة أخرى لإكمال الباقي');
    else showToast('تم تحميل ' + label + ' ✓ يعمل الآن بدون إنترنت');
  }
  $('mushafDlSurah').onclick = () => { const n = dlSurahNo(); runDownload(listSurah(n), 'سورة ' + sname(n)); };
  $('mushafDlAll').onclick = () => runDownload(listAll(), 'القرآن كاملًا');
  $('mushafDlCancel').onclick = () => { dlSt.cancel = true; };
  $('mushafDlClear').onclick = async () => {
    if (dlSt.run || !HAS_CACHE) return;
    const r = REC.find(x => x[0] === rec.value) || REC[0];
    if (!(await tbConfirm('حذف كل صوت «' + r[1] + '» المحمّل من الجهاز؟', 'حذف'))) return;
    try { const c = await caches.open(AC), pfx = akey(rec.value, ''); for (const k of await c.keys()) if (k.url.indexOf(pfx) === 0) await c.delete(k); } catch (e) {}
    await loadHave(); showToast('تم حذف الصوت المحمّل');
  };
  loadHave();
  const WK = 'quran_platform_wird_v1';
  const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const wd = () => Object.assign({ n: 2, p: 1, last: '', streak: 0 }, get(WK) || {});
  const wsave = w => safeStorageSet(WK, JSON.stringify(w));
  function wirdPaint() {
    const w = wd(), t = iso(new Date()), y = iso(new Date(Date.now() - 864e5)), e = Math.min(MAXP, w.p + w.n - 1), done = w.last === t;
    $('wirdN').value = String(w.n);
    $('wirdTxt').textContent = (done ? '✓ أتممت ورد اليوم. ورد غدًا: ' : 'ورد اليوم: ') + 'صفحة ' + toArNum(w.p) + (e > w.p ? ' إلى ' + toArNum(e) : '') + (w.streak && (done || w.last === y) ? ' · متتالي: ' + toArNum(w.streak) + ' يوم' : '');
    $('wirdSum').textContent = 'الورد اليومي · ' + (done ? 'تم ✓' : 'ص ' + toArNum(w.p));
    $('wirdDone').disabled = done;
  }
  $('wirdN').onchange = () => { const w = wd(); w.n = +$('wirdN').value || 2; wsave(w); wirdPaint(); };
  $('wirdSet').onclick = () => { const w = wd(); w.p = page; wsave(w); wirdPaint(); showToast('بداية الورد: صفحة ' + toArNum(page)); };
  $('wirdGo').onclick = () => go(wd().p, { top: true });
  $('wirdDone').onclick = () => {
    const w = wd(), t = iso(new Date()), y = iso(new Date(Date.now() - 864e5)); if (w.last === t) return;
    w.streak = (w.last === y ? w.streak : 0) + 1; w.last = t; w.p += w.n;
    if (w.p > MAXP) { w.p -= MAXP; showToast('ما شاء الله، ختمت المصحف!'); } else showToast('تقبّل الله، تم ورد اليوم');
    wsave(w); wirdPaint();
  };
  wirdPaint();
  function initial() {
    const bm = get(PK), last = (() => { try { return JSON.parse(localStorage.getItem(LK) || 'null'); } catch (e) { return null; } })();
    const old = get('quran_platform_mushaf_bm_v1');
    go((last && last.p) || (bm && bm.p) || (old && old.surahNum && START[old.surahNum - 1]) || 1);
  }
  new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { if (!started) { started = true; initial(); } } else if (started) stop();
  })).observe(zone);
})();

// ===== مواقيت الصلاة (حساب فلكي محلي) =====
const PT_KEY = 'quran_platform_prayer_v1';
const PT_CITIES = {
  /* مصر — المحافظات (عواصمها) */
  cairo: ['القاهرة', 30.0444, 31.2357, 'Africa/Cairo', 'eg'], giza: ['الجيزة', 30.0131, 31.2089, 'Africa/Cairo', 'eg'],
  alex: ['الإسكندرية', 31.2001, 29.9187, 'Africa/Cairo', 'eg'], qalyubia: ['القليوبية (بنها)', 30.4660, 31.1848, 'Africa/Cairo', 'eg'],
  sharqia: ['الشرقية (الزقازيق)', 30.5877, 31.5020, 'Africa/Cairo', 'eg'], dakahlia: ['الدقهلية (المنصورة)', 31.0409, 31.3785, 'Africa/Cairo', 'eg'],
  gharbia: ['الغربية (طنطا)', 30.7865, 31.0004, 'Africa/Cairo', 'eg'], monufia: ['المنوفية (شبين الكوم)', 30.5972, 30.9876, 'Africa/Cairo', 'eg'],
  beheira: ['البحيرة (دمنهور)', 31.0341, 30.4682, 'Africa/Cairo', 'eg'], kafr: ['كفر الشيخ', 31.1107, 30.9388, 'Africa/Cairo', 'eg'],
  damietta: ['دمياط', 31.4165, 31.8133, 'Africa/Cairo', 'eg'], portsaid: ['بورسعيد', 31.2653, 32.3019, 'Africa/Cairo', 'eg'],
  ismailia: ['الإسماعيلية', 30.5965, 32.2715, 'Africa/Cairo', 'eg'], suez: ['السويس', 29.9668, 32.5498, 'Africa/Cairo', 'eg'],
  nsinai: ['شمال سيناء (العريش)', 31.1316, 33.7984, 'Africa/Cairo', 'eg'], ssinai: ['جنوب سيناء (الطور)', 28.2410, 33.6222, 'Africa/Cairo', 'eg'],
  matruh: ['مطروح', 31.3543, 27.2373, 'Africa/Cairo', 'eg'], fayoum: ['الفيوم', 29.3084, 30.8428, 'Africa/Cairo', 'eg'],
  beni: ['بني سويف', 29.0661, 31.0994, 'Africa/Cairo', 'eg'], minya: ['المنيا', 28.1099, 30.7503, 'Africa/Cairo', 'eg'],
  asyut: ['أسيوط', 27.1783, 31.1859, 'Africa/Cairo', 'eg'], sohag: ['سوهاج', 26.5569, 31.6948, 'Africa/Cairo', 'eg'],
  qena: ['قنا', 26.1551, 32.7160, 'Africa/Cairo', 'eg'], luxor: ['الأقصر', 25.6872, 32.6396, 'Africa/Cairo', 'eg'],
  aswan: ['أسوان', 24.0889, 32.8998, 'Africa/Cairo', 'eg'], redsea: ['البحر الأحمر (الغردقة)', 27.2579, 33.8116, 'Africa/Cairo', 'eg'],
  newvalley: ['الوادي الجديد (الخارجة)', 25.4390, 30.5586, 'Africa/Cairo', 'eg'],
  /* مدن مصرية أخرى */
  oct6: ['٦ أكتوبر', 29.9285, 30.9188, 'Africa/Cairo', 'eg2'], sharm: ['شرم الشيخ', 27.9158, 34.3300, 'Africa/Cairo', 'eg2'],
  dahab: ['دهب', 28.5091, 34.5136, 'Africa/Cairo', 'eg2'], marsaalam: ['مرسى علم', 25.0676, 34.8790, 'Africa/Cairo', 'eg2'],
  siwa: ['سيوة', 29.2032, 25.5195, 'Africa/Cairo', 'eg2'], alamein: ['العلمين', 30.8307, 28.9546, 'Africa/Cairo', 'eg2'],
  /* دول عربية وأخرى */
  mecca: ['مكة المكرمة', 21.3891, 39.8579, 'Asia/Riyadh', 'ar'], medina: ['المدينة المنورة', 24.4672, 39.6111, 'Asia/Riyadh', 'ar'],
  jeddah: ['جدة', 21.4858, 39.1925, 'Asia/Riyadh', 'ar'], riyadh: ['الرياض', 24.7136, 46.6753, 'Asia/Riyadh', 'ar'],
  dubai: ['دبي', 25.2048, 55.2708, 'Asia/Dubai', 'ar'], kuwait: ['الكويت', 29.3759, 47.9774, 'Asia/Kuwait', 'ar'],
  doha: ['الدوحة', 25.2854, 51.5310, 'Asia/Qatar', 'ar'], manama: ['المنامة', 26.2285, 50.5860, 'Asia/Bahrain', 'ar'],
  muscat: ['مسقط', 23.5880, 58.3829, 'Asia/Muscat', 'ar'], amman: ['عمّان', 31.9539, 35.9106, 'Asia/Amman', 'ar'],
  jerusalem: ['القدس', 31.7683, 35.2137, 'Asia/Jerusalem', 'ar'], beirut: ['بيروت', 33.8938, 35.5018, 'Asia/Beirut', 'ar'],
  damascus: ['دمشق', 33.5138, 36.2765, 'Asia/Damascus', 'ar'], baghdad: ['بغداد', 33.3152, 44.3661, 'Asia/Baghdad', 'ar'],
  khartoum: ['الخرطوم', 15.5007, 32.5599, 'Africa/Khartoum', 'ar'], tripoli: ['طرابلس (ليبيا)', 32.8872, 13.1913, 'Africa/Tripoli', 'ar'],
  tunis: ['تونس', 36.8065, 10.1815, 'Africa/Tunis', 'ar'], algiers: ['الجزائر', 36.7538, 3.0588, 'Africa/Algiers', 'ar'],
  rabat: ['الرباط', 34.0209, -6.8416, 'Africa/Casablanca', 'ar'], casa: ['الدار البيضاء', 33.5731, -7.5898, 'Africa/Casablanca', 'ar'],
  istanbul: ['إسطنبول', 41.0082, 28.9784, 'Europe/Istanbul', 'ar'], london: ['لندن', 51.5074, -0.1278, 'Europe/London', 'ar']
};
const PT_METHODS = { egypt: { f: 19.5, i: 17.5 }, ummqura: { f: 18.5, im: 90 }, mwl: { f: 18, i: 17 } };
const PT_ROWS = [['fajr', 'الفجر'], ['sunrise', 'الشروق'], ['dhuhr', 'الظهر'], ['asr', 'العصر'], ['maghrib', 'المغرب'], ['isha', 'العشاء']];
let ptState = { city: 'cairo', method: 'egypt', notify: false, adhan: 'makkah', geo: null };
try { ptState = Object.assign(ptState, JSON.parse(safeStorageGet(PT_KEY) || '{}')); } catch (e) {}
let ptBuiltDay = '', ptDays = null, ptLastNotified = 0, ptPreNotified = 0;
const ptBootAt = Date.now();
let ptBlockedAt = 0;

/* v240: التحقق من صحة المنطقة الزمنية والإحداثيات المحفوظة — لو فيها قيمة غريبة (نص بدل رقم أو منطقة زمنية مش مدعومة في متصفح الجهاز) كان حساب المواقيت كله بيتعطل وتظهر البطاقة فاضية */
function ptTzOk(tz) { if (!tz || typeof tz !== 'string') return false; if (tz === 'Africa/Cairo') return true; try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); return true; } catch (e) { return false; } }
function ptLoc() {
  const g = ptState.geo;
  if (!ptBroken && ptState.city === 'geo' && g) {
    const la = parseFloat(g.lat), ln = parseFloat(g.lng);
    if (isFinite(la) && isFinite(ln) && Math.abs(la) <= 90 && Math.abs(ln) <= 180) {
      let tz = g.tz;
      if (!ptTzOk(tz)) { try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { tz = ''; } }
      if (!ptTzOk(tz)) tz = PT_EG;
      return { lat: la, lng: ln, tz: tz };
    }
  }
  const c = PT_CITIES[ptState.city] || PT_CITIES.cairo;
  return { lat: c[1], lng: c[2], tz: c[3] };
}

function ptCompute(loc, mt, y, m, d) {
  const R = Math.PI / 180, D = Date.UTC(y, m - 1, d, 12) / 864e5 + 2440587.5 - 2451545;
  const g = (357.529 + 0.98560028 * D) % 360, q = (280.459 + 0.98564736 * D) % 360;
  const L = (q + 1.915 * Math.sin(g * R) + 0.02 * Math.sin(2 * g * R)) % 360, e = 23.439 - 3.6e-7 * D;
  const RA = (((Math.atan2(Math.cos(e * R) * Math.sin(L * R), Math.cos(L * R)) / R / 15) % 24) + 24) % 24;
  const decl = Math.asin(Math.sin(e * R) * Math.sin(L * R));
  const eq = ((((q / 15 - RA) + 12) % 24) + 24) % 24 - 12;
  const noon = 12 - loc.lng / 15 - eq, lat = loc.lat * R;
  const hrs = c => Math.acos(Math.max(-1, Math.min(1, c / (Math.cos(decl) * Math.cos(lat))))) / R / 15;
  const T = a => hrs(-Math.sin(a * R) - Math.sin(decl) * Math.sin(lat));
  const asrA = Math.atan(1 / (1 + Math.tan(Math.abs(lat - decl))));
  const base = Date.UTC(y, m - 1, d), at = h => new Date(base + h * 36e5);
  const rise = noon - T(0.833), set = noon + T(0.833);
  return { fajr: at(noon - T(mt.f)), sunrise: at(rise), dhuhr: at(noon + 0.017),
    asr: at(noon + hrs(Math.sin(asrA) - Math.sin(decl) * Math.sin(lat))), maghrib: at(set),
    isha: at(mt.im ? set + mt.im / 60 : noon + T(mt.i)) };
}

const PT_CACHE_KEY = 'quran_platform_ptcache_v2';
const PT_API_METHOD = { egypt: 5, ummqura: 4, mwl: 3 };
const PT_KEYS = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
let ptCache = {}, ptFetching = false, ptFetchFailAt = 0, ptBroken = false;
try { ptCache = JSON.parse(safeStorageGet(PT_CACHE_KEY) || '{}') || {}; } catch (e) {}
/* توقيت القاهرة محسوب داخل التطبيق (قانون ٢٠٢٣: من آخر جمعة في أبريل حتى نهاية آخر خميس في أكتوبر) عشان ما نعتمد على بيانات التوقيت في الجهاز — الأجهزة القديمة ممكن تكون ناقصها التوقيت الصيفي */
const PT_EG = 'Africa/Cairo';
function ptEgyptOff(ms) {
  const y = new Date(ms + 2 * 36e5).getUTCFullYear();
  const lastDow = (yy, mo, dow) => { const last = new Date(Date.UTC(yy, mo + 1, 0)); return last.getUTCDate() - ((last.getUTCDay() - dow + 7) % 7); };
  const start = Date.UTC(y, 3, lastDow(y, 3, 5)) - 2 * 36e5, end = Date.UTC(y, 9, lastDow(y, 9, 4) + 1) - 3 * 36e5;
  return ms >= start && ms < end ? 180 : 120;
}
function ptShift(ms) { return new Date(ms + ptEgyptOff(ms) * 6e4); }
function ptDateStr(ms, tz) {
  if (tz === PT_EG) { const t = ptShift(ms); return t.getUTCFullYear() + '-' + String(t.getUTCMonth() + 1).padStart(2, '0') + '-' + String(t.getUTCDate()).padStart(2, '0'); }
  try { return new Intl.DateTimeFormat('en-CA', { timeZone: tz }).format(new Date(ms)); }
  catch (e) { const t = new Date(ms); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); }
}
function ptYMD(loc, k) { return ptDateStr(Date.now() + k * 864e5, loc.tz).split('-').map(Number); }
function ptCacheKey(loc, p) { return Number(loc.lat).toFixed(3) + ',' + Number(loc.lng).toFixed(3) + '|' + ptState.method + '|' + p.join('-'); }
function ptLocalToDate(y, m, d, hh, mm, tz) {
  if (tz === PT_EG) { const g = Date.UTC(y, m - 1, d, hh, mm); let t = g - 180 * 6e4; if (ptEgyptOff(t) !== 180) t = g - 120 * 6e4; return new Date(t); }
  const off = t => {
    const q = {};
    new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }).formatToParts(new Date(t)).forEach(x => { q[x.type] = +x.value; });
    return Date.UTC(q.year, q.month - 1, q.day, q.hour, q.minute) - Math.floor(t / 60000) * 60000;
  };
  const g = Date.UTC(y, m - 1, d, hh, mm); let t = g - off(g); t = g - off(t);
  return new Date(t);
}
function ptDay(k) {
  const loc = ptLoc(), mt = PT_METHODS[ptState.method] || PT_METHODS.egypt, p = ptYMD(loc, k), hit = ptCache[ptCacheKey(loc, p)];
  if (hit) { const r = {}; PT_KEYS.forEach(n => { r[n] = new Date(hit[n]); }); return r; }
  return ptCompute(loc, mt, p[0], p[1], p[2]);
}
function ptSourceUpdate() {
  const el = document.getElementById('ptSource'); if (!el) return;
  const loc = ptLoc(), online = !!ptCache[ptCacheKey(loc, ptYMD(loc, 0))];
  const when = ptState.lastSync ? new Intl.DateTimeFormat('ar-EG', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(ptState.lastSync)) : '';
  el.textContent = online ? 'المواقيت من الإنترنت ومحفوظة للأسبوع الجاي' + (when ? ' — آخر تحديث: ' + when : '') + '. تُحدَّث تلقائيًا كل ٦ ساعات ما دمت متصلًا بالإنترنت.' : 'مواقيت تقريبية محسوبة دون إنترنت — وتُحدَّث تلقائيًا عند الاتصال.';
}
async function ptFetchOnline(force) {
  if (ptFetching) return false;
  if (!force && Date.now() - ptFetchFailAt < 60000) return false;
  if (!navigator.onLine) { ptSourceUpdate(); return false; }
  ptFetching = true;
  const loc = ptLoc(); let changed = false, ok = false;
  try {
    for (const k of [-1, 0, 1, 2, 3, 4, 5, 6, 7]) {
      const p = ptYMD(loc, k), key = ptCacheKey(loc, p);
      if (!force && ptCache[key]) continue;
      const url = 'https://api.aladhan.com/v1/timings/' + String(p[2]).padStart(2, '0') + '-' + String(p[1]).padStart(2, '0') + '-' + p[0] + '?latitude=' + loc.lat + '&longitude=' + loc.lng + '&method=' + (PT_API_METHOD[ptState.method] || 5);
      const j = await tbFetchJson(url, 12000), t = j.data.timings, tz = (j.data.meta && j.data.meta.timezone) || loc.tz;
      const at = n => { const m = /(\d{1,2}):(\d{2})/.exec(t[n]); return ptLocalToDate(p[0], p[1], p[2], +m[1], +m[2], tz).toISOString(); };
      ptCache[key] = { fajr: at('Fajr'), sunrise: at('Sunrise'), dhuhr: at('Dhuhr'), asr: at('Asr'), maghrib: at('Maghrib'), isha: at('Isha') };
      changed = true;
    }
    ok = true;
  } catch (e) { ptFetchFailAt = Date.now(); }
  ptFetching = false;
  if (changed) {
    const keys = Object.keys(ptCache); keys.slice(0, Math.max(0, keys.length - 60)).forEach(x => delete ptCache[x]);
    safeStorageSet(PT_CACHE_KEY, JSON.stringify(ptCache));
    if (ok) { ptState.lastSync = Date.now(); safeStorageSet(PT_KEY, JSON.stringify(ptState)); }
    ptDays = null; ptTick();
  }
  ptSourceUpdate();
  return ok;
}
window.addEventListener('online', () => { ptDays = null; ptTick(); });

const ptAr = s => String(s).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const ptFmtCache = {};
function ptFormatter(tz) { const k = tz || '_'; return ptFmtCache[k] || (ptFmtCache[k] = new Intl.DateTimeFormat('ar-EG', Object.assign({ hour: 'numeric', minute: '2-digit', hour12: true }, tz ? { timeZone: tz } : {}))); }
const ptFmt = d => { const tz = ptLoc().tz; try { return ptFormatter(tz === PT_EG ? 'UTC' : tz).format(tz === PT_EG ? ptShift(+d) : d); } catch (e) {} try { return tz === PT_EG ? new Intl.DateTimeFormat('ar-EG', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'UTC' }).format(ptShift(+d)) : new Intl.DateTimeFormat('ar-EG', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: tz }).format(d); } catch (e) { return new Intl.DateTimeFormat('ar-EG', { hour: 'numeric', minute: '2-digit', hour12: true }).format(d); } };

function ptDow() { const q = ptDateStr(Date.now(), ptLoc().tz).split('-').map(Number); return new Date(Date.UTC(q[0], q[1] - 1, q[2])).getUTCDay(); }
function ptIsFri() { return ptDow() === 5; }
function ptName(k) { return k === 'dhuhr' && ptIsFri() ? 'الجمعة' : PT_ROWS.find(r => r[0] === k)[1]; }
function ptHrs(ms) {
  const tz = ptLoc().tz;
  if (tz === PT_EG) { const t = ptShift(ms); return t.getUTCHours() + t.getUTCMinutes() / 60; }
  const q = {}; new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', hour: 'numeric', minute: 'numeric' }).formatToParts(new Date(ms)).forEach(x => { q[x.type] = +x.value; });
  return q.hour + q.minute / 60;
}
function ptTimeHtml(d) {
  const f = ptFmt(d), m = /^(.+?)[\s\u00a0\u202f]*([صم])$/.exec(f);
  return m ? '<b>' + m[1] + '</b><small>' + m[2] + '</small>' : '<b>' + f + '</b>';
}
function tbMoonAge() { const jd = Date.now() / 864e5 + 2440587.5; const a = ((jd - 2451550.1) / 29.530588853) % 1; return a < 0 ? a + 1 : a; }
function tbMoonPath(p, R) {
  const rx = Math.abs(Math.cos(2 * Math.PI * p)) * R, right = p < .5, cres = p < .25 || p > .75;
  return 'M0 ' + (-R) + ' A' + R + ' ' + R + ' 0 0 ' + (right ? 1 : 0) + ' 0 ' + R + ' A' + rx.toFixed(2) + ' ' + R + ' 0 0 ' + (right ? (cres ? 0 : 1) : (cres ? 1 : 0)) + ' 0 ' + (-R) + 'Z';
}
function tbDialDraw() {
  const svgs = document.querySelectorAll('svg.tb-dial'); if (!svgs.length || !ptDays) return;
  const now = Date.now(), t = ptDays.t, R = 70, f = n => n.toFixed(1);
  const XY = h => { const a = (h - 12) * Math.PI / 12; return [80 + R * Math.sin(a), 80 - R * Math.cos(a)]; };
  const rise = ptHrs(+t.sunrise), set = ptHrs(+t.maghrib), nh = ptHrs(now);
  const keys = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
  const hit = keys.find(k => +t[k] > now), nk = hit || 'fajr';
  const [rx, ry] = XY(rise), [px, py] = XY(nh);
  let arc = '';
  if (nh > rise) { const eh = Math.min(nh, set), [ex, ey] = XY(eh); arc = 'M' + f(rx) + ' ' + f(ry) + ' A70 70 0 ' + ((eh - rise) * 15 > 180 ? 1 : 0) + ' 1 ' + f(ex) + ' ' + f(ey); }
  const sig = ptBuiltDay + '|' + nk + '|' + (+t.fajr);
  const lit = tbMoonPath(tbMoonAge(), 30);
  svgs.forEach(svg => {
    if (svg.dataset.sig !== sig) {
      svg.dataset.sig = sig;
      svg.querySelector('.d-dots').innerHTML = keys.map(k => { const [x, y] = XY(ptHrs(+t[k])); return k === nk ? '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="4.5" fill="#ffd98a"/>' : '<circle cx="' + f(x) + '" cy="' + f(y) + '" r="3.5" fill="rgba(255,255,255,.75)"/>'; }).join('') + '<circle cx="' + f(rx) + '" cy="' + f(ry) + '" r="5" fill="#fcefcf"/>';
    }
    svg.querySelector('.d-arc').setAttribute('d', arc);
    const dn = svg.querySelector('.d-now'); dn.setAttribute('cx', f(px)); dn.setAttribute('cy', f(py));
    const lp = svg.querySelector('.d-lit'); if (lp) lp.setAttribute('d', lit);
  });
}
function ptBuild() {
  ptFetchOnline();
  try { ptDays = { y: ptDay(-1), t: ptDay(0), n: ptDay(1) }; }
  catch (e) { ptBroken = true; ptDays = { y: ptDay(-1), t: ptDay(0), n: ptDay(1) }; }
  ptBuiltDay = ptDateStr(Date.now(), ptLoc().tz);
  const t = ptDays.t, n = ptDays.n, fri = ptIsFri();
  const ON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9zM16 8.5a5 5 0 010 7"/></svg>';
  const OFF = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 17h12l-2-3V10a4 4 0 00-8 0v4zM4 4l16 16"/></svg>';
  const I = p => '<svg viewBox="0 0 24 24" aria-hidden="true">' + p + '</svg>';
  const PTI = {
    fajr: I('<path d="M3 18h18M6.4 18a5.6 5.6 0 0 1 11.2 0M12 6.5V9M5 10.5l1.7 1.7M19 10.5l-1.7 1.7"/>'),
    sunrise: I('<path d="M3 18h18M7 18a5 5 0 0 1 10 0M12 4v6M9.5 6.5L12 4l2.5 2.5"/>'),
    dhuhr: I('<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.3 5.3L7 7M17 17l1.7 1.7M5.3 18.7L7 17M17 7l1.7-1.7"/>'),
    asr: I('<circle cx="12" cy="13" r="3.6"/><path d="M12 4.5v2M4.5 13h2M17.5 13h2M6.7 7.7l1.4 1.4M15.9 9.1l1.4-1.4M3 21h18"/>'),
    maghrib: I('<path d="M3 18h18M7 18a5 5 0 0 1 10 0M12 4v6M9.5 7.5L12 10l2.5-2.5"/>'),
    isha: I('<path d="M15 3a9 9 0 1 0 6 14 7.5 7.5 0 0 1-6-14z"/>'),
    qiyam: I('<path d="M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5z"/><path d="M17 3.5v3M15.5 5h3"/>')
  };
  PTI['fajr-next'] = PTI.fajr;
  const row = (k, label, sub, d, snd, rk) => {
    const on = snd && ptPrayerEnabled(k);
    const btn = snd
      ? '<button type="button" class="pt-snd' + (on ? '' : ' off') + '" data-snd="' + k + '" aria-pressed="' + on + '" aria-label="' + (on ? 'كتم أذان ' : 'تشغيل أذان ') + label + '">' + (on ? ON : OFF) + '</button>'
      : '<button type="button" class="pt-snd off dis" data-none="1" aria-label="' + label + ': بدون أذان">' + OFF + '</button>';
    return '<div class="pt-row' + (snd ? '' : ' mute') + '" data-k="' + (rk || k) + '" data-ts="' + (+d) + '"><span class="pt-ic" aria-hidden="true">' + (PTI[rk || k] || PTI.fajr) + '</span>' + btn + '<span class="pt-name">' + label + (sub ? '<em>' + sub + '</em>' : '') + '</span><span class="pt-time">' + ptTimeHtml(d) + '</span></div>';
  };
  const qiyam = new Date(+n.fajr - (+n.fajr - +t.maghrib) / 3);
  const list = document.getElementById('ptList');
  list.classList.toggle('gnoff', !ptState.notify);
  list.innerHTML =
    row('fajr', 'الفجر', '', t.fajr, true) + row('sunrise', 'الشروق', '', t.sunrise, false) +
    row('dhuhr', fri ? 'الجمعة' : 'الظهر', fri ? 'بدل الظهر' : '', t.dhuhr, true) +
    row('asr', 'العصر', '', t.asr, true) + row('maghrib', 'المغرب', '', t.maghrib, true) + row('isha', 'العشاء', '', t.isha, true) +
    '<div class="pt-sep" aria-hidden="true"></div>' +
    row('qiyam', 'القيام', 'ثلث الليل الأخير', qiyam, false) + row('fajr', 'فجر بكرة', '', n.fajr, true, 'fajr-next');
}
(function ptSndInit() {
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('#ptList .pt-snd'); if (!b) return;
    if (b.dataset.none) { showToast('الشروق والقيام بدون أذان'); return; }
    const k = b.dataset.snd; if (!k) return;
    if (!ptState.prayers) ptState.prayers = { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true };
    ptState.prayers[k] = !ptPrayerEnabled(k);
    const cb = document.querySelector('#ptPerPrayerBox input[data-pt-key="' + k + '"]'); if (cb) cb.checked = ptState.prayers[k];
    ptSave();
    showToast((ptState.prayers[k] ? 'تم تشغيل أذان ' : 'تم كتم أذان ') + ptName(k) + (ptState.notify ? '' : ' — الأذان متوقف عامةً من الإعدادات'));
  });
})();

function ptTick() {
  const list = document.getElementById('ptList');
  if (!list) return;
  const today = ptDateStr(Date.now(), ptLoc().tz);
  if (!ptDays || today !== ptBuiltDay) ptBuild();
  const now = Date.now(), t = ptDays.t;
  const seq = [['isha', ptDays.y.isha], ['fajr', t.fajr], ['dhuhr', t.dhuhr], ['asr', t.asr], ['maghrib', t.maghrib], ['isha', t.isha], ['fajr', ptDays.n.fajr]];
  let i = seq.findIndex((x, idx) => idx < seq.length - 1 && now >= +x[1] && now < +seq[idx + 1][1]);
  if (i < 0) { ptDays = null; return; }
  const prev = seq[i], next = seq[i + 1], name = k => ptName(k);
  try {
    const sec = document.getElementById('prayerTimes');
    if (sec) {
      sec.dataset.p = (i === 0 || i === 5) ? 'night' : i === 1 ? (now < +t.sunrise ? 'dawn' : 'morning') : i === 2 ? 'noon' : i === 3 ? 'afternoon' : 'sunset';
      sec.dataset.mood = localStorage.getItem('tbWidgetsMood') === '1' ? '1' : '0';
    }
  } catch (e) {}
  const left = Math.max(0, Math.floor((+next[1] - now) / 1000));
  const hh = Math.floor(left / 3600), mm = Math.floor(left % 3600 / 60), ss = left % 60;
  document.getElementById('ptNext').textContent = name(next[0]);
  const big = document.getElementById('ptBig'); if (big) big.innerHTML = ptTimeHtml(next[1]);
  document.getElementById('ptAt').textContent = 'الحالية: ' + name(prev[0]);
  const pill = document.getElementById('ptPill'); if (pill) pill.textContent = hmFmtLeft(left * 1000);
  document.getElementById('ptCount').textContent = ptAr([hh, mm, ss].map(x => String(x).padStart(2, '0')).join(':'));
  document.getElementById('ptBar').style.width = (100 * (now - +prev[1]) / (+next[1] - +prev[1])).toFixed(2) + '%';
  const nowKey = i === 0 ? '' : prev[0], nextKey = i === 5 ? 'fajr-next' : next[0];
  list.querySelectorAll('.pt-row').forEach(row => {
    const k = row.dataset.k;
    row.classList.toggle('now', k === nowKey);
    row.classList.toggle('next', k === nextKey);
    row.classList.toggle('past', +row.dataset.ts < now && k !== nowKey);
  });
  tbDialDraw();
  const hj = document.getElementById('ptHijri');
  if (hj) { const dk = ptBuiltDay; if (hj.dataset.d !== dk) { hj.dataset.d = dk; hj.textContent = new Intl.DateTimeFormat('ar-SA-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date()); } }
  let ck = document.getElementById('ptClock');
  if (!ck) { const src = document.getElementById('ptSource'); if (src) { ck = document.createElement('div'); ck.id = 'ptClock'; ck.className = src.className; ck.style.marginTop = '4px'; src.insertAdjacentElement('afterend', ck); } }
  if (ck) { const mk = Math.floor(Date.now() / 60000); if (ck.dataset.m !== String(mk)) { ck.dataset.m = String(mk); ck.textContent = 'الساعة الآن في مدينتك حسب جهازك: ' + ptFmt(new Date()) + ' — لو مش مظبوطة اضبط «التاريخ والوقت تلقائيًا» من إعدادات الجهاز.'; } }
  if (ptState.pre && left > 0 && left <= 600 && ptPreNotified !== +next[1]) {
    ptPreNotified = +next[1];
    playWaterChime(); showToast('باقي ١٠ دقائق على صلاة ' + name(next[0]));
  }
  /* نافذة ٥ دقايق (بدل ثانيتين) عشان لو المتصفح بطّأ المؤقت أو رجعت للتطبيق متأخر ما يفوتش الأذان */
  const late = now - +prev[1];
  const lastSaved = +(safeStorageGet('quran_platform_pt_last') || 0);
  const justEntered = late >= 0 && late <= 300000 && ptLastNotified !== +prev[1] && lastSaved !== +prev[1];
  if (justEntered) {
    ptLastNotified = +prev[1];
    safeStorageSet('quran_platform_pt_last', String(+prev[1]));
    const fresh = Date.now() - ptBootAt > 4000 || late <= 30000;
    const prayerAllowed = ptPrayerEnabled(prev[0]);
    if (ptState.notify && prayerAllowed && fresh) {
      if (late <= 90000) {
        playAdhanSound(false);
        triggerInAppAlert('موعد الصلاة', 'حان الآن موعد صلاة ' + name(prev[0]), 'prayerTimes', 'الذهاب للصلاة');
      } else {
        triggerInAppAlert('موعد الصلاة', 'دخل وقت صلاة ' + name(prev[0]) + ' من ' + arMinutes(Math.max(1, Math.round(late / 60000)), ptAr), 'prayerTimes', 'الذهاب للصلاة');
      }
    }
  }
}

function ptPrayerEnabled(k) {
  if (!ptState.prayers || typeof ptState.prayers !== 'object') return true;
  if (Object.prototype.hasOwnProperty.call(ptState.prayers, k)) return !!ptState.prayers[k];
  return true;
}

let alertTargetTab = null;
let alertAction = null;
function triggerInAppAlert(title, message, targetTab, actionLabel, actionFn) {
  alertAction = actionFn || null;
  const bd = document.getElementById('appAlertBackdrop');
  const tEl = document.getElementById('appAlertTitle');
  const bEl = document.getElementById('appAlertBody');
  const aBtn = document.getElementById('appAlertActionBtn');
  if (tEl) tEl.textContent = title || 'إشعار تِبيان';
  if (bEl) bEl.textContent = message || '';
  alertTargetTab = targetTab || null;
  if (aBtn) {
    aBtn.textContent = actionLabel || 'فتح القسم';
    aBtn.style.display = (alertTargetTab || alertAction) ? '' : 'none';
  }
  showToast(message || title);
  if (bd) bd.classList.add('open');
}

(function initInAppAlertAndMorningAdhkar() {
  const bd = document.getElementById('appAlertBackdrop');
  const closeFn = () => bd && bd.classList.remove('open');
  document.getElementById('appAlertClose')?.addEventListener('click', closeFn);
  document.getElementById('appAlertDismissBtn')?.addEventListener('click', closeFn);
  bd?.addEventListener('click', e => { if (e.target.id === 'appAlertBackdrop') closeFn(); });
  document.getElementById('appAlertActionBtn')?.addEventListener('click', () => {
    const tab = alertTargetTab;
    closeFn();
    if (alertAction) { const f = alertAction; alertAction = null; f(); return; }
    if (tab) {
      document.querySelector('.seg-tab[data-tab="' + tab + '"]')?.click();
    }
  });

  // ربط أزرار تنبيه كل صلاة
  if (!ptState.prayers) ptState.prayers = { fajr: true, dhuhr: true, asr: true, maghrib: true, isha: true };
  document.querySelectorAll('#ptPerPrayerBox input[data-pt-key]').forEach(cb => {
    const k = cb.dataset.ptKey;
    cb.checked = ptPrayerEnabled(k);
    cb.addEventListener('change', () => {
      if (!ptState.prayers) ptState.prayers = {};
      ptState.prayers[k] = cb.checked;
      ptSave();
    });
  });

  // إعداد وقت أذكار الصباح وإشعارها من التطبيق
  const MORN_KEY = 'quran_platform_morning_adhkar_v1';
  const MORN_FIRED_KEY = 'quran_platform_morning_adhkar_fired_v1';
  let mCfg = { enabled: false, time: '07:00' };
  try { mCfg = Object.assign(mCfg, JSON.parse(safeStorageGet(MORN_KEY) || '{}')); } catch (e) {}
  const mChk = document.getElementById('morningRemEnabled');
  const mInp = document.getElementById('morningRemTime');
  if (mChk) mChk.checked = !!mCfg.enabled;
  if (mInp) mInp.value = mCfg.time || '07:00';
  const saveMCfg = () => {
    mCfg = { enabled: !!(mChk && mChk.checked), time: (mInp && mInp.value) || '07:00' };
    safeStorageSet(MORN_KEY, JSON.stringify(mCfg));
  };
  mChk?.addEventListener('change', () => {
    saveMCfg();
    if (mChk.checked) showToast('تم تفعيل تنبيه أذكار الصباح الساعة ' + (mCfg.time || '07:00'));
  });
  mInp?.addEventListener('change', () => {
    saveMCfg();
    showToast('تم حفظ وقت أذكار الصباح (' + (mCfg.time || '07:00') + ')');
  });

  document.getElementById('btnTestMorningAlert')?.addEventListener('click', () => {
    const t = (mInp && mInp.value) || mCfg.time || '07:00';
    playWaterChime();
    triggerInAppAlert('أذكار الصباح', 'تنبيه أذكار الصباح — الوقت المحدد: ' + t, 'hisnZone', 'فتح حصن المسلم', () => { document.querySelector('.seg-tab[data-tab="hisnZone"]')?.click(); hisnOpen('morning'); });
  });

  function checkMorningAdhkarAlert() {
    if (!mCfg.enabled) return;
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const curHM = hh + ':' + mm;
    const targetHM = mCfg.time || '07:00';
    const dayStr = now.toLocaleDateString('en-CA');
    const firedTag = dayStr + '@' + targetHM;
    if (curHM === targetHM && safeStorageGet(MORN_FIRED_KEY) !== firedTag) {
      safeStorageSet(MORN_FIRED_KEY, firedTag);
      playWaterChime();
      triggerInAppAlert('أذكار الصباح', 'حان وقت أذكار الصباح (' + targetHM + ')', 'hisnZone', 'فتح حصن المسلم', () => { document.querySelector('.seg-tab[data-tab="hisnZone"]')?.click(); hisnOpen('morning'); });
    }
  }

  checkMorningAdhkarAlert();
  setInterval(checkMorningAdhkarAlert, 5000);
})();

const ALADHAN_CDN = 'https://cdn.aladhan.com/audio/adhans/';
const ADHAN_SOURCES = {
  afasy: [ALADHAN_CDN + 'a7.mp3'],
  afasy2: [ALADHAN_CDN + 'a9.mp3'],
  afasy_dubai: [ALADHAN_CDN + 'a4.mp3'],
  nafees: [ALADHAN_CDN + 'a1.mp3'],
  zahrani: [ALADHAN_CDN + 'a11-mansour-al-zahrani.mp3'],
  ozcan: [ALADHAN_CDN + 'a2.mp3'],
  makkah: [
    'https://www.islamcan.com/audio/adhan/azan1.mp3',
    'https://media.sd.ultralinks.org/adhan/makkah.mp3'
  ],
  madinah: [
    'https://www.islamcan.com/audio/adhan/azan2.mp3',
    'https://www.islamcan.com/audio/adhan/azan1.mp3'
  ],
  egypt: [
    'https://www.islamcan.com/audio/adhan/azan15.mp3',
    'https://www.islamcan.com/audio/adhan/azan1.mp3'
  ]
};

function updateAdhanTestBtn(playing) {
  const btn = document.getElementById('ptTestAdhan');
  if (!btn) return;
  btn.textContent = playing ? '⏹ إيقاف الأذان' : '🔊 تجربة الأذان';
}

function stopAdhanSound() {
  const aud = document.getElementById('ptAdhanAudio');
  if (aud) {
    aud.pause();
    aud.currentTime = 0;
  }
  updateAdhanTestBtn(false);
}

function playAdhanSound(isTest = false) {
  const voice = ptState.adhan || 'makkah';
  const aud = document.getElementById('ptAdhanAudio');
  if (voice === 'chime' || !aud) {
    playWaterChime();
    if (isTest) showToast('تم تشغيل نغمة التنبيه');
    return;
  }
  if (isTest && !aud.paused) {
    stopAdhanSound();
    return;
  }
  const urls = voice === 'custom' ? [ptState.adhanUrl].filter(u => /^https:\/\//i.test(u || '')) : (ADHAN_SOURCES[voice] || ADHAN_SOURCES.makkah);
  if (!urls.length) { showToast('اكتب رابط الأذان الأول (يبدأ بـ https://)'); return; }
  let idx = 0;
  const tryPlay = () => {
    if (idx >= urls.length) {
      updateAdhanTestBtn(false);
      playWaterChime();
      showToast('تعذّر تحميل ملف الأذان حاليًا، تم تشغيل نغمة بديلة');
      return;
    }
    aud.src = urls[idx++];
    aud.currentTime = 0;
    updateAdhanTestBtn(true);
    aud.play().catch(err => {
      if (err && err.name === 'NotAllowedError') {
        updateAdhanTestBtn(false);
        ptBlockedAt = Date.now();
        triggerInAppAlert('الأذان', 'المتصفح منع تشغيل الصوت تلقائيًا. اضغط الزر لتشغيل الأذان.', null, '▶ شغّل الأذان', () => playAdhanSound(true));
        return;
      }
      tryPlay();
    });
  };
  aud.onended = () => updateAdhanTestBtn(false);
  aud.onerror = () => tryPlay();
  tryPlay();
}

function ptSave() { safeStorageSet(PT_KEY, JSON.stringify(ptState)); ptDays = null; ptFillCities(); ptTick(); }
function ptFillCities() {
  const sel = document.getElementById('ptCity');
  const grp = (g, label) => `<optgroup label="${label}">` + Object.entries(PT_CITIES).filter(([k, v]) => v[4] === g).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('') + '</optgroup>';
  let html = grp('eg', 'مصر — المحافظات') + grp('eg2', 'مدن مصرية أخرى') + grp('ar', 'دول عربية وأخرى');
  if (ptState.geo) html = `<option value="geo">${ptState.geo.n || 'موقعي'}</option>` + html;
  sel.innerHTML = html; sel.value = (ptState.city === 'geo' && !ptState.geo) ? 'cairo' : ptState.city;
  document.getElementById('ptMethod').value = ptState.method;
  document.getElementById('ptNotify').checked = !!ptState.notify;
  const av = document.getElementById('ptAdhanVoice');
  if (av) av.value = ptState.adhan || 'makkah';
  const ac = document.getElementById('ptAdhanCustom');
  if (ac) { ac.value = ptState.adhanUrl || ''; ac.style.display = (ptState.adhan === 'custom') ? '' : 'none'; }
  const wk = document.getElementById('ptWake'); if (wk) wk.checked = !!ptState.wake;
  document.getElementById('ptPre').checked = !!ptState.pre;
}
function initPrayerTimes() {
  ptFillCities();
  document.getElementById('ptCity').addEventListener('change', e => { ptState.city = e.target.value; ptSave(); });
  document.getElementById('ptMethod').addEventListener('change', e => { ptState.method = e.target.value; ptSave(); });
  document.getElementById('ptNotify').addEventListener('change', e => { ptState.notify = e.target.checked; ptSave(); if (e.target.checked) showToast('تم تفعيل الأذان عند دخول وقت الصلاة'); });
  document.getElementById('ptAdhanVoice')?.addEventListener('change', e => { ptState.adhan = e.target.value; stopAdhanSound(); ptSave(); });
  document.getElementById('ptTestAdhan')?.addEventListener('click', () => playAdhanSound(true));
  document.getElementById('ptPre').addEventListener('change', e => { ptState.pre = e.target.checked; ptSave(); });
  document.getElementById('ptGeo').addEventListener('click', () => {
    if (!navigator.geolocation) { showToast('المتصفح لا يدعم تحديد الموقع'); return; }
    navigator.geolocation.getCurrentPosition(pos => {
      ptState.geo = { lat: pos.coords.latitude, lng: pos.coords.longitude, tz: Intl.DateTimeFormat().resolvedOptions().timeZone, n: 'موقعي الحالي' };
      ptState.city = 'geo'; ptSave(); showToast('تم ضبط المواقيت على موقعك');
    }, () => showToast('تعذّر تحديد الموقع، اختر مدينتك من القائمة'), { timeout: 10000 });
  });
  document.getElementById('ptAdhanCustom')?.addEventListener('change', e => { ptState.adhanUrl = e.target.value.trim(); ptSave(); });
  document.getElementById('ptSync')?.addEventListener('click', async () => {
    showToast('جاري تحديث المواقيت…');
    const ok = await ptFetchOnline(true);
    showToast(ok ? 'تم تحديث المواقيت من الإنترنت' : 'تعذّر التحديث — تأكد من الاتصال بالإنترنت');
  });
  if ('wakeLock' in navigator) {
    document.getElementById('ptWakeLbl').style.display = '';
    document.getElementById('ptWake').addEventListener('change', e => { ptState.wake = e.target.checked; ptSave(); ptWakeApply(); });
  }
  const ptAuto = () => { if (navigator.onLine && Date.now() - (ptState.lastSync || 0) > 6 * 3600e3) ptFetchOnline(true); };
  setInterval(ptAuto, 30 * 60 * 1000);
  window.addEventListener('online', ptAuto);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { ptTick(); ptAuto(); ptWakeApply(); } });
  window.addEventListener('pageshow', () => ptTick());
  setTimeout(ptAuto, 4000);
  ptWakeApply();
  ptTick(); setInterval(ptTick, 1000);
}
let ptWakeLock = null;
async function ptWakeApply() {
  try {
    if (ptState.wake && 'wakeLock' in navigator && document.visibilityState === 'visible') {
      if (!ptWakeLock) { ptWakeLock = await navigator.wakeLock.request('screen'); ptWakeLock.addEventListener('release', () => { ptWakeLock = null; }); }
    } else if (ptWakeLock) { await ptWakeLock.release(); ptWakeLock = null; }
  } catch (e) {}
}
initPrayerTimes();

// ===== تقرير شهري + دمج + إعدادات الماء + تذكير النسخة =====
function allStudentNames() {
  const seen = new Map();
  const add = n => { const c = normalizeStudentName(n); if (c && !seen.has(studentKey(c))) seen.set(studentKey(c), c); };
  readRows('appt').forEach(r => add(r[0])); readRows('plan').forEach(r => add(r[0]));
  readAbsenceLog().forEach(e => add(e.name)); readRosterStudents().forEach(x => add(x.name));
  return [...seen.values()].sort((a, b) => a.localeCompare(b, 'ar'));
}
function fillStudentSelects() {
  const hiddenS = new Set(readHiddenRosterNames());
  const names = allStudentNames().filter(n => !hiddenS.has(studentKey(n)));
  ['repStudent', 'mergeFrom', 'mergeTo'].forEach(id => {
    const el = document.getElementById(id); if (!el) return;
    const cur = el.value;
    el.innerHTML = '<option value="">' + (id === 'mergeFrom' ? '— الاسم الخاطئ —' : id === 'mergeTo' ? '— الاسم الصحيح —' : '— اختر الطالب —') + '</option>' + names.map(n => `<option value="${escapeHTML(n)}">${escapeHTML(n)}</option>`).join('');
    if (names.includes(cur)) el.value = cur;
  });
}
function mergeStudents(a, b) {
  const ka = studentKey(a), nb = normalizeStudentName(b);
  ['appt', 'plan'].forEach(kind => {
    const rows = readRows(kind);
    rows.forEach(r => { if (studentKey(r[0]) === ka) r[0] = nb; });
    safeStorageSet(storageKey(kind), JSON.stringify(rows));
  });
  const log = readAbsenceLog(); log.forEach(e => { if (studentKey(e.name) === ka) e.name = nb; }); writeAbsenceLog(log);
  let roster = readRosterStudents();
  const had = roster.some(x => studentKey(x.name) === studentKey(nb) && studentKey(x.name) !== ka);
  roster = roster.filter(x => !(had && studentKey(x.name) === ka));
  roster.forEach(x => { if (studentKey(x.name) === ka) x.name = nb; });
  writeRosterStudents(roster);
  // الجدول الأسبوعي والمجموعات: لو فضلوا بالاسم الخاطئ هيرجّعوه في تسميع اليوم تلقائيًا
  const wk = readWeeklyScheduleMap();
  if (wk[ka]) {
    const kb = studentKey(nb);
    if (!wk[kb]) wk[kb] = { ...wk[ka], name: nb };
    delete wk[ka];
    writeWeeklyScheduleMap(wk);
  }
  try {
    const gl = readGroups();
    gl.forEach(g => {
      const had2 = (g.members || []).some(m => studentKey(m) === studentKey(nb));
      g.members = (g.members || []).filter(m => studentKey(m) !== ka || !had2).map(m => studentKey(m) === ka ? nb : m);
    });
    writeGroups(gl);
  } catch (e) {}
  const hd = readHiddenRosterNames().filter(x => x !== ka);
  writeHiddenRosterNames(hd);
  loadKind('appt'); loadKind('plan'); refreshAllViews();
}
function openMonthlyReport() {
  const name = document.getElementById('repStudent').value, ym = document.getElementById('repMonth').value;
  if (!name || !ym) { showToast('اختر الطالب والشهر أولًا'); return; }
  const k = studentKey(name), inM = d => String(d || '').startsWith(ym), E = escapeHTML;
  const appts = readRows('appt').filter(r => studentKey(r[0]) === k && inM(r[4]));
  const plans = readRows('plan').filter(r => studentKey(r[0]) === k && inM(r[1])).sort((a, b) => String(a[1]).localeCompare(String(b[1])));
  const absDates = new Set();
  appts.forEach(r => { if (isAbsentStatus(r[7])) absDates.add(r[4]); });
  readAbsenceLog().forEach(e => { if (studentKey(e.name) === k && inM(e.date)) absDates.add(e.date); });
  const heard = plans.filter(r => r[4] === 'سمّع').length;
  const avg = i => { const v = plans.map(r => Number(r[i])).filter(x => Number.isFinite(x) && x >= 1 && x <= 5); return v.length ? (v.reduce((a, b) => a + b, 0) / v.length).toFixed(1) : '—'; };
  const monthLabel = new Date(ym + '-01T12:00:00').toLocaleDateString('ar-EG', { month: 'long', year: 'numeric' });
  const rows = plans.map(r => `<tr><td>${E(r[1])}</td><td>${E(r[3] || '—')}</td><td>${E(r[4] || '—')}</td><td>${E(r[5] || '—')}</td><td>${E(r[6] || '—')}</td><td>${E(r[7] || '—')}</td></tr>`).join('') || '<tr><td colspan="6">لا توجد سجلات تسميع في هذا الشهر</td></tr>';
  const html = `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>تقرير ${E(name)} - ${E(monthLabel)}</title><style>
body{font-family:Tahoma,Arial,sans-serif;margin:0;padding:24px;color:#1c2a26;background:#fff;line-height:1.7}
h1{margin:0 0 4px;font-size:22px;color:#0f4a43}.sub{color:#6a7a73;margin-bottom:18px}
.box{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:10px;margin-bottom:18px}
.box div{border:1px solid #e7e1d3;border-radius:12px;padding:10px 12px;background:#faf8f3}.box b{display:block;font-size:20px;color:#0f4a43}
table{width:100%;border-collapse:collapse;font-size:14px}th,td{border:1px solid #e7e1d3;padding:8px;text-align:right}th{background:#efeadc}
.abs{margin:14px 0;color:#b91c1c}button{margin-top:18px;padding:10px 18px;border:0;border-radius:10px;background:#12695e;color:#fff;font-size:15px}
@media print{button{display:none}body{padding:0}}
/* === Tibyan v74 Clean Polish (No Bottom Nav) === */
.clock-time, .clock-date, .stat-pill, .counter, .water-count, .ds-time, .pt-clock, .pt-countdown, .dhikr-count, .mushaf-meta, .metric-val, .num-tabular {
  font-variant-numeric: tabular-nums;
  font-feature-settings: "tnum" 1, "lnum" 1;
}

.mushaf-page, .quran-verse, .dhikr-text, .dhikr-ar {
  line-height: 1.95;
  overflow-wrap: anywhere;
}

.panel.active {
  animation: tibyanPanelIn .18s ease-out;
}

@keyframes tibyanPanelIn {
  from { opacity: 0; transform: translateY(4px); }
  to { opacity: 1; transform: none; }
}

.tibyan-empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 16px 14px;
  margin: 4px 0;
  border-radius: 14px;
  border: 1px dashed var(--border-strong);
  background: var(--surface-2);
  color: var(--muted);
  text-align: center;
  font-size: 13px;
  line-height: 1.6;
}

.tibyan-empty-state svg,
svg.tibyan-empty-icon {
  display: block !important;
  width: 28px !important;
  height: 28px !important;
  min-width: 28px !important;
  max-width: 28px !important;
  min-height: 28px !important;
  max-height: 28px !important;
  color: var(--primary);
  opacity: .85;
  flex: 0 0 28px !important;
}

.tibyan-empty-state strong {
  color: var(--text);
  font-size: 13.5px;
  font-weight: 700;
}

@media (prefers-reduced-motion: reduce) {
  .panel.active {
    animation: none !important;
  }
}

@media print {
  .tibyan-empty-state {
    display: none !important;
  }
}
</style></head><body>
<h1>تقرير الطالب: ${E(name)}</h1><div class="sub">${E(monthLabel)}</div>
<div class="box"><div>مواعيد الشهر<b>${appts.length}</b></div><div>مرات التسميع<b>${heard}</b> <small>من ${plans.length}</small></div><div>أيام الغياب<b>${absDates.size}</b></div><div>متوسط الحفظ<b>${avg(6)}</b></div><div>متوسط التجويد<b>${avg(7)}</b></div></div>
${window.cuReportHtml ? window.cuReportHtml(name) : ''}
<table><thead><tr><th>التاريخ</th><th>المقرر</th><th>الحالة</th><th>الإتقان</th><th>الحفظ</th><th>التجويد</th></tr></thead><tbody>${rows}</tbody></table>
<div class="abs">${absDates.size ? 'أيام الغياب: ' + [...absDates].sort().map(E).join('، ') : ''}</div>
<div style="text-align:center;font-size:12px;color:#666;margin-top:18px">© 2026 <bdi>Moamen Hasib</bdi> — تِبيان — جميع الحقوق محفوظة<br>اللهم صلِّ وسلِّم على نبينا محمد ﷺ</div>
<button onclick="window.print()">🖨️ طباعة / حفظ PDF</button></body></html>`;
  const w = window.open('', '_blank');
  if (!w) { showToast('المتصفح منع فتح النافذة، اسمح بالنوافذ المنبثقة'); return; }
  w.document.open(); w.document.write(html); w.document.close();
}
function initExtras() {
  healWeeklyGhosts(); /* v160 */
  const m = document.getElementById('repMonth'); if (m) m.value = getTodayISO().slice(0, 7);
  document.getElementById('btnReport')?.addEventListener('click', openMonthlyReport);
  document.getElementById('btnMerge')?.addEventListener('click', async () => {
    const a = document.getElementById('mergeFrom').value, b = document.getElementById('mergeTo').value;
    if (!a || !b) { showToast('اختر الاسمين'); return; }
    if (a === b) { showToast('الاسمان متطابقان'); return; }
    if (!(await tbConfirm('دمج «' + a + '» داخل «' + b + '»؟ لا يمكن التراجع عن هذا الإجراء.', 'دمج'))) return;
    mergeStudents(a, b); showToast('تم الدمج');
  });
  const cfg = waterCfg(), wm = document.getElementById('waterMins'), wg = document.getElementById('waterGoal');
  if (wm) { wm.value = String(cfg.mins); wm.addEventListener('change', () => { safeStorageSet('quran_platform_water_cfg_v1', JSON.stringify({ mins: Number(wm.value), goal: waterCfg().goal })); showToast('تم حفظ مدة التنبيه'); }); }
  if (wg) { wg.value = cfg.goal; wg.addEventListener('change', () => { safeStorageSet('quran_platform_water_cfg_v1', JSON.stringify({ mins: waterCfg().mins, goal: Math.min(20, Math.max(1, parseInt(wg.value, 10) || 8)) })); updateWaterBadge(); }); }
  updateWaterBadge(); fillStudentSelects();
  // ترحيل مفاتيح الأسماء القديمة مرة واحدة
  if (!safeStorageGet('quran_platform_keymig_v1')) {
    try {
      const wk = readWeeklyScheduleMap(), nw = {};
      Object.keys(wk).forEach(key => { nw[studentKey(wk[key] && wk[key].name || key)] = wk[key]; });
      safeStorageSet(weeklyScheduleStorageKey(), JSON.stringify(nw));
      safeStorageSet(rosterHiddenKeyFix(), JSON.stringify(readHiddenRosterNames().map(studentKey)));
    } catch (e) {}
    safeStorageSet('quran_platform_keymig_v1', '1');
  }
  setTimeout(() => {
    const st = backupState(), day = getTodayISO();
    if (st.due && !(window.tbQuiet && window.tbQuiet()) && safeStorageGet('quran_platform_backup_nag_v1') !== day) {
      safeStorageSet('quran_platform_backup_nag_v1', day);
      showActionPill(driveLinked() ? 'ارفع نسخة على Drive الآن' : 'احفظ نسخة احتياطية الآن', backupQuick, 15000);
    }
  }, 2500);
}
function rosterHiddenKeyFix() { return 'quran_platform_hidden_roster_v1'; }
initExtras();

// ===== قفل التطبيق (رقم سري) =====
const PIN_KEY = 'quran_platform_pin_v1';
function pinHash(str) {
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < str.length; i++) { const c = str.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}
function pinRead() { try { return JSON.parse(safeStorageGet(PIN_KEY) || 'null'); } catch (e) { return null; } }
function pinCheck(pin) { const r = pinRead(); return !!r && pinHash(r.s + pin) === r.h; }
function pinSetState() {
  const el = document.getElementById('pinState'); if (!el) return;
  const on = !!pinRead();
  el.textContent = (on ? 'القفل مفعّل: يطلب التطبيق الرقم السري عند الفتح وبعد دقيقتين من الابتعاد عنه.' : 'القفل غير مفعّل.') + ' القفل حاجز بسيط يمنع الاطلاع العابر، وليس تشفيرًا للبيانات.';
  document.getElementById('btnPinRemove').style.display = on ? '' : 'none';
  document.getElementById('btnPinSet').textContent = on ? 'تغيير الرقم' : 'تفعيل القفل';
}
function initPinLock() {
  const lock = document.getElementById('pinLock'), dots = [...document.querySelectorAll('#pinDots i')], pad = document.getElementById('pinPad');
  if (!lock || !pad) return;
  let entered = '', hiddenAt = 0;
  const AR = d => '٠١٢٣٤٥٦٧٨٩'[d];
  pad.innerHTML = [1, 2, 3, 4, 5, 6, 7, 8, 9, '', 0, '⌫'].map(k => k === '' ? '<span></span>' : `<button type="button" data-k="${k}">${typeof k === 'number' ? AR(k) : k}</button>`).join('');
  const paint = () => dots.forEach((d, i) => d.classList.toggle('on', i < entered.length));
  const open = () => { entered = ''; paint(); lock.classList.add('show'); };
  const press = k => {
    if (!lock.classList.contains('show')) return;
    if (k === '⌫') entered = entered.slice(0, -1); else if (entered.length < 4) entered += k;
    paint();
    if (entered.length === 4) {
      if (pinCheck(entered)) { lock.classList.remove('show'); entered = ''; paint(); }
      else { lock.classList.add('bad'); setTimeout(() => { lock.classList.remove('bad'); entered = ''; paint(); }, 380); }
    }
  };
  pad.addEventListener('click', e => { const b = e.target.closest('button'); if (b) press(b.dataset.k); });
  document.addEventListener('keydown', e => { if (/^[0-9]$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('⌫'); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) hiddenAt = Date.now();
    else if (pinRead() && hiddenAt && Date.now() - hiddenAt > 120000) open();
  });
  document.getElementById('btnPinSet')?.addEventListener('click', async () => {
    const inp = document.getElementById('pinNew'), v = inp.value.trim();
    if (!/^\d{4}$/.test(v)) { showToast('اكتب 4 أرقام فقط'); return; }
    if (pinRead()) { const cur = await tbPrompt('أدخل الرقم السري الحالي', 'pin'); if (cur === null) return; if (!pinCheck(cur.trim())) { showToast('الرقم الحالي غير صحيح'); return; } }
    const s = Math.random().toString(36).slice(2, 10);
    safeStorageSet(PIN_KEY, JSON.stringify({ s, h: pinHash(s + v) }));
    inp.value = ''; pinSetState(); showToast('تم حفظ الرقم السري');
  });
  document.getElementById('btnPinRemove')?.addEventListener('click', async () => {
    const cur = await tbPrompt('أدخل الرقم السري لإلغاء القفل', 'pin');
    if (cur === null) return;
    if (!pinCheck(cur.trim())) { showToast('الرقم غير صحيح'); return; }
    safeStorageSet(PIN_KEY, ''); pinSetState(); showToast('تم إلغاء القفل');
  });
  pinSetState();
  if (pinRead()) open();
}
initPinLock();

(function () {
  const btn = document.getElementById('btnPalette'), pop = document.getElementById('palPop');
  if (!btn || !pop) return;
  const set = o => { pop.classList.toggle('open', o); btn.setAttribute('aria-expanded', o ? 'true' : 'false'); };
  btn.addEventListener('click', e => { e.stopPropagation(); set(!pop.classList.contains('open')); });
  document.addEventListener('click', e => { if (!pop.contains(e.target) && !btn.contains(e.target)) set(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
})();
/* ===== v105: إشعار التحديث + جولة المستخدم الجديد ===== */
/* بطاقات «الجديد»: تعريف بالخدمات اللي بيقدمها التطبيق فقط (الميزة + مكانها + إيه اللي بتديه للمستخدم).
   مفيش فيها إصلاحات أو مشاكل. غيّر TB_NEWS_ID مع كل خدمة جديدة بس، وإصدارات الإصلاح من غير تغيير الرقم ما بتظهرش بطاقات. */
const TB_NEWS_ID = 'n159';
const TB_NEWS = [
  { t: 'في أي جزء؟ + مستوى صعب في تحدّي الكبار', d: 'أُضيفت لعبة «في أي جزء؟» (آية، ومن أي جزء من القرآن؟)، وصار لكل ألعاب «تحدّي الكبار» مستوى «صعب» تختاره من شاشة الإعداد: خيارات أكثر تقاربًا، فتناسب الطلاب المتميزين. أول مرة تحتاج إنترنت (نحو ١ ميجا) ثم تعمل بدونه.' },
  { t: 'تحدّي الكبار: أربع ألعاب أصعب', d: 'من «الألعاب» أضيف قسم «تحدّي الكبار»: «الآية التالية» (أيّ آية تأتي بعدها؟)، و«المتشابهات اللفظية» (آيات تتشابه بدايتها، من أي سورة؟)، و«أحداث السيرة» (ما الذي وقع أولًا؟)، و«مكي أم مدني؟» (من السور المتفق عليها). متاحة دايمًا في ألعاب المعلم. وفي ركن الطالب تظهر لمن تفتحها له من «بيانات الطالب» (ثم أرسل له رابطًا جديدًا)، وتنطوي عندهم ألعاب الصغار وتُفتح بضغطة. تُحتسب نقاطها مثل باقي الألعاب.' },
  { t: 'ثلاث ألعاب جديدة للصغار', d: 'أُضيفت في ركن الطالب وفي ألعاب المعلم: «ظل الصورة» (خمّن صاحب الظل)، و«أصوات الحيوانات» (من يقول مواء؟)، و«ترتيب القصة» (رتّب الصور: ماذا يحدث أولًا؟). بلا عدّاد وقت، وتُحتسب نقاطها مثل باقي الألعاب.' },
  { t: 'ألعاب جديدة وترتيب أنظف لركن الطالب', d: 'أُضيفت ثلاث ألعاب (للطالب وفي ألعاب المعلم): «من الحرف للصورة» و«أخلاق وآداب» و«أكمل النمط»، وتُحتسب نقاطها مثل باقي الألعاب. وصار الواجب وموعد التسميع أول ما يراه الطفل، تليهما النجمة ولوحة الشرف وليلة النجوم.' },
  { t: 'لوحة الشرف في ركن الطالب', d: 'صارت لوحة شرف الأسبوع تظهر داخل رابط كل طالب: أعلى ٥ بأسمائهم الأولى، وترتيب الطالب نفسه، وكم نقطة تفصله عن اللي قبله، لتشجيع التنافس الطيب. هي لقطة وقت إنشاء الرابط، فأرسل رابطًا جديدًا لتحديثها. وتقدر تُخفيها من «بيانات الطالب» ← «لوحة الشرف في رابط الطالب».' },
  { t: 'شهادات التقدير للطلاب والطالبات', d: 'من زر «شهادة» جنب اسم أي طالب تصدر شهادة تقدير تُطبع أو تُحفظ PDF، بـ ١٢ تصميمًا منها ٦ خاصة بالطالبات، وبصياغة مؤنثة تلقائيًا. التطبيق يقترح «طالبة» من الاسم، ويفتكر اختيارك لكل طالب، وتُسجَّل الشهادات في النسخة الاحتياطية.' },
  { t: 'حديقة الحفظ', d: 'كل سورة يسمّعها الطالب تصبح وردة في حديقته: بذرة ثم نبتة ثم برعم ثم وردة متفتحة، وتذبل لو مرّت ١٤ يومًا بلا مراجعة. تُبنى من تسميعك المسجّل تلقائيًا، وتراها في بطاقة الطالب، وتصل للطفل داخل «رابط الطالب».' },
  { t: 'نجمة تِبيان رفيقة الطفل', d: 'في صفحة الطالب نجمة تشجّعه برسائل متجددة تناسب حاله، وتكبر مع نقاطه ووروده. تقدر تكتب لها رسالة تظهر للطفل على لسانها من «بيانات الطالب» ← «رسالة تظهر للطفل على لسان النجمة».' },
  { t: 'ليلة النجوم', d: 'الطفل يختار نيّة يومه، وإن حققها تفتح له نجمة في سماء صفحته بضغطة منك على «+ حقّق نيّته» في بطاقة الطالب. وتقدر تضيف نيّات خاصة بحلقتك من «بيانات الطالب». أرسل للطفل رابطًا جديدًا ليرى كل ما سبق.' },
  { t: 'ألعاب بالصور للصغار', d: 'في صفحة الطالب ألعاب جديدة للأصغر سنًا: ما اسم الصورة؟ وما اللون؟ وكم عددها؟ وأيهما مختلف؟ وذاكرة الصور، وتحسب نقاطها مثل باقي الألعاب.' },
  { t: 'الطلاب من خارج مصر', d: 'حدّد بلد الطالب ولغته من «إضافة طالب» أو من زر «بلد الطالب ولغته» في بطاقة الطالب، فيظهر موعد الحلقة بتوقيته بجانب موعدك في «جدول اليوم». ويجهّز لك زر «تذكير» رسالةً بالعربية أو الإنجليزية لترسلها عبر واتساب.' },
  { t: 'مواقيت الصلاة والأذان', d: 'في تبويب «المواقيت»: مواقيت دقيقة لـ٢٧ محافظة مصرية وعدد من المدن العربية، تُحدَّث تلقائيًا عند توفر الإنترنت وتعمل أيضًا بدونه. يمكنك اختيار صوت الأذان من تسعة أصوات (منهم مشاري العفاسي وأحمد النفيس ومنصور الزهراني ومصطفى أوزجان) أو إضافة رابط من عندك، وتفعيل تنبيه قبل الصلاة.' },
  { t: 'المجموعات', d: 'من تبويب «الطلاب» ثم «المجموعات»: اجمع الطلاب الذين يحضرون في موعد واحد، وحدّد موعد المجموعة مرة واحدة. لكل طالب تسميعه وحضوره وغيابه، ويمكنك إضافة الأعضاء أو إزالتهم في أي وقت.' },
  { t: 'تنبيه تعارض المواعيد', d: 'عند إضافة موعد، ينبّهك التطبيق إن تداخل الوقت مع طالب آخر، ويمكنك ضمّهما في مجموعة بضغطة واحدة.' },
  { t: 'تسميع اليوم بسرعة', d: 'في تبويب «التسميع» يظهر طلاب اليوم تلقائيًا، ويمكنك إضافة غيرهم بالبحث أو اختيار مجموعة كاملة. بعد تأكيد «سمّع» ينتقل الطالب من القائمة إلى زر «من سمّعوا».' },
  { t: 'ألعاب تعليمية جديدة', d: 'من تبويب «النقاط» ثم «الألعاب»: «ألقاب السور» (أي سورة تُلقَّب بعروس القرآن؟)، و«مَن أنا؟» ألغاز عن الأنبياء والصحابة بتلميحات، و«قصص القرآن» (مَن النبي؟ وفي أي سورة وردت القصة؟). ويمكنك منح النقاط للفائز.' },
  { t: 'نظام حضور كل طالب', d: 'حدّد نظام حضور الطالب (أون لاين / أوف لاين) عند إضافته من نافذة «إضافة طالب»، ويمكنك تغييره في أي وقت من بطاقة الطالب.' }
];
let tbUpdSnoozed = false;
function tbShowUpdateBanner() {
  if (tbUpdSnoozed || document.getElementById('tbUpd')) return;
  const b = document.createElement('div'); b.id = 'tbUpd'; b.setAttribute('role', 'status');
  b.innerHTML = '<span><b>فيه نسخة جديدة من تِبيان</b><small>تحديث بخدمات وتحسينات جديدة</small></span><button type="button" id="tbUpdGo">تحديث الآن</button><button type="button" class="secondary" id="tbUpdLater">لاحقًا</button>';
  document.body.appendChild(b);
  document.getElementById('tbUpdGo').addEventListener('click', () => location.reload());
  document.getElementById('tbUpdLater').addEventListener('click', () => { tbUpdSnoozed = true; b.remove(); });
}
if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
  const hadCtrl = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').then(function (reg) {
    let updated = false;
    const flag = () => { if (hadCtrl) { updated = true; tbShowUpdateBanner(); } };
    reg.addEventListener('updatefound', () => {
      const w = reg.installing;
      if (w) w.addEventListener('statechange', () => { if (w.state === 'installed' || w.state === 'activated') flag(); });
    });
    navigator.serviceWorker.addEventListener('controllerchange', flag);
    /* الفحص عند فتح التطبيق وعند الرجوع إليه فقط (بدون فحص دوري) */
    const check = () => { try { reg.update().catch(() => {}); } catch (e) {} };
    check();
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { check(); if (updated) tbShowUpdateBanner(); } });
  }).catch(function () {});
}

/* بطاقة الجولة: جولة كاملة للمستخدم الجديد، و«الجديد» للمستخدم القديم بعد التحديث (مرة لكل نسخة) */
(function tbTour() {
  const TOUR_KEY = 'quran_platform_tour_v1', VER_KEY = 'quran_platform_seenver_v1';
  /* جولة بإضاءة (Coach Marks): sel = العنصر اللي بينوّر */
  const steps = [
    { sel: '#tbHeroGo', t: 'تسميع اليوم', d: 'من هنا تبدأ تسميع طلاب اليوم بضغطة واحدة.' },
    { sel: innerWidth < 900 ? '#bnMore' : '#gsb .tg', t: 'المزيد', d: 'من هنا باقي الأقسام: المصحف وحصن المسلم والنسخ والإعدادات.' },
    { sel: '#btnPalette', t: 'ألوان التطبيق', d: 'غيّر الثيم والأصوات على ذوقك.' }
  ];
  const go = tab => { try { document.querySelector('.seg-tab[data-tab="' + tab + '"]')?.click(); } catch (e) {} };
  function show(list, endLabel, onDone) {
    let i = 0;
    const box = document.createElement('div'); box.id = 'tbTour'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'جولة تعريفية');
    document.body.appendChild(box);
    let spot = null;
    if (list[0].sel) { spot = document.createElement('div'); spot.id = 'tbSpot'; spot.innerHTML = '<i><b></b></i>'; document.body.appendChild(spot); }
    const place = () => {
      if (!spot) return;
      const el = document.querySelector(list[i].sel); if (!el) return;
      const r = el.getBoundingClientRect(), h = spot.firstChild.style;
      h.left = (r.left - 4) + 'px'; h.top = (r.top - 4) + 'px'; h.width = (r.width + 8) + 'px'; h.height = (r.height + 8) + 'px';
    };
    let spotRaf = 0;
    const onScroll = () => { if (!spotRaf) spotRaf = requestAnimationFrame(() => { spotRaf = 0; place(); }); };
    window.addEventListener('resize', place, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true, capture: true });
    const finish = () => { box.remove(); if (spot) spot.remove(); window.removeEventListener('resize', place); window.removeEventListener('scroll', onScroll, { capture: true }); if (spotRaf) cancelAnimationFrame(spotRaf); onDone(); };

    const render = () => {
      const s = list[i], last = i === list.length - 1;
      if (s.tab) go(s.tab);
      box.innerHTML = '<h3></h3><p></p><div class="tbt-row"><div class="tbt-dots" aria-hidden="true">' + (list.length > 1 ? list.map((_, k) => '<i class="' + (k === i ? 'on' : '') + '"></i>').join('') : '') + '</div>' + (last ? '' : '<button type="button" class="skip" id="tbtSkip">تخطَّ</button>') + '<button type="button" id="tbtNext">' + (last ? endLabel : 'التالي') + '</button></div>';
      if (spot) {
        const row = box.querySelector('.tbt-row'), next = box.querySelector('#tbtNext');
        const n = document.createElement('small'); n.textContent = (i + 1).toLocaleString('ar-EG') + ' من ' + list.length.toLocaleString('ar-EG'); row.prepend(n);
        if (i > 0) { const back = document.createElement('button'); back.type = 'button'; back.className = 'skip'; back.textContent = 'رجوع'; back.addEventListener('click', () => { i--; render(); }); row.insertBefore(back, next); }
        const d = row.querySelector('.tbt-dots'); if (d) d.style.visibility = 'hidden';
        place();
      }
      box.querySelector('h3').textContent = s.t;
      box.querySelector('p').textContent = s.d;
      box.querySelector('#tbtNext').addEventListener('click', () => { if (last) finish(); else { i++; render(); } });
      const sk = box.querySelector('#tbtSkip'); if (sk) sk.addEventListener('click', finish);
      box.querySelector('#tbtNext').focus({ preventScroll: true });
    };
    render();
  }
  /* v170: أول يومين من الاستخدام بدون تنبيهات مزعجة (ماء / نسخة احتياطية) */
  window.tbQuiet = () => { try { let t = Number(safeStorageGet('quran_platform_firstrun_v1')); if (!t) { t = window.__tbFresh ? Date.now() : 1; safeStorageSet('quran_platform_firstrun_v1', String(t)); } return Date.now() - t < 48 * 36e5; } catch (e) { return false; } };
  window.tbReplayTour = () => { if (!document.getElementById('tbTour')) show(steps, 'تمام', () => go('homeScreen')); };
  const markSeen = () => safeStorageSet(VER_KEY, TB_NEWS_ID);
  const PEND_KEY = 'quran_platform_tourpend_v1';
  const waitForApp = setInterval(() => {
    if (safeStorageGet(PEND_KEY) !== '1') return;
    const t = document.querySelector(innerWidth < 900 ? '#bnMore' : '#gsb .tg'); if (!t) return;
    const r = t.getBoundingClientRect(), top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    if (!top || !t.contains(top) || document.getElementById('tbTour')) return; /* لسه فيه شاشة دخول أو نافذة */
    safeStorageSet(PEND_KEY, '0'); clearInterval(waitForApp); window.tbReplayTour();
  }, 800);
  window.addEventListener('load', () => setTimeout(() => {
    window.tbQuiet();
    if (window.__tbFresh && !safeStorageGet(TOUR_KEY)) {
      /* المستخدم الجديد: الجولة تظهر مرة واحدة أول ما يدخل التطبيق */
      markSeen(); safeStorageSet(TOUR_KEY, '1'); safeStorageSet(PEND_KEY, '1');
    } else if (!window.__tbFresh && safeStorageGet(VER_KEY) !== TB_NEWS_ID) {
      /* مستخدم قديم فتح نسخة جديدة: يعرف الجديد مرة واحدة */
      markSeen();
      show(TB_NEWS, 'تمام', () => {});
    }
  }, 350));
})();
try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {}

(function initPullToRefresh() {
  const ind = document.getElementById('ptrIndicator');
  const sp = ind ? ind.querySelector('.ptr-spinner') : null;
  if (!ind || !sp) return;

  let startY = 0, pullDist = 0, tracking = false, refreshing = false;
  const threshold = 78;
  const maxPull = 120;

  function setPull(dist) {
    const clamped = Math.min(maxPull, Math.max(0, dist));
    const y = -64 + clamped * 0.85;
    ind.classList.toggle('pulling', clamped > 4);
    ind.style.transform = 'translateY(' + y + 'px)';
    sp.style.transform = 'rotate(' + Math.round((clamped / threshold) * 240) + 'deg)';
  }

  function resetPull() {
    tracking = false;
    pullDist = 0;
    if (!refreshing) {
      ind.classList.remove('pulling', 'refreshing');
      ind.style.transform = 'translateY(-64px)';
      sp.style.transform = '';
    }
  }

  document.addEventListener('touchstart', e => {
    if (refreshing || e.touches.length !== 1) return;
    const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
    if (scrollTop <= 0) {
      startY = e.touches[0].clientY;
      pullDist = 0;
      tracking = true;
    }
  }, { passive: true });

  document.addEventListener('touchmove', e => {
    if (!tracking || refreshing || e.touches.length !== 1) return;
    const scrollTop = window.scrollY || document.documentElement.scrollTop || 0;
    if (scrollTop > 0) {
      resetPull();
      return;
    }
    const dy = e.touches[0].clientY - startY;
    if (dy > 0) {
      pullDist = dy;
      setPull(dy);
    } else if (pullDist > 0) {
      resetPull();
    }
  }, { passive: true });

  const finishTouch = () => {
    if (!tracking || refreshing) return;
    const shouldRefresh = pullDist >= threshold;
    tracking = false;
    if (!shouldRefresh) {
      resetPull();
      return;
    }
    refreshing = true;
    ind.classList.remove('pulling');
    ind.classList.add('refreshing');
    ind.style.transform = 'translateY(14px)';
    sp.style.transform = '';
    showToast('جاري تحديث البيانات...');
    setTimeout(() => {
      try {
        if (typeof renderAll === 'function') renderAll();
        if (typeof updateWaterBadge === 'function') updateWaterBadge();
        if (typeof ptTick === 'function') ptTick();
        if (typeof updateLiveDateAndTime === 'function') updateLiveDateAndTime();
      } catch (e) {}
      setTimeout(() => {
        refreshing = false;
        resetPull();
        showToast('تم التحديث');
      }, 420);
    }, 350);
  };

  document.addEventListener('touchend', finishTouch, { passive: true });
  document.addEventListener('touchcancel', resetPull, { passive: true });
})();

function tibyanEmptyCardHtml(title, hint){
  return `<div class="tibyan-empty-state"><svg class="tibyan-empty-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="3"/><path d="M8 3v4M16 3v4M9 14h6"/></svg><strong>${title}</strong><span>${hint}</span></div>`;
}


// === v79: تقرير الطالب الشهري (صورة قابلة للمشاركة) ===
(function () {
  const W = 1080, M = 48, CW = W - M * 2, PAD = 28;
  let reportStudent = '';
  let renderToken = 0;

  const F_TITLE = (px) => `800 ${px}px Cairo, Tajawal, Tahoma, sans-serif`;
  const F_TEXT = (px, w) => `${w || 700} ${px}px Tajawal, Tahoma, sans-serif`;

  function cssVar(name, fallback) {
    const v = getComputedStyle(document.body).getPropertyValue(name).trim();
    return v || fallback;
  }

  function monthLabel(ym) {
    const parts = String(ym).split('-').map(Number);
    return (SUBSCRIPTION_MONTHS[parts[1] - 1] || '') + ' ' + parts[0];
  }

  function shortDate(iso) {
    const p = String(iso || '').split('-');
    return p.length === 3 ? `${p[2]}/${p[1]}` : '—';
  }

  function gather(name, ym) {
    const key = studentKey(name);
    const inMonth = d => typeof d === 'string' && d.slice(0, 7) === ym;
    const appts = readRows('appt').filter(r => studentKey(r[0]) === key && inMonth(r[4]));
    const plans = readRows('plan').filter(r => studentKey(r[0]) === key && inMonth(r[1]));
    const logAbs = readAbsenceLog().filter(e => studentKey(e.name) === key && inMonth(e.date));

    const absent = appts.filter(r => isAbsentStatus(r[7])).length + logAbs.length;
    const done = appts.filter(r => r[7] === 'تم').length;
    const upcoming = appts.filter(r => r[7] === 'مؤكد' || r[7] === 'بانتظار التأكيد').length;
    const total = appts.filter(r => r[7] !== 'ملغي').length + logAbs.length;

    const sessions = plans.filter(r => r[4] === 'سمّع' || r[4] === 'إعادة');
    const recited = plans.filter(r => r[4] === 'سمّع');
    const hafiz = recited.filter(r => r[5] === 'حافظ').length;
    const repeat = plans.filter(r => r[4] === 'إعادة' || (r[4] === 'سمّع' && r[5] === 'إعادة')).length;

    const avg = idx => {
      const nums = sessions.map(r => parseInt(r[idx], 10)).filter(n => n >= 1 && n <= 5);
      return nums.length ? (nums.reduce((a, b) => a + b, 0) / nums.length) : null;
    };

    const rows = sessions
      .slice()
      .sort((a, b) => String(b[1]).localeCompare(String(a[1])))
      .slice(0, 6)
      .map(r => ({
        date: shortDate(r[1]),
        text: String(r[3] || '').trim() || '—',
        result: r[4] === 'إعادة' ? 'إعادة' : (r[5] || '—'),
        rate: (r[6] || r[7]) ? `${r[6] || '–'} / ${r[7] || '–'}` : '—'
      }));

    const notes = plans
      .filter(r => String(r[9] || '').trim())
      .sort((a, b) => String(b[1]).localeCompare(String(a[1])))
      .slice(0, 3)
      .map(r => ({ date: shortDate(r[1]), text: String(r[9]).trim() }));

    const sub = buildStudentsSummaryList().find(s => studentKey(s.name) === key) || null;

    return { name, ym, absent, done, upcoming, total, sessions: sessions.length, hafiz, repeat,
             avgHifz: avg(6), avgTajweed: avg(7), rows, notes, sub };
  }

  function rrect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function fit(ctx, text, maxW) {
    let t = String(text);
    if (ctx.measureText(t).width <= maxW) return t;
    while (t.length > 1 && ctx.measureText(t + '…').width > maxW) t = t.slice(0, -1);
    return t.trim() + '…';
  }

  function wrap(ctx, text, maxW, maxLines) {
    const words = String(text).split(/\s+/);
    const lines = [];
    let cur = '';
    for (const w of words) {
      const test = cur ? cur + ' ' + w : w;
      if (ctx.measureText(test).width <= maxW || !cur) cur = test;
      else { lines.push(cur); cur = w; }
    }
    if (cur) lines.push(cur);
    if (lines.length > maxLines) {
      const kept = lines.slice(0, maxLines);
      kept[maxLines - 1] = fit(ctx, kept[maxLines - 1] + ' …', maxW);
      return kept;
    }
    return lines;
  }

  function draw(canvas, d, hideSub) {
    const c1 = cssVar('--hdr1', '#0d3b35');
    const c2 = cssVar('--hdr2', '#145348');
    const GOLD = '#b98a3e';
    const TXT = '#1c2a26', MUTED = '#6a7a73', BORDER = '#e7e1d3', SOFT = '#faf8f3';
    const showSub = !hideSub && d.sub;

    // قياس النصوص أولًا لحساب الارتفاع
    const mctx = document.createElement('canvas').getContext('2d');
    mctx.direction = 'rtl';
    mctx.font = F_TEXT(26, 500);
    const noteBlocks = d.notes.map(n => wrap(mctx, `${n.date}: ${n.text}`, CW - PAD * 2, 2));

    const H_HEADER = 236;
    const H_ATT = 74 + 128 + PAD;
    const H_REC = 74 + 128 + 22 + (d.rows.length ? 52 + d.rows.length * 62 : 78) + PAD;
    const H_NOTES = d.notes.length ? 74 + noteBlocks.reduce((a, l) => a + l.length * 38 + 16, 0) + PAD - 8 : 0;
    const H_SUB = showSub ? 74 + 84 + PAD : 0;
    const GAP = 24, H_FOOT = 96;
    const cards = [H_ATT, H_REC, H_NOTES, H_SUB].filter(h => h > 0);
    const H = H_HEADER + GAP + cards.reduce((a, h) => a + h, 0) + GAP * (cards.length - 1) + H_FOOT;

    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.direction = 'rtl';

    ctx.fillStyle = '#f6f3ec';
    ctx.fillRect(0, 0, W, H);

    // الهيدر
    const g = ctx.createLinearGradient(0, 0, W, H_HEADER);
    g.addColorStop(0, c1);
    g.addColorStop(1, c2);
    ctx.fillStyle = g;
    rrect(ctx, 0, -50, W, H_HEADER + 50, 46);
    ctx.fill();

    ctx.textAlign = 'right';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#f0d594';
    ctx.font = F_TEXT(30, 700);
    ctx.fillText('تقرير الطالب الشهري', W - M, 70);

    ctx.fillStyle = '#ffffff';
    ctx.font = F_TITLE(60);
    ctx.fillText(fit(ctx, d.name, CW - 180), W - M, 148);

    ctx.fillStyle = 'rgba(255,255,255,.88)';
    ctx.font = F_TEXT(34, 700);
    ctx.fillText(monthLabel(d.ym), W - M, 204);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#e6c987';
    ctx.font = F_TITLE(36);
    ctx.fillText('تِبيان', M, 70);

    let y = H_HEADER + GAP;

    function card(h, title) {
      ctx.fillStyle = '#ffffff';
      rrect(ctx, M, y, CW, h, 26);
      ctx.fill();
      ctx.strokeStyle = BORDER;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = GOLD;
      rrect(ctx, W - M - PAD - 8, y + 24, 8, 34, 4);
      ctx.fill();
      ctx.textAlign = 'right';
      ctx.fillStyle = c1;
      ctx.font = F_TITLE(32);
      ctx.fillText(title, W - M - PAD - 24, y + 52);
    }

    function boxes(top, items) {
      const innerW = CW - PAD * 2, gap = 14, n = items.length;
      const bw = (innerW - gap * (n - 1)) / n, bh = 118;
      items.forEach((it, i) => {
        const x = W - M - PAD - bw - i * (bw + gap);
        ctx.fillStyle = SOFT;
        rrect(ctx, x, top, bw, bh, 20);
        ctx.fill();
        ctx.strokeStyle = BORDER;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.fillStyle = it.color || c1;
        ctx.font = F_TITLE(it.small ? 38 : 50);
        ctx.fillText(it.value, x + bw / 2, top + 66);
        ctx.fillStyle = MUTED;
        ctx.font = F_TEXT(22, 700);
        ctx.fillText(it.label, x + bw / 2, top + 100);
      });
    }

    // الحضور
    card(H_ATT, 'الحضور والغياب');
    boxes(y + 74, [
      { label: 'المواعيد', value: String(d.total) },
      { label: 'حضر', value: String(d.done), color: '#15803d' },
      { label: 'غاب', value: String(d.absent), color: d.absent ? '#b91c1c' : c1 },
      { label: 'قادمة', value: String(d.upcoming) }
    ]);
    y += H_ATT + GAP;

    // التسميع
    card(H_REC, 'التسميع والحفظ');
    const fmt = n => (n === null ? '—' : (Math.round(n * 10) / 10).toString());
    boxes(y + 74, [
      { label: 'جلسات التسميع', value: String(d.sessions) },
      { label: 'حافظ', value: String(d.hafiz), color: '#15803d' },
      { label: 'إعادة', value: String(d.repeat), color: d.repeat ? '#b45309' : c1 },
      { label: 'متوسط حفظ / تجويد', value: `${fmt(d.avgHifz)} / ${fmt(d.avgTajweed)}`, small: true }
    ]);
    let ty = y + 74 + 128 + 22;
    if (d.rows.length) {
      const R = W - M - PAD, L = M + PAD;
      const wDate = 120, wRes = 150, wRate = 150, gap = 10;
      const wText = (R - L) - wDate - wRes - wRate - gap * 3;
      const colDateR = R;
      const colTextR = colDateR - wDate - gap;
      const colResR = colTextR - wText - gap;
      const colRateR = colResR - wRes - gap;

      ctx.fillStyle = '#eaf6f2';
      rrect(ctx, L, ty, R - L, 44, 12);
      ctx.fill();
      ctx.fillStyle = MUTED;
      ctx.font = F_TEXT(21, 700);
      ctx.textAlign = 'right';
      ctx.fillText('التاريخ', colDateR - 12, ty + 30);
      ctx.fillText('المقرر', colTextR - 4, ty + 30);
      ctx.textAlign = 'center';
      ctx.fillText('النتيجة', colResR - wRes / 2, ty + 30);
      ctx.fillText('حفظ / تجويد', colRateR - wRate / 2, ty + 30);
      ty += 52;

      d.rows.forEach((r, i) => {
        if (i % 2 === 0) {
          ctx.fillStyle = '#fbf9f4';
          rrect(ctx, L, ty, R - L, 58, 12);
          ctx.fill();
        }
        const by = ty + 38;
        ctx.fillStyle = TXT;
        ctx.font = F_TEXT(25, 500);
        ctx.textAlign = 'right';
        ctx.fillText(r.date, colDateR - 12, by);
        ctx.fillText(fit(ctx, r.text, wText - 8), colTextR - 4, by);
        ctx.textAlign = 'center';
        ctx.fillStyle = r.result === 'حافظ' ? '#15803d' : (r.result === 'إعادة' ? '#b45309' : (r.result === 'مش حافظ' ? '#b91c1c' : TXT));
        ctx.font = F_TEXT(25, 800);
        ctx.fillText(r.result, colResR - wRes / 2, by);
        ctx.fillStyle = TXT;
        ctx.font = F_TEXT(25, 500);
        ctx.fillText(r.rate, colRateR - wRate / 2, by);
        ty += 62;
      });
    } else {
      ctx.textAlign = 'center';
      ctx.fillStyle = MUTED;
      ctx.font = F_TEXT(26, 500);
      ctx.fillText('لا توجد جلسات تسميع مسجلة لهذا الشهر', W / 2, ty + 44);
    }
    y += H_REC + GAP;

    // الملاحظات
    if (d.notes.length) {
      card(H_NOTES, 'ملاحظات المعلّم');
      let ny = y + 74 + 26;
      ctx.textAlign = 'right';
      ctx.fillStyle = TXT;
      ctx.font = F_TEXT(26, 500);
      noteBlocks.forEach(lines => {
        lines.forEach((ln, i) => {
          ctx.fillText(ln, W - M - PAD, ny + i * 38);
        });
        ny += lines.length * 38 + 16;
      });
      y += H_NOTES + GAP;
    }

    // الاشتراك
    if (showSub) {
      card(H_SUB, 'الاشتراك');
      const paid = d.sub.paid === 'مدفوع';
      const label = paid ? 'مدفوع' : 'لم يُسدَّد بعد';
      ctx.font = F_TITLE(28);
      const pw = ctx.measureText(label).width + 56;
      const px = W - M - PAD - pw, py = y + 74;
      ctx.fillStyle = paid ? '#dcfce7' : '#fef3c7';
      rrect(ctx, px, py, pw, 60, 30);
      ctx.fill();
      ctx.fillStyle = paid ? '#15803d' : '#b45309';
      ctx.textAlign = 'center';
      ctx.fillText(label, px + pw / 2, py + 40);

      let info = `اشتراك شهر ${d.sub.paidMonth || ''}`;
      if (paid && d.sub.paidDate) info += ` — تاريخ الدفع ${d.sub.paidDate}`;
      if (paid && d.sub.paidConfirmed) info += ' (مؤكد)';
      ctx.textAlign = 'right';
      ctx.fillStyle = TXT;
      ctx.font = F_TEXT(25, 500);
      ctx.fillText(fit(ctx, info, px - (M + PAD) - 16), px - 18, py + 40);
      y += H_SUB + GAP;
    }

    // التذييل
    ctx.textAlign = 'center';
    ctx.fillStyle = MUTED;
    ctx.font = F_TEXT(22, 500);
    ctx.fillText('أُعدّ بواسطة تطبيق تِبيان', W / 2, H - 46);
    ctx.fillText(getTodayISO(), W / 2, H - 16);
  }

  async function render() {
    const token = ++renderToken;
    const canvas = document.getElementById('reportCanvas');
    const monthInp = document.getElementById('reportMonth');
    const hideSub = document.getElementById('reportHideSub');
    if (!canvas || !monthInp || !reportStudent) return;
    const ym = monthInp.value || getTodayISO().slice(0, 7);
    try {
      await Promise.all([
        document.fonts.load('800 24px Cairo', 'ابجد'),
        document.fonts.load('400 24px Tajawal', 'ابجد'),
        document.fonts.load('500 24px Tajawal', 'ابجد'),
        document.fonts.load('700 24px Tajawal', 'ابجد'),
        document.fonts.load('800 24px Tajawal', 'ابجد')
      ]);
    } catch (e) { /* نكمل بالخط البديل */ }
    if (token !== renderToken) return;
    draw(canvas, gather(reportStudent, ym), hideSub && hideSub.checked);
  }

  function fileName() {
    const ym = (document.getElementById('reportMonth') || {}).value || getTodayISO().slice(0, 7);
    return `تقرير-${reportStudent.replace(/\s+/g, '-')}-${ym}.png`;
  }

  function toBlob() {
    const canvas = document.getElementById('reportCanvas');
    return new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
  }

  async function download() {
    const blob = await toBlob();
    if (!blob) { showToast('تعذّر إنشاء الصورة'); return false; }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName();
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    return true;
  }

  async function share() {
    const blob = await toBlob();
    if (!blob) { showToast('تعذّر إنشاء الصورة'); return; }
    const file = new File([blob], fileName(), { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: 'تقرير ' + reportStudent });
      } catch (e) {
        if (!e || e.name !== 'AbortError') { if (await download()) showToast('تعذّرت المشاركة، تم حفظ الصورة'); }
      }
    } else if (await download()) {
      showToast('المشاركة غير مدعومة هنا، تم حفظ الصورة');
    }
  }

  window.openStudentReport = function (name) {
    reportStudent = normalizeStudentName(name);
    if (!reportStudent) return;
    const monthInp = document.getElementById('reportMonth');
    if (monthInp && !monthInp.value) monthInp.value = getTodayISO().slice(0, 7);
    document.getElementById('reportStudentName').textContent = reportStudent;
    document.getElementById('reportBackdrop').classList.add('open');
    render();
  };

  function close() {
    document.getElementById('reportBackdrop').classList.remove('open');
    renderToken++;
  }

  document.getElementById('reportClose').addEventListener('click', close);
  document.getElementById('reportBackdrop').addEventListener('click', e => { if (e.target.id === 'reportBackdrop') close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  document.getElementById('reportMonth').addEventListener('change', render);
  document.getElementById('reportHideSub').addEventListener('change', render);
  document.getElementById('reportShare').addEventListener('click', share);
  document.getElementById('reportDownload').addEventListener('click', async () => { if (await download()) showToast('تم حفظ الصورة'); });
})();

// === v80: فتح اختصارات الأيقونة (ضغطة مطولة) ===
(function () {
  const TABS = { students: 'studentsOverview', prayer: 'prayerTimes', adhkar: 'hisnZone', hisn: 'hisnZone', mushaf: 'mushafZone' };
  function go() {
    const h = (location.hash || '').replace('#', '');
    if (!h) return;
    if (h === 'water') { if (typeof openWaterModal === 'function') openWaterModal(); }
    else if (TABS[h]) { const b = document.querySelector('.seg-tab[data-tab="' + TABS[h] + '"]'); if (b) b.click(); }
    else return;
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  }
  window.addEventListener('hashchange', go);
  if (document.readyState === 'complete') setTimeout(go, 300);
  else window.addEventListener('load', () => setTimeout(go, 300));
})();

// === v77: استبدال الإيموجي بأيقونات SVG موحدة ===
(function(){
  const P='<svg class="ti" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
  const IC={
    '✅':'<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.7 2.7L16 9.5"/>',
    '⏳':'<path d="M7 4h10M7 20h10M8 4c0 4 4 4 4 8s-4 4-4 8M16 4c0 4-4 4-4 8s4 4 4 8"/>',
    '🔄':'<path d="M20 11a8 8 0 0 0-14.5-3.5M4 4v4h4M4 13a8 8 0 0 0 14.5 3.5M20 20v-4h-4"/>',
    '💧':'<path d="M12 3.5c3 3.8 5.5 6.6 5.5 9.7a5.5 5.5 0 0 1-11 0c0-3.1 2.5-5.9 5.5-9.7z"/>',
    '🔊':'<path d="M4 10v4h3l5 4V6L7 10H4zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/>',
    '📋':'<rect x="6" y="4.5" width="12" height="16" rx="2"/><path d="M9 4.5h6v2H9zM9 11h6M9 15h4"/>',
    '🏅':'<circle cx="12" cy="9" r="5.5"/><path d="M12 6.8l.9 1.8 2 .3-1.45 1.4.35 2-1.8-.95-1.8.95.35-2L9.1 8.9l2-.3zM8.5 13.5L7 20l5-2.5 5 2.5-1.5-6.5"/>',
    '📥':'<path d="M12 4v10M8 10.5l4 4 4-4M5 19h14"/>',
    '📅':'<rect x="4" y="5.5" width="16" height="14.5" rx="3"/><path d="M8 3.5v4M16 3.5v4M4 10h16"/>',
    '📆':'<rect x="4" y="5.5" width="16" height="14.5" rx="3"/><path d="M8 3.5v4M16 3.5v4M4 10h16M9 14.5h6"/>',
    '🕒':'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    '🔔':'<path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15zM10 20.5a2 2 0 0 0 4 0"/>',
    '📜':'<path d="M7 3.5h8l3.5 3.5v13.5H7zM14.5 3.5V7H18M10 12h5M10 16h5"/>',
    '🚫':'<circle cx="12" cy="12" r="8.5"/><path d="M6 6l12 12"/>',
    '💾':'<path d="M5 4.5h11l3 3v12H5zM8 4.5v5h7v-5M8 19.5v-6h8v6"/>',
    '🖨':'<path d="M7 9V4.5h10V9M7 17H5v-6.5h14V17h-2M7 14h10v6H7z"/>',
    '📍':'<path d="M12 21s6-5.3 6-10a6 6 0 0 0-12 0c0 4.7 6 10 6 10z"/><circle cx="12" cy="11" r="2.2"/>',
    '🕌':'<path d="M4 20.5V12h16v8.5M12 4c2.5 2 4 3.5 4 5.5S14.5 12 12 12s-4-.5-4-2.5S9.5 6 12 4zM9 20.5v-4a3 3 0 0 1 6 0v4"/>',
    '📿':'<circle cx="12" cy="5.5" r="1.8"/><circle cx="6.3" cy="10" r="1.8"/><circle cx="17.7" cy="10" r="1.8"/><circle cx="8.3" cy="16.5" r="1.8"/><circle cx="15.7" cy="16.5" r="1.8"/>',
    '📖':'<path d="M4 5.5c2.8 0 5.2.8 8 2.4 2.8-1.6 5.2-2.4 8-2.4v13c-2.8 0-5.2.8-8 2.4-2.8-1.6-5.2-2.4-8-2.4z"/><path d="M12 7.9v12.6"/>',
    '🔖':'<path d="M7 4.5h10v15l-5-3.5-5 3.5z"/>',
    '⚡':'<path d="M13 3L5.5 13H11l-1 8 8-10.5H12.5z"/>',
  '👥':'<circle cx="9" cy="8.5" r="3"/><path d="M3.5 19c0-3 2.5-5 5.5-5s5.5 2 5.5 5M16 6a3 3 0 0 1 0 5.5M17.5 14.3c2 .5 3 2.3 3 4.7"/>',
  '👤':'<circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-3.8 3-6 7-6s7 2.2 7 6"/>',
  '🗑':'<path d="M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13M10 11v6M14 11v6"/>',
  '✏':'<path d="M5 19l1-4L16.5 4.5a2 2 0 0 1 3 3L9 18l-4 1zM14.5 6.5l3 3"/>',
  '👁':'<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/>',
  '🙈':'<path d="M3 3l18 18M6.4 7.6C3.9 9.4 2.5 12 2.5 12S6 18.5 12 18.5c1.5 0 2.8-.4 4-1M10.6 6a9 9 0 0 1 1.4-.5c6 0 9.5 6.5 9.5 6.5a16 16 0 0 1-3 3.6M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  '🔒':'<rect x="5.5" y="10.5" width="13" height="9.5" rx="2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
  '🔗':'<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  '📂':'<path d="M3.5 6.5h6l2 2.5h9v9.5h-17z"/>',
  '🌅':'<path d="M3 18.5h18M6.5 18.5a5.5 5.5 0 0 1 11 0M12 5v4M5.5 9.5l1.8 1.8M18.5 9.5l-1.8 1.8"/>',
  '🌇':'<path d="M3 18.5h18M6.5 18.5a5.5 5.5 0 0 1 11 0M12 4v5M9.8 7l2.2 2.2L14.2 7M5.5 12.5l1.5 1M18.5 12.5L17 13.5"/>',
  '🌙':'<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>',
  '☕':'<path d="M5 9h11v5a5 5 0 0 1-5 5H10a5 5 0 0 1-5-5zM16 10.5h1.5a2.5 2.5 0 0 1 0 5H15.5M8 3.5v2.5M11.5 3.5v2.5"/>',
  '🔕':'<path d="M6 16.5V11a6 6 0 0 1 9-5.2M18 11v5.5l1.5 1.5H8M10 20.5a2 2 0 0 0 4 0M3 3l18 18"/>',
  '⏹':'<rect x="6" y="6" width="12" height="12" rx="2"/>',
  '🔇':'<path d="M4 10v4h3l5 4V6L7 10H4zM16 9.5l5 5M21 9.5l-5 5"/>',
  '⏸':'<path d="M8.5 5v14M15.5 5v14"/>',
  '🔆':'<circle cx="12" cy="12" r="3.5"/><path d="M12 3.5v2.5M12 18v2.5M3.5 12H6M18 12h2.5M6 6l1.8 1.8M16.2 16.2L18 18M18 6l-1.8 1.8M7.8 16.2L6 18"/>'
  };
  const RE=/(✅|⏳|🔄|💧|🔊|📋|📥|📅|📆|🕒|🔔|📜|🚫|💾|🖨|📍|🕌|📿|📖|🔖|⚡|👥|👤|🗑|✏|👁|🙈|🔒|🔗|📂|🌅|🌇|🌙|☕|🔕|⏹|🔇|🔆|⏸)/;
  const SPLIT=/(✅|⏳|🔄|💧|🔊|📋|📥|📅|📆|🕒|🔔|📜|🚫|💾|🖨|📍|🕌|📿|📖|🔖|⚡|👥|👤|🗑|✏|👁|🙈|🔒|🔗|📂|🌅|🌇|🌙|☕|🔕|⏹|🔇|🔆|⏸)\uFE0F?/;
  const SEL='button, .badge, .stat-pill, .ds-chip, h2, h3, h4, strong, summary, label';
  let mo=null, queued=false;
  function swap(tn){
    const frag=document.createDocumentFragment();
    tn.nodeValue.split(SPLIT).forEach(part=>{
      if(IC[part]){ const t=document.createElement('template'); t.innerHTML=P+IC[part]+'</svg>'; frag.appendChild(t.content); }
      else if(part) frag.appendChild(document.createTextNode(part));
    });
    tn.replaceWith(frag);
  }
  function run(){
    queued=false;
    if(mo) mo.disconnect();
    try{
      document.querySelectorAll(SEL).forEach(el=>{
        const w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT), hits=[];
        while(w.nextNode()){ const n=w.currentNode; if(RE.test(n.nodeValue) && !/^(OPTION|SCRIPT|STYLE|TEXTAREA)$/.test(n.parentNode.nodeName)) hits.push(n); }
        hits.forEach(swap);
      });
    }catch(e){}
    if(mo) mo.observe(document.body,{childList:true,subtree:true,characterData:true});
  }
  function schedule(){ if(!queued){ queued=true; requestAnimationFrame(run); } }
  mo=new MutationObserver(schedule);
  run();
})();


// === v82: الرئيسية ===
function hmFmtLeft(ms) {
  const m = Math.max(0, Math.round(ms / 60000));
  if (m < 1) return 'أقل من دقيقة';
  const h = Math.floor(m / 60), r = m % 60;
  if (!h) return 'بعد ' + arMinutes(m, toArNum);
  return 'بعد ' + (h === 1 ? 'ساعة' : h === 2 ? 'ساعتين' : toArNum(h) + ' ساعات') + (r ? ' و' + arMinutes(r, toArNum) : '');
}
function hmNextPrayer() {
  try {
    if (!ptDays) ptTick();
    if (!ptDays) return null;
    const now = Date.now(), t = ptDays.t;
    const seq = [['fajr', t.fajr], ['dhuhr', t.dhuhr], ['asr', t.asr], ['maghrib', t.maghrib], ['isha', t.isha], ['fajr', ptDays.n.fajr]];
    const nx = seq.find(x => +x[1] > now);
    return nx ? { key: nx[0], at: nx[1], left: +nx[1] - now } : null;
  } catch (e) { return null; }
}
function renderHomePrayer() {
  const main = document.getElementById('hmNext'), chips = document.getElementById('hmChips');
  if (!main || !chips) return;
  const nx = hmNextPrayer();
  const names = { fajr: 'الفجر', dhuhr: ptIsFri() ? 'الجمعة' : 'الظهر', asr: 'العصر', maghrib: 'المغرب', isha: 'العشاء' };
  if (!nx) { main.textContent = 'مواقيت الصلاة'; return; }
  const hh = '<b class="hm-pn">' + names[nx.key] + '</b><span class="hm-pt">' + ptFmt(nx.at) + '</span><em class="hm-pl">' + hmFmtLeft(nx.left) + '</em>';
  if (main.dataset.h !== hh) { main.innerHTML = hh; main.dataset.h = hh; }
  const html = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'].map(k => '<span class="hm-chip-p' + (k === nx.key ? ' next' : '') + '">' + names[k] + '</span>').join('');
  if (chips.dataset.k !== nx.key) { chips.innerHTML = html; chips.dataset.k = nx.key; }
}
function renderHomeToday() {
  const box = document.getElementById('hmToday'), title = document.getElementById('hmTodayTitle');
  if (!box) return;
  const sessions = getSessionsForDay(getArabicDayName(getTodayISO()));
  if (title) title.textContent = 'مواعيد اليوم (' + toArNum(sessions.length) + ')';
  if (!sessions.length) { box.innerHTML = '<div class="hm-empty">لا توجد مواعيد مؤكدة اليوم</div>'; return; }
  const MAX = 4;
  box.innerHTML = sessions.slice(0, MAX).map(se => {
    const st = getTodayApptStatus(se.name);
    const cls = st === 'تم' ? 'ok' : st === 'غائب' ? 'bad' : '';
    const label = st || 'مؤكد';
    const time = se.from ? formatTime12Ar(se.from) : '—';
    const lt = tbStudentTime(se.name, se.from, getTodayISO());
    const ltx = lt ? '<small class="hm-local">عند الطالب: ' + escapeHTML(lt.ar) + ' · ' + escapeHTML(tbTzLabel(lt.tz)) + (lt.shift ? (lt.shift > 0 ? ' (اليوم التالي)' : ' (اليوم السابق)') : '') + '</small>' : '';
    return '<div class="hm-row"><span class="hm-time">' + escapeHTML(time) + '</span><span class="hm-name">' + escapeHTML(se.name) + ltx + '</span><span class="hm-st ' + cls + '">' + escapeHTML(label) + '</span></div>';
  }).join('') + (sessions.length > MAX ? '<div class="hm-more">+ ' + toArNum(sessions.length - MAX) + ' مواعيد أخرى</div>' : '');
}
function renderHomeWidgets() {
  const ad = document.getElementById('hmAdhkarVal');
  if (ad) {
    const ch = hisnChapter(hisnChapterNow());
    const tt = document.getElementById('hmAdhkarTitle'); if (tt) tt.textContent = ch.title;
    const p = hisnChapterProgress(ch);
    ad.textContent = p.done === 0 ? 'لم تبدأ بعد' : p.done >= p.total ? 'تم بحمد الله' : toArNum(p.done) + ' من ' + toArNum(p.total);
  }
  const wv = document.getElementById('hmWaterVal'), wb = document.getElementById('hmWaterBar');
  if (wv && wb) {
    const n = readWaterTodayData().n, goal = waterCfg().goal;
    wv.textContent = toArNum(n) + ' من ' + toArNum(goal) + ' أكواب';
    wb.style.width = Math.min(100, 100 * n / goal).toFixed(0) + '%';
  }
}
function renderHomeStart() {
  const el = document.getElementById('hmStart'); if (!el) return;
  const hidden = new Set(readHiddenRosterNames());
  el.hidden = allStudentNames().some(n => !hidden.has(studentKey(n)));
}
/* ===== v249: بطاقة الترحيب في الرئيسية — تحية حسب الوقت، آية أو حديث يتبدّل يوميًا، جلستك القادمة، وزر لتسميع اليوم ===== */
const TB_HERO_QUOTES=[
  ['﴿وَرَتِّلِ الْقُرْآنَ تَرْتِيلًا﴾','سورة المزمل'],
  ['«خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ»','رواه البخاري'],
  ['﴿وَلَقَدْ يَسَّرْنَا الْقُرْآنَ لِلذِّكْرِ فَهَلْ مِن مُّدَّكِرٍ﴾','سورة القمر'],
  ['﴿وَاصْبِرْ فَإِنَّ اللَّهَ لَا يُضِيعُ أَجْرَ الْمُحْسِنِينَ﴾','سورة هود'],
  ['﴿وَقُل رَّبِّ زِدْنِي عِلْمًا﴾','سورة طه'],
  ['﴿أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ﴾','سورة الرعد']
];
function renderHomeHero() {
  const el = document.getElementById('tbHero'); if (!el) return;
  const hr = new Date().getHours(), day = hr >= 5 && hr < 18;
  const hi = hr >= 5 && hr < 12 ? 'صباح الخير' : hr >= 12 && hr < 18 ? 'نهارك سعيد' : 'مساء الخير';
  const ICON = day
    ? '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.6 1.6M17.1 17.1l1.6 1.6M18.7 5.3l-1.6 1.6M6.9 17.1l-1.6 1.6"/></svg>'
    : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/></svg>';
  const q = TB_HERO_QUOTES[Math.floor(Date.now() / 864e5) % TB_HERO_QUOTES.length];
  let sessions = [], next = null;
  try {
    sessions = getSessionsForDay(getArabicDayName(getTodayISO())) || [];
    const now = new Date(), cur = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    next = sessions.filter(se => se.from && se.from >= cur && !getTodayApptStatus(se.name)).sort((a, b) => a.from < b.from ? -1 : 1)[0] || null;
  } catch (e) {}
  const chips = [];
  chips.push('مواعيد اليوم: ' + toArNum(sessions.length));
  const nextTxt = next ? 'جلستك القادمة: ' + next.name + ' · ' + formatTime12Ar(next.from) : '';
  const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
  const HILLS = '<svg class="tbh-hills" viewBox="0 0 400 70" preserveAspectRatio="none" aria-hidden="true"><path d="M0 40C60 10 120 12 190 38S330 62 400 26V70H0Z" fill="#fff"/><path d="M0 56C80 34 150 40 220 54S340 66 400 48V70H0Z" fill="#fff" opacity=".6"/></svg>';
  const html = HILLS + '<span class="tbh-ic">' + ICON + '</span><p class="tbh-hi">' + hi + '</p><h2 class="tbh-name">أهلًا بك يا معلّم القرآن</h2>' +
    '<p class="tbh-verse">' + q[0] + '</p><p class="tbh-ref">' + q[1] + '</p>' +
    (nextTxt ? '<div class="tbh-next">' + escapeHTML(nextTxt) + '</div>' : '') +
    '<div class="tbh-row"><button type="button" class="tbh-go" id="tbHeroGo">ابدأ تسميع اليوم' + ARROW + '</button>' +
    chips.map(c => '<span class="tbh-chip">' + escapeHTML(c) + '</span>').join('') + '</div>';
  if (el.dataset.h !== html) { el.innerHTML = html; el.dataset.h = html; }
}
document.addEventListener('click', e => {
  if (e.target && e.target.closest && e.target.closest('#tbHeroGo')) document.querySelector('.seg-tab[data-tab="recitationPlan"]')?.click();
});
function renderHome() { renderHomePrayer(); renderHomeToday(); renderHomeWidgets(); try { renderHomeHero(); } catch (e) {} try { renderHomeStart(); } catch (e) {} try { updateBackupNudge(); } catch (e) {} }
(function initHome() {
  const goTab = t => document.querySelector('.seg-tab[data-tab="' + t + '"]')?.click();
  const hero = document.getElementById('hmHero');
  hero?.addEventListener('click', () => goTab('prayerTimes'));
  hero?.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goTab('prayerTimes'); } });
  document.getElementById('hmAll')?.addEventListener('click', () => goTab('dailySchedule'));
  document.getElementById('hmBackupBtn')?.addEventListener('click', backupQuick);
  document.getElementById('hmAdhkarBtn')?.addEventListener('click', () => { goTab('hisnZone'); try { hisnOpen(hisnChapterNow()); } catch (e) {} });
  document.getElementById('hmWaterBtn')?.addEventListener('click', () => { recordWaterDrink(null); renderHomeWidgets(); });
  document.getElementById('hmAddStudent')?.addEventListener('click', () => openAddStudentDialog());
  document.getElementById('hmStartAdd')?.addEventListener('click', () => openAddStudentDialog());
  document.getElementById('hmStartTour')?.addEventListener('click', () => window.tbReplayTour && window.tbReplayTour());
  document.getElementById('bnTourItem')?.addEventListener('click', () => window.tbReplayTour && window.tbReplayTour());
  document.querySelector('.seg-tab[data-tab="homeScreen"]')?.addEventListener('click', () => setTimeout(() => { try { renderHomeStart(); } catch (e) {} }, 0));
  document.getElementById('hmAbsent')?.addEventListener('click', () => { goTab('attendance'); setTimeout(() => document.getElementById('quickAbsentName')?.focus(), 250); });
  const active = () => document.getElementById('homeScreen')?.classList.contains('active');
  setInterval(() => { if (active()) renderHomePrayer(); }, 1000);
  setInterval(() => { if (active()) renderHome(); }, 20000);
  setTimeout(renderHome, 400);
})();

// === v81: شريط التنقل السفلي ===
(function(){
  const nav=document.getElementById('bottomNav'), sheet=document.getElementById('bnSheet'), back=document.getElementById('bnBackdrop'), moreBtn=document.getElementById('bnMore');
  if(!nav||!sheet||!moreBtn) return;
  const MAIN=['homeScreen','appointments','recitationPlan','studentsOverview'];
  function setSheet(open){ sheet.hidden=!open; back.hidden=!open; moreBtn.setAttribute('aria-expanded',String(open)); }
  function sync(tab){
    nav.querySelectorAll('.bn-item[data-go]').forEach(b=>b.classList.toggle('active',b.dataset.go===tab));
    moreBtn.classList.toggle('active',!MAIN.includes(tab));
    sheet.querySelectorAll('.bn-more-item').forEach(b=>b.classList.toggle('active',b.dataset.go===tab));
  }
  function go(tab){
    setSheet(false);
    document.querySelector('.seg-tab[data-tab="'+tab+'"]')?.click();
    window.scrollTo({top:0,behavior:window.innerWidth>=900?'auto':'smooth'});
  }
  nav.querySelectorAll('.bn-item[data-go]').forEach(b=>b.addEventListener('click',()=>go(b.dataset.go)));
  sheet.querySelectorAll('.bn-more-item').forEach(b=>b.addEventListener('click',()=>go(b.dataset.go)));
  moreBtn.addEventListener('click',()=>setSheet(sheet.hidden));
  back.addEventListener('click',()=>setSheet(false));
  document.addEventListener('keydown',e=>{ if(e.key==='Escape') setSheet(false); });
  // أي تبديل للتبويب (من الاختصارات أو التنبيهات) يحدّث الشريط السفلي
  document.querySelectorAll('.seg-tab').forEach(t=>t.addEventListener('click',()=>{ setSheet(false); sync(t.dataset.tab); }));
  // نقطة تنبيه النسخ الاحتياطي على «المزيد»
  const bk=document.querySelector('.seg-tab[data-tab="backupTools"]'), dot=moreBtn.querySelector('.bn-dot');
  if(bk&&dot){ const upd=()=>{ dot.hidden=!bk.classList.contains('nudge'); }; new MutationObserver(upd).observe(bk,{attributes:true,attributeFilter:['class']}); upd(); }
  const cur=document.querySelector('.seg-tab.active')?.dataset.tab; if(cur) sync(cur);
})();

// === v87: تأجيل الحصة + النقاط والحديقة + الأوائل + المتجر + المجموعات ===
const PX = { cfg: 'quran_platform_pts_cfg_v1', spend: 'quran_platform_pts_spend_v1', gifts: 'quran_platform_gifts_v1', groups: 'quran_platform_groups_v1', bonus: 'quran_platform_pts_bonus_v1', post: 'quran_platform_postponed_v1' };
const PX_REASONS = ['ظرف عندي', 'ظرف الطالب', 'مرض', 'إجازة'];
const PX_STAGES = [
  { name: 'بذرة', min: 0 }, { name: 'نبتة', min: 50 }, { name: 'شجيرة', min: 150 }, { name: 'شجرة مثمرة', min: 300 }
];
const PX_DEFAULT_GIFTS = [
  { id: 'g1', title: 'قارئ اليوم', desc: 'يبدأ التسميع أولًا', cost: 20 },
  { id: 'g2', title: 'اختيار اللعبة', desc: 'يختار لعبة الحلقة', cost: 40 },
  { id: 'g3', title: 'شارة نجم الأسبوع', desc: 'تظهر له في الحلقة', cost: 60 },
  { id: 'g4', title: 'شهادة تقدير', desc: 'تتبعت لولي الأمر', cost: 80 },
  { id: 'g5', title: 'هدية رمزية', desc: 'قلم أو ملصق', cost: 120 },
  { id: 'g6', title: 'صندوق المفاجآت', desc: 'هدية عشوائية', cost: 80, surprise: true }
];
let pxView = 'students', pxWeekOff = 0, pxStudent = '';

function pxRead(k, d) { try { const r = safeStorageGet(k); return r ? JSON.parse(r) : d; } catch (e) { return d; } }
function pxWrite(k, v) { safeStorageSet(k, JSON.stringify(v)); }
function pxUid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 5); }
function pxCfg() {
  const c = pxRead(PX.cfg, {});
  if (!c.start) { c.start = getTodayISO(); pxWrite(PX.cfg, c); }
  return Object.assign({ session: 10, recite: 5, penalty: 3, streakMin: 3, mult: 1.5 }, c);
}
function pxGifts() { let g = pxRead(PX.gifts, null); if (!Array.isArray(g)) { g = PX_DEFAULT_GIFTS.slice(); pxWrite(PX.gifts, g); } return g; }
function pxAddDays(iso, n) { const p = iso.split('-').map(Number); const d = new Date(p[0], p[1] - 1, p[2], 12); d.setDate(d.getDate() + n); return getTodayISO(d); }
function pxWeek(off) { const s = pxAddDays(getStartOfCurrentWeekISO(), off * 7); return { s, e: pxAddDays(s, 6) }; }
function pxMonth() { const t = getTodayISO(); return { s: t.slice(0, 8) + '01', e: t.slice(0, 8) + '31' }; }
function pxFmtDate(iso) { const p = String(iso || '').split('-'); return p.length === 3 ? Number(p[2]) + '/' + Number(p[1]) : ''; }

// حساب كل شيء من البيانات الموجودة (الحصص والتسميع والغياب) بدون تسجيل إضافي، فمفيش حساب مرتين
function pxCompute() {
  const cfg = pxCfg(), hidden = new Set(readHiddenRosterNames());
  const appt = readRows('appt'), plan = readRows('plan');
  const stu = new Map();
  const get = n => {
    const nm = normalizeStudentName(n); if (!nm) return null;
    const k = studentKey(nm); if (hidden.has(k)) return null;
    if (!stu.has(k)) stu.set(k, { key: k, name: nm, sess: [], ev: [], earned: 0, pen: 0, spent: 0, balance: 0, streak: 0, done: 0, recites: 0, spends: [] });
    return stu.get(k);
  };
  allStudentNames().forEach(get);
  const doneDay = new Set();
  appt.forEach(r => {
    const s = get(r[0]); if (!s || !r[4] || r[4] < cfg.start) return;
    if (r[7] === 'تم') { s.sess.push({ d: r[4], t: 'done' }); doneDay.add(s.key + '|' + r[4]); }
    else if (r[7] === 'مؤجّل' || r[7] === 'غائب بعذر' || r[7] === 'اعتذار') { /* السلسلة بتتحمي */ }
    else if (isAbsentStatus(r[7])) s.sess.push({ d: r[4], t: 'abs' });
  });
  readAbsenceLog().forEach(en => {
    const s = get(en.name); if (!s || !en.date || en.date < cfg.start) return;
    if (en.status === 'غائب بعذر' || en.status === 'اعتذار') return;
    if (isAbsentStatus(en.status || 'غائب')) s.sess.push({ d: en.date, t: 'abs' });
  });
  stu.forEach(s => {
    s.sess.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
    let run = 0;
    s.sess.forEach(x => {
      if (x.t === 'abs') { run = 0; s.ev.push({ d: x.d, p: 0, t: 'abs' }); return; }
      const p = Math.round(cfg.session * (run >= cfg.streakMin ? cfg.mult : 1));
      run++; s.done++; s.ev.push({ d: x.d, p, t: 'session' });
    });
    s.streak = run;
  });
  plan.forEach(r => {
    const s = get(r[0]); if (!s || !r[1] || r[1] < cfg.start) return;
    if (r[4] === RECITE_STATES[0]) { s.recites++; s.ev.push({ d: r[1], p: cfg.recite, t: 'recite', hs: Number(r[6]) || 0, ts: Number(r[7]) || 0 }); }
    else if (r[4] === RECITE_STATES[1] && doneDay.has(s.key + '|' + r[1])) s.ev.push({ d: r[1], p: -cfg.penalty, t: 'pen' });
  });
  pxRead(PX.spend, []).forEach(x => { const s = stu.get(studentKey(x.name)); if (s) { s.spent += x.cost; s.spends.push(x); } });
  pxRead(PX.bonus, []).forEach(x => { const s = stu.get(studentKey(x.name)); if (s) s.ev.push({ d: x.date, p: x.p, t: 'game' }); });
  stu.forEach(s => {
    s.ev.forEach(e => { if (e.p > 0) s.earned += e.p; else if (e.p < 0) s.pen += -e.p; });
    s.balance = Math.max(0, s.earned - s.pen - s.spent);
    let st = 0; PX_STAGES.forEach((g, i) => { if (s.earned >= g.min) st = i; }); s.stage = st;
    s.badges = pxBadges(s);
  });
  return stu;
}
function pxBadges(s) {
  const out = [];
  let clean = false;
  for (let o = 0; o > -8 && !clean; o--) {
    const w = pxWeek(o), ev = s.ev.filter(e => e.d >= w.s && e.d <= w.e);
    if (ev.filter(e => e.t === 'session').length >= 2 && !ev.some(e => e.t === 'abs')) clean = true;
  }
  out.push({ t: 'أسبوع بلا غياب', ok: clean }, { t: '10 حصص', ok: s.done >= 10 }, { t: '50 تسميع', ok: s.recites >= 50 });
  return out;
}
function pxTree(stage, fruits, sun, size) {
  const sz = size || 90;
  let g = '<ellipse cx="50" cy="92" rx="34" ry="4" fill="#8a6a3a" opacity=".35"/>';
  if (stage === 0) g += '<ellipse cx="50" cy="88" rx="16" ry="5" fill="#8a6a3a"/><ellipse cx="50" cy="83" rx="4" ry="3" fill="#e9a23b"/>';
  else if (stage === 1) g += '<path d="M50 90 V64" stroke="#3e9a3e" stroke-width="3" fill="none"/><ellipse cx="41" cy="62" rx="10" ry="6" fill="#4cb84c" transform="rotate(-25 41 62)"/><ellipse cx="60" cy="58" rx="11" ry="6" fill="#3e9a3e" transform="rotate(25 60 58)"/>';
  else {
    const big = stage === 3;
    g += '<rect x="46" y="' + (big ? 52 : 62) + '" width="8" height="' + (big ? 40 : 30) + '" rx="3" fill="#8a6a3a"/>';
    g += '<circle cx="50" cy="' + (big ? 40 : 54) + '" r="' + (big ? 28 : 19) + '" fill="#2f8f3a"/><circle cx="' + (big ? 38 : 43) + '" cy="' + (big ? 36 : 52) + '" r="' + (big ? 15 : 10) + '" fill="#43b04f"/><circle cx="' + (big ? 62 : 58) + '" cy="' + (big ? 44 : 56) + '" r="' + (big ? 14 : 9) + '" fill="#3aa046"/>';
    if (big) { const pos = [[40, 34], [58, 30], [50, 48], [66, 44], [34, 46]]; for (let i = 0; i < Math.min(fruits, 5); i++) g += '<circle cx="' + pos[i][0] + '" cy="' + pos[i][1] + '" r="4" fill="#f0a020"/>'; }
  }
  if (sun) g += '<circle cx="14" cy="14" r="7" fill="#f6c83d"/><path d="M14 2v3M14 23v3M2 14h3M23 14h3" stroke="#f6c83d" stroke-width="2"/>';
  return '<svg viewBox="0 0 100 100" width="' + sz + '" height="' + sz + '" role="img" aria-label="شجرة الطالب">' + g + '</svg>';
}

/* ---------- نافذة عامة ---------- */
function pxDialog(title, bodyHTML, onOk, okLabel) {
  const old = document.getElementById('pxModal'); if (old) old.remove();
  const ov = document.createElement('div'); ov.id = 'pxModal'; ov.className = 'px-ov';
  ov.innerHTML = '<div class="px-dlg" role="dialog" aria-label="' + escapeHTML(title) + '"><h3>' + escapeHTML(title) + '</h3><div class="px-dbody">' + bodyHTML + '</div><div class="px-dact">' + (onOk ? '<button type="button" id="pxOk">' + escapeHTML(okLabel || 'تأكيد') + '</button>' : '') + '<button type="button" class="secondary" id="pxNo">' + (onOk ? 'إلغاء' : 'إغلاق') + '</button></div></div>';
  document.body.appendChild(ov);
  const close = () => ov.remove();
  ov.addEventListener('click', e => { if (e.target === ov) close(); });
  ov.querySelector('#pxNo').addEventListener('click', close);
  if (onOk) ov.querySelector('#pxOk').addEventListener('click', () => { if (onOk(ov) !== false) close(); });
  return ov;
}

/* v146: استلام ملخص الطالب بضغطة واحدة: النقاط تُضاف من رابط الملخص بعد موافقة المعلم، مع منع التكرار وسقف يومي. */
const TB_CLAIMS_KEY = 'quran_platform_claims_v1';
const TB_CLAIM_PER_GAME_DAY = 3;   // أقصى عدد فوز يُحتسب للعبة الواحدة في اليوم
const TB_CLAIM_DAY_PTS = 15;       // أقصى نقاط ألعاب للطالب في اليوم
function tbStuId(name) {
  let x = 2166136261; const s = studentKey(name);
  for (let i = 0; i < s.length; i++) { x ^= s.charCodeAt(i); x = Math.imul(x, 16777619) >>> 0; }
  return x.toString(36).slice(0, 7);
}
function tbClaimDecode(text) {
  try {
    let b = String(text || '').trim(); const m = b.match(/claim=([A-Za-z0-9_-]+)/); if (m) b = m[1];
    b = b.replace(/-/g, '+').replace(/_/g, '/'); while (b.length % 4) b += '=';
    const bin = atob(b), bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
    const p = JSON.parse(new TextDecoder().decode(bytes));
    if (!p || p.v !== 1 || !p.u || !Array.isArray(p.w)) return null;
    return p;
  } catch (e) { return null; }
}
function tbClaimCompute(name, wins) {
  const today = getTodayISO(), min = pxAddDays(today, -14), max = pxAddDays(today, 1);
  const bonus = pxRead(PX.bonus, []).filter(x => studentKey(x.name) === studentKey(name));
  const dayPts = {}, gameCnt = {}, acc = [];
  bonus.forEach(x => { dayPts[x.date] = (dayPts[x.date] || 0) + (Number(x.p) || 0); const k = x.date + '|' + x.why; gameCnt[k] = (gameCnt[k] || 0) + 1; });
  let total = 0, asked = 0;
  wins.slice(0, 60).forEach(r => {
    const g = String(r[0] || 'لعبة').slice(0, 40), c = Math.min(20, Math.max(0, Math.floor(Number(r[1]) || 0))), d = String(r[2] || '');
    asked += c;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || d < min || d > max) return;
    let n = 0;
    for (let i = 0; i < c; i++) {
      const k = d + '|' + g;
      if ((gameCnt[k] || 0) >= TB_CLAIM_PER_GAME_DAY) break;
      if ((dayPts[d] || 0) + PX_GAME_PTS > TB_CLAIM_DAY_PTS) break;
      gameCnt[k] = (gameCnt[k] || 0) + 1; dayPts[d] = (dayPts[d] || 0) + PX_GAME_PTS; n++;
    }
    if (n) { acc.push({ g, d, n }); total += n; }
  });
  return { acc, total, pts: total * PX_GAME_PTS, asked };
}
function tbClaimOpen(text) {
  const p = tbClaimDecode(text);
  if (!p) { showToast('الرابط أو الكود غير صالح'); return; }
  const done = pxRead(TB_CLAIMS_KEY, []);
  if (done.includes(p.u)) { pxDialog('ملخص مُضاف من قبل', '<p>تمت إضافة نقاط هذا الملخص سابقًا، ولن تُضاف مرة ثانية.</p>'); return; }
  const names = allStudentNames().filter(n => n && !hasCombinedName(n));
  let cands = p.i ? names.filter(n => tbStuId(n) === p.i) : [];
  if (!cands.length) cands = names.filter(n => normalizeStudentName(n).split(' ')[0] === normalizeStudentName(p.n || '').split(' ')[0]);
  cands = cands.filter((n, i, a) => a.findIndex(m => studentKey(m) === studentKey(n)) === i);
  if (!cands.length) { pxDialog('لم أجد الطالب', '<p>لا يوجد طالب باسم «' + escapeHTML(p.n || '') + '» في قائمتك.</p>'); return; }
  const sel = cands.length > 1 ? '<label>اختر الطالب: <select id="tbClaimStu">' + cands.map((n, i) => '<option value="' + i + '">' + escapeHTML(n) + '</option>').join('') + '</select></label>' : '';
  const view = () => {
    const name = cands[Number((document.getElementById('tbClaimStu') || {}).value || 0)];
    return { name, r: tbClaimCompute(name, p.w) };
  };
  const first = view();
  const zr = (Array.isArray(p.z) ? p.z : []).slice(0, 14).map(x => [Math.floor(Number(x && x[0])), String((x && x[1]) || '')]).filter(x => x[0] >= 1 && x[0] <= 60 && /^\d{4}-\d{2}-\d{2}$/.test(x[1]) && x[1] >= pxAddDays(getTodayISO(), -14) && x[1] <= pxAddDays(getTodayISO(), 1));
const zline = zr.length ? '<p>⚡ تحدّي الدقيقة: ' + zr.map(x => '<b>' + toArNum(x[0]) + '</b> (' + pxFmtDate(x[1]) + ')').join('، ') + '<br><span class="px-note">ستُسجَّل في لوحة المتصدرين عند الضغط على «إضافة».</span></p>' : '';
const lines = p.w.slice(0, 60).map(r => '<li>' + escapeHTML(String(r[0] || '')) + ' ×' + toArNum(Math.min(20, Number(r[1]) || 0)) + ' (' + pxFmtDate(String(r[2] || '')) + ')</li>').join('');
  const body = '<p><b>' + escapeHTML(cands.length === 1 ? cands[0] : (p.n || '')) + '</b>' + (p.w.length ? ' يطلب إضافة نقاط عن:</p><ul>' + lines + '</ul>' : ' أرسل نتائجه:</p>') + zline + sel +
    '<p id="tbClaimSum"></p><p class="px-note">يُحتسب أول ' + toArNum(TB_CLAIM_PER_GAME_DAY) + ' فوز للعبة في اليوم، وبحد أقصى ' + toArNum(TB_CLAIM_DAY_PTS) + ' نقطة ألعاب يوميًا.</p>';
  const upd = () => { const v = view(), el = document.getElementById('tbClaimSum'); if (el) el.innerHTML = v.r.total ? 'ستُضاف <b>' + toArNum(v.r.pts) + '</b> نقاط عن ' + toArNum(v.r.total) + ' فوز' + (v.r.total < v.r.asked ? ' (الباقي فوق السقف أو خارج المدة)' : '') : (zr.length && !p.w.length ? 'لا نقاط للإضافة، ستُسجَّل نتيجة تحدّي الدقيقة فقط.' : '<b>لا نقاط تُضاف</b>: السقف اليومي مكتمل أو التواريخ خارج المدة.'); };
  const ov = pxDialog('إضافة نقاط من ملخص الطالب', body, () => {
    const v = view(); if (!v.r.total && !zr.length) { showToast('لا نقاط للإضافة'); return false; }
    const b = pxRead(PX.bonus, []);
    v.r.acc.forEach(a => { for (let i = 0; i < a.n; i++) b.push({ id: pxUid(), name: v.name, p: PX_GAME_PTS, why: a.g, date: a.d, cid: p.u }); });
    pxWrite(PX.bonus, b);
    let zc = 0; zr.forEach(x => { if (tbBlzAdd(v.name, x[0], x[1])) zc++; });
    const dn = pxRead(TB_CLAIMS_KEY, []); dn.push(p.u); pxWrite(TB_CLAIMS_KEY, dn.slice(-300));
    showToast((v.r.pts ? 'تمت إضافة ' + toArNum(v.r.pts) + ' نقاط لـ ' + v.name : 'تم تسجيل نتائج ' + v.name) + (zc ? ' وسُجّلت نتيجة تحدّي الدقيقة' : '')); renderPoints();
  }, 'إضافة');
  const s = ov.querySelector('#tbClaimStu'); if (s) s.addEventListener('change', upd);
  upd();
}
(function () {
  function go() {
    const m = (location.hash || '').match(/^#claim=/); if (!m) return;
    const t = location.hash;
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    tbClaimOpen(t);
  }
  window.addEventListener('hashchange', go);
  if (document.readyState === 'complete') setTimeout(go, 600); else window.addEventListener('load', () => setTimeout(go, 600));
  document.addEventListener('click', e => {
    if (!e.target.closest || !e.target.closest('#tbClaimPaste')) return;
    pxDialog('استلام ملخص طالب', '<p>الصق رابط الملخص أو الكود اللي وصلك من الطالب:</p><textarea id="tbClaimTxt" rows="4" style="width:100%" dir="ltr"></textarea>', ov => {
      const v = ov.querySelector('#tbClaimTxt').value; if (!v.trim()) return false; setTimeout(() => tbClaimOpen(v), 50);
    }, 'متابعة');
  });
})();

/* ---------- تأجيل الحصة ---------- */
function pxTimeVal(t) { const m = String(t || '').match(/^(\d{1,2}):(\d{2})/); return m ? m[1].padStart(2, '0') + ':' + m[2] : ''; }
function pxPostponeDialog(name, from, to) {
  let reason = PX_REASONS[0];
  const ov = pxDialog('تأجيل حصة ' + name,
    '<div class="px-lbl">السبب</div><div class="px-chips" id="pxReasons">' + PX_REASONS.map((r, i) => '<button type="button" class="px-chip' + (i ? '' : ' on') + '" data-r="' + r + '">' + r + '</button>').join('') + '</div>' +
    '<div class="px-lbl">الموعد الجديد (اختياري)</div><div class="px-dt"><input type="date" id="pxNewDate" min="' + getTodayISO() + '" aria-label="التاريخ"><input type="time" id="pxNewTime" value="' + pxTimeVal(from) + '" aria-label="الوقت"></div>' +
    '<p class="px-note">السلسلة محمية ولا يُخصم شيء من النقاط.</p>',
    () => {
      const nd = ov.querySelector('#pxNewDate').value || '', nt = nd ? (ov.querySelector('#pxNewTime').value || '') : '';
      markTodayStatus(name, from, to, 'مؤجّل');
      const list = pxRead(PX.post, []).filter(x => !(studentKey(x.name) === studentKey(name) && x.date === getTodayISO()));
      list.unshift({ id: pxUid(), name, date: getTodayISO(), from: from || '', to: to || '', reason, newDate: nd, newTime: nt, done: false });
      pxWrite(PX.post, list); renderPostponed();
    }, 'تأكيد التأجيل');
  ov.querySelector('#pxReasons').addEventListener('click', e => {
    const b = e.target.closest('.px-chip'); if (!b) return; reason = b.dataset.r;
    ov.querySelectorAll('.px-chip').forEach(x => x.classList.toggle('on', x === b));
  });
}
function pxPostState(p) {
  if (p.done) return { t: 'اتعوّضت', c: 'ok' };
  if (p.newDate) {
    const k = studentKey(p.name);
    if (readRows('appt').some(r => studentKey(r[0]) === k && r[4] === p.newDate && r[7] === 'تم')) return { t: 'اتعوّضت', c: 'ok' };
    return { t: getArabicDayName(p.newDate) + ' ' + pxFmtDate(p.newDate) + (p.newTime ? ' · ' + formatTime12Ar(p.newTime) : ''), c: 'info' };
  }
  return { t: 'من غير موعد', c: 'warn' };
}
function renderPostponed() {
  const el = document.getElementById('pxPostList'); if (!el) return;
  const list = pxRead(PX.post, []);
  const items = list.map(p => ({ p, st: pxPostState(p) }));
  const pending = items.filter(x => x.st.c !== 'ok').length;
  if (!items.length) { el.innerHTML = ''; return; }
  items.sort((a, b) => (a.st.c === 'ok') - (b.st.c === 'ok'));
  el.innerHTML = '<div class="px-card"><div class="px-head"><b>الحصص المؤجّلة</b><span class="px-badge warn">' + pending + ' قيد الانتظار</span></div>' +
    items.map(({ p, st }) => '<div class="px-row"><div class="px-row-main"><b>' + escapeHTML(p.name) + '</b> — ' + escapeHTML(getArabicDayName(p.date)) + ' ' + pxFmtDate(p.date) + '<div class="px-sub">السبب: ' + escapeHTML(p.reason) + '</div></div><span class="px-badge ' + st.c + '">' + escapeHTML(st.t) + '</span>' +
      '<div class="px-mini">' + (st.c !== 'ok' ? '<button type="button" class="secondary" data-pa="date" data-id="' + p.id + '">حدّد موعد</button><button type="button" class="secondary" data-pa="done" data-id="' + p.id + '">تعوّضت</button>' : '') + '<button type="button" class="secondary" data-pa="del" data-id="' + p.id + '">حذف</button></div></div>').join('') + '</div>';
}
function pxPostAction(act, id) {
  let list = pxRead(PX.post, []); const p = list.find(x => x.id === id); if (!p) return;
  if (act === 'del') { list = list.filter(x => x.id !== id); pxWrite(PX.post, list); renderPostponed(); return; }
  if (act === 'done') { p.done = true; pxWrite(PX.post, list); renderPostponed(); showToast('تم تسجيل التعويض'); return; }
  const ov = pxDialog('موعد تعويض ' + p.name, '<div class="px-dt"><input type="date" id="pxD" min="' + getTodayISO() + '" value="' + (p.newDate || '') + '" aria-label="التاريخ"><input type="time" id="pxT" value="' + (p.newTime || pxTimeVal(p.from)) + '" aria-label="الوقت"></div>', () => {
    const v = ov.querySelector('#pxD').value; if (!v) { showToast('اختر تاريخ أولًا'); return false; }
    p.newDate = v; p.newTime = ov.querySelector('#pxT').value || ''; pxWrite(PX.post, list); renderPostponed();
  }, 'حفظ');
}
(function () {
  const orig = markTodayStatus;
  markTodayStatus = function (name, from, to, status) {
    orig(name, from, to, status);
    if (status !== 'مؤجّل') {
      const iso = getTodayISO(), k = studentKey(name), cur = pxRead(PX.post, []);
      const rest = cur.filter(x => !(studentKey(x.name) === k && x.date === iso));
      if (rest.length !== cur.length) { pxWrite(PX.post, rest); renderPostponed(); }
    }
  };
})();

/* ---------- شاشة النقاط ---------- */
function pxProgress(s) {
  const nx = PX_STAGES[s.stage + 1];
  if (!nx) return { pct: 100, txt: 'وصلت لأعلى مرحلة' };
  const cur = PX_STAGES[s.stage];
  return { pct: Math.min(100, Math.round((s.earned - cur.min) / (nx.min - cur.min) * 100)), txt: 'باقي ' + (nx.min - s.earned) + ' نقطة وتبقى «' + nx.name + '»' };
}
function pxStudentsView(stu) {
  const list = [...stu.values()].sort((a, b) => b.earned - a.earned || a.name.localeCompare(b.name, 'ar'));
  if (!list.length) return '<p class="px-empty">أضف طلابًا وسجّل حصصًا لتظهر نقاطهم هنا.</p>';
  const cfg = pxCfg();
  return list.map(s => { const pr = pxProgress(s); return '<div class="px-card px-stu" data-stu="' + escapeHTML(s.key) + '"><div class="px-tree">' + pxTree(s.stage, s.badges.filter(b => b.ok).length, s.streak >= cfg.streakMin, 64) + '</div><div class="px-stu-main"><div class="px-head"><b>' + escapeHTML(s.name) + '</b><span class="px-badge info">' + s.balance + ' نقطة</span></div><div class="px-sub">' + PX_STAGES[s.stage].name + (s.streak ? ' · سلسلة ' + s.streak + ' حصص' : '') + '</div><div class="px-bar"><i style="width:' + pr.pct + '%"></i></div><div class="px-sub">' + pr.txt + '</div></div></div>'; }).join('') +
    '<details class="px-card"><summary><b>إعدادات النقاط</b></summary><div class="px-set"><label>نقاط الحصة<input type="number" id="pxCs" min="0" value="' + cfg.session + '"></label><label>نقاط التسميع<input type="number" id="pxCr" min="0" value="' + cfg.recite + '"></label><label>خصم تسميع فائت<input type="number" id="pxCp" min="0" value="' + cfg.penalty + '"></label><label>تبدأ الحساب من<input type="date" id="pxCd" value="' + cfg.start + '"></label></div><button type="button" id="pxSaveCfg">حفظ الإعدادات</button><p class="px-note">الحصة «تم» تدي نقاطها، والتسميع المؤكد يدي نقاطه. الغياب مفيهوش نقاط، والتأجيل والغياب بعذر مفيهومش خصم. بعد 3 حصص متتالية النقاط ×1.5. الخصم بيمس النقاط والرصيد بس، والشجرة مبتدبلش.</p></details>';
}

/* v150: حديقة الطالب وليلة النجوم في كارت الطالب عند المعلم */
function tbStudentExtraHtml(name) {
  const t = new Date(), today = Date.UTC(t.getFullYear(), t.getMonth(), t.getDate()) / 86400000, E = ['🌱', '🌿', '🌷', '🌹', '🥀'], L = ['بذرة', 'نبتة', 'برعم', 'متفتحة', 'ذابلة'];
  let g = []; try { g = tbGardenFor(name) || []; } catch (e) {}
  const it = g.map(x => { const days = Math.max(0, today - x[2]), st = (x[1] >= 2 && days >= 14) ? 4 : x[1]; return { st, days, nm: (ALL_114_SURAHS[x[0] - 1] || [])[1] || '' }; }).filter(x => x.nm).sort((a, b) => (b.st === 4) - (a.st === 4) || a.days - b.days);
  const k = (getStudentProfile(name).ns || 0), n = String(name).replace(/"/g, '&quot;');
  let h = '<div class="px-lbl">ليلة النجوم</div><div class="px-row"><span>⭐ نجوم تحقيق النيّة: <b>' + k.toLocaleString('ar-EG') + '</b></span><span><button type="button" data-n="' + n + '" onclick="tbStarAdd(this,1)">+ حقّق نيّته</button> <button type="button" data-n="' + n + '" onclick="tbStarAdd(this,-1)">−</button></span></div>';
  h += '<div class="px-lbl">حديقة الحفظ</div>' + (it.length ? '<div class="px-chips">' + it.slice(0, 40).map(x => '<span class="px-badge ' + (x.st >= 3 && x.st < 4 ? 'ok' : '') + '">' + E[x.st] + ' ' + escapeHTML(x.nm) + ' · ' + L[x.st] + (x.st === 4 ? ' (' + x.days.toLocaleString('ar-EG') + ' يوم)' : '') + '</span>').join('') + '</div>' : '<p class="px-sub">لم تُسجَّل سور في التسميع بعد.</p>');
  return h;
}
function tbStarAdd(b, d) {
  const n = b.dataset.n, k = Math.max(0, Math.min(63, (getStudentProfile(n).ns || 0) + d));
  setStudentSubscriptionDetails(n, { ns: k }, true);
  const o = b.closest('.px-row').querySelector('b'); if (o) o.textContent = k.toLocaleString('ar-EG');
  showToast(d > 0 ? 'اتحقّقت نيّة «' + n + '» ⭐ أرسل له رابطًا جديدًا ليرى نجمته' : 'تم التعديل');
}
function pxStudentDetail(key) {
  const s = pxCompute().get(key); if (!s) return;
  const cfg = pxCfg(), pr = pxProgress(s);
  const last = s.ev.slice().sort((a, b) => a.d < b.d ? 1 : -1).slice(0, 6).map(e => '<div class="px-row"><span>' + pxFmtDate(e.d) + ' — ' + (e.t === 'session' ? 'حصة' : e.t === 'recite' ? 'تسميع' : e.t === 'pen' ? 'تسميع فائت' : e.t === 'game' ? 'لعبة' : 'غياب') + '</span><b dir="ltr">' + (e.p > 0 ? '+' + e.p : e.p < 0 ? e.p : '—') + '</b></div>').join('');
  pxDialog(s.name, '<div class="px-center">' + pxTree(s.stage, s.badges.filter(b => b.ok).length, s.streak >= cfg.streakMin, 150) + '<div><b>' + PX_STAGES[s.stage].name + '</b> · إجمالي ما كسبه ' + s.earned + '</div></div><div class="px-bar"><i style="width:' + pr.pct + '%"></i></div><div class="px-sub">' + pr.txt + '</div>' + tbStudentExtraHtml(s.name) + '<div class="px-lbl">الأوسمة</div><div class="px-chips">' + s.badges.map(b => '<span class="px-badge ' + (b.ok ? 'ok' : '') + '">' + (b.ok ? '✓ ' : '○ ') + b.t + '</span>').join('') + '</div><div class="px-lbl">آخر النقاط</div>' + (last || '<p class="px-sub">لا توجد نقاط بعد.</p>'));
}

function pxLeadersView(stu) {
  const w = pxWeek(pxWeekOff);
  const rows = [...stu.values()].map(s => {
    const ev = s.ev.filter(e => e.d >= w.s && e.d <= w.e);
    const net = ev.reduce((a, e) => a + e.p, 0), pen = ev.filter(e => e.t === 'pen').length;
    const five = ev.filter(e => e.t === 'recite' && e.hs === 5).length, rc = ev.filter(e => e.t === 'recite').length;
    const ab = ev.filter(e => e.t === 'abs').length, ss = ev.filter(e => e.t === 'session').length;
    const why = [];
    if (five) why.push(five + ' تسميعات بتقييم 5'); else if (rc) why.push(rc + ' تسميع');
    if (ss && !ab) why.push('بلا غياب'); if (ab) why.push('غاب ' + ab); if (pen) why.push('خصم ' + pen + ' تسميع فائت');
    return { s, net, pen, why, ev: ev.length };
  }).filter(r => r.ev).sort((a, b) => b.net - a.net);
  let opts = '';
  for (let o = 0; o >= -7; o--) { const x = pxWeek(o); opts += '<option value="' + o + '"' + (o === pxWeekOff ? ' selected' : '') + '>' + (o === 0 ? 'هذا الأسبوع' : 'أسبوع ' + pxFmtDate(x.s)) + '</option>'; }
  let h = '<div class="px-bar-top"><select id="pxWeekSel">' + opts + '</select><span class="px-badge">للمدرس فقط</span></div>';
  if (!rows.length) return h + '<p class="px-empty">لا يوجد نشاط في هذا الأسبوع بعد.</p>';
  h += rows.slice(0, 3).map((r, i) => '<div class="px-card"><div class="px-row"><span class="px-rank r' + (i + 1) + '">' + (i + 1) + '</span><div class="px-row-main"><b>' + escapeHTML(r.s.name) + '</b><div class="px-sub">' + escapeHTML(r.why.join(' · ')) + '</div></div><b dir="ltr">' + (r.net > 0 ? '+' : '') + r.net + '</b></div></div>').join('');
  const rest = rows.slice(3);
  if (rest.length) h += '<div class="px-card">' + rest.map((r, i) => '<div class="px-row"><span>' + (i + 4) + '. ' + escapeHTML(r.s.name) + '</span><b dir="ltr">' + (r.net > 0 ? '+' : '') + r.net + '</b></div>').join('') + '</div>';
  const pens = rows.filter(r => r.pen);
  if (pens.length) h += pens.map(r => '<div class="px-alert bad">' + escapeHTML(r.s.name) + ': فاته ' + r.pen + ' تسميع من غير عذر</div>').join('');
  return h;
}

function pxStoreView(stu) {
  const list = [...stu.values()].sort((a, b) => a.name.localeCompare(b.name, 'ar'));
  if (!list.length) return '<p class="px-empty">لا يوجد طلاب بعد.</p>';
  if (!stu.has(pxStudent)) pxStudent = list[0].key;
  const s = stu.get(pxStudent), gifts = pxGifts();
  const hist = s.spends.slice().reverse().slice(0, 5).map(x => '<div class="px-row"><span>' + pxFmtDate(x.date) + ' — ' + escapeHTML(x.title) + '</span><span><b dir="ltr">-' + x.cost + '</b> <button type="button" class="secondary" data-undo="' + x.id + '">تراجع</button></span></div>').join('');
  return '<div class="px-bar-top"><select id="pxStuSel">' + list.map(x => '<option value="' + escapeHTML(x.key) + '"' + (x.key === pxStudent ? ' selected' : '') + '>' + escapeHTML(x.name) + '</option>').join('') + '</select><span class="px-badge info">رصيده ' + s.balance + '</span></div>' +
    '<div class="px-grid">' + gifts.map(g => { const ok = s.balance >= g.cost; return '<div class="px-card px-gift"><b>' + escapeHTML(g.title) + '</b><div class="px-sub">' + escapeHTML(g.desc || '') + '</div><div class="px-gfoot"><span>' + g.cost + ' نقطة</span><span class="px-badge ' + (ok ? 'ok' : '') + '">' + (ok ? 'تكفي' : 'باقي ' + (g.cost - s.balance)) + '</span></div><button type="button" class="secondary" data-buy="' + g.id + '"' + '>صرف</button>' + (g.id === 'g4' ? '<button type="button" class="secondary" data-certname="' + escapeHTML(s.name) + '">إصدار الشهادة</button>' : '') + '<button type="button" class="px-x" data-gdel="' + g.id + '" aria-label="حذف الهدية">×</button></div>'; }).join('') + '</div>' +
    '<button type="button" class="secondary" id="pxAddGift">+ إضافة هدية</button>' +
    (hist ? '<div class="px-card"><b>آخر المصروف</b>' + hist + '</div>' : '');
}
function pxBuy(gid) {
  const stu = pxCompute(), s = stu.get(pxStudent), g = pxGifts().find(x => x.id === gid); if (!s || !g) return;
  if (s.balance < g.cost) { showToast('رصيد ' + s.name + ' غير كافٍ (المتبقي ' + (g.cost - s.balance) + ')'); return; }
  pxDialog('صرف «' + g.title + '»', '<p>سيُخصم ' + g.cost + ' نقطة من رصيد ' + escapeHTML(s.name) + ' (' + s.balance + ').</p>', () => {
    let title = g.title;
    if (g.surprise) { const pool = pxGifts().filter(x => !x.surprise); if (pool.length) title = 'مفاجأة: ' + pool[Math.floor(Math.random() * pool.length)].title; }
    const sp = pxRead(PX.spend, []); sp.push({ id: pxUid(), name: s.name, giftId: g.id, title, cost: g.cost, date: getTodayISO() }); pxWrite(PX.spend, sp);
    showToast(g.surprise ? 'خرج: ' + title : 'تم الصرف'); try { tbSnd('pay'); } catch (e) {} renderPoints();
  }, 'تأكيد الصرف');
}
function pxAddGiftDialog() {
  const ov = pxDialog('هدية جديدة', '<input type="text" id="pxGt" placeholder="اسم الهدية"><input type="text" id="pxGd" placeholder="وصف قصير (اختياري)"><input type="number" id="pxGc" min="1" placeholder="السعر بالنقاط">', () => {
    const t = ov.querySelector('#pxGt').value.trim(), c = Number(ov.querySelector('#pxGc').value);
    if (!t || !(c > 0)) { showToast('اكتب الاسم والسعر'); return false; }
    const g = pxGifts(); g.push({ id: pxUid(), title: t, desc: ov.querySelector('#pxGd').value.trim(), cost: Math.round(c) }); pxWrite(PX.gifts, g); renderPoints();
  }, 'إضافة');
}

/* ---------- المجموعات ---------- */
function pxGroupsView(stu) {
  const gs = pxRead(PX.groups, []);
  let h = '<button type="button" id="pxNewGroup">+ مجموعة جديدة</button>';
  if (!gs.length) return h + '<p class="px-empty">أنشئ مجموعة بهدف مشترك، ويُحسب شريطها من نقاط أعضائها دون أن يدفع أحد من رصيده.</p>';
  gs.forEach(g0 => {
    /* v101: عرض الأعضاء الموجودين فعلًا فقط (المحذوفون يختفوا، ويرجعوا لو اتعمل تراجع) */
    const g = Object.assign({}, g0, { members: (g0.members || []).filter(m => stu.has(studentKey(m))) });
    const w = g.period === 'month' ? pxMonth() : pxWeek(0), pk = g.id + '|' + w.s;
    let tot = 0;
    g.members.forEach(m => { const s = stu.get(studentKey(m)); if (s) s.ev.forEach(e => { if (e.p > 0 && e.d >= w.s && e.d <= w.e) tot += e.p; }); });
    const pct = Math.min(100, Math.round(tot / g.target * 100)), reached = tot >= g.target, claimed = (g.claimed || []).includes(pk);
    h += '<div class="px-card"><div class="px-head"><b>' + escapeHTML(g.name) + '</b><span class="px-sub">يتجدد كل ' + (g.period === 'month' ? 'شهر' : 'أسبوع') + '</span></div><div class="px-sub">الهدف: ' + escapeHTML(g.goal) + '</div><div class="px-bar"><i style="width:' + pct + '%"></i></div><div class="px-head"><span>' + tot + ' من ' + g.target + ' نقطة</span><span class="px-sub">' + (reached ? 'تحقق الهدف' : 'باقي ' + (g.target - tot)) + '</span></div>' +
      g.members.map(m => { const s = stu.get(studentKey(m)); let t = 0; if (s) s.ev.forEach(e => { if (e.p > 0 && e.d >= w.s && e.d <= w.e) t += e.p; }); return '<div class="px-row"><span>' + escapeHTML(m) + '</span><span class="px-sub">' + t + ' نقطة</span></div>'; }).join('') +
      '<div class="px-mini">' + (reached ? '<button type="button" ' + (claimed ? 'class="secondary" disabled' : '') + ' data-gclaim="' + g.id + '|' + pk + '">' + (claimed ? 'اتسلّمت الهدية' : 'تسليم الهدية') + '</button>' : '') + '<button type="button" class="secondary" data-gdelgrp="' + g.id + '">حذف المجموعة</button></div></div>';
  });
  return h;
}
function pxGroupDialog() {
  const hiddenG = new Set(readHiddenRosterNames());
  const names = allStudentNames().filter(n => !hiddenG.has(studentKey(n)));
  if (!names.length) { showToast('أضف طلابًا أولًا'); return; }
  const ov = pxDialog('مجموعة جديدة',
    '<input type="text" id="pxGn" placeholder="اسم المجموعة"><input type="text" id="pxGg" placeholder="الهدف (مثلًا: لعبة إضافية 10 دقائق)"><input type="number" id="pxGt2" min="1" placeholder="عدد النقاط المطلوبة">' +
    '<div class="px-lbl">يتجدد كل</div><div class="px-seg" id="pxSeg"><button type="button" class="on" data-p="week">أسبوع</button><button type="button" data-p="month">شهر</button></div><input type="hidden" id="pxGp" value="week">' +
    '<div class="px-lbl">الأعضاء</div><div class="px-tools">' + (names.length > 6 ? '<input type="text" id="pxGs" placeholder="بحث عن طالب">' : '<span style="flex:1"></span>') + '<button type="button" class="secondary" id="pxAll">تحديد الكل</button></div>' +
    '<div class="px-checks px-chips">' + names.map(n => '<label><input type="checkbox" value="' + escapeHTML(n) + '">' + escapeHTML(n) + '</label>').join('') + '</div>',
    () => {
      const nm = ov.querySelector('#pxGn').value.trim(), goal = ov.querySelector('#pxGg').value.trim(), tg = Number(ov.querySelector('#pxGt2').value);
      const mem = [...ov.querySelectorAll('.px-checks input:checked')].map(x => x.value);
      if (!nm || !goal || !(tg > 0) || !mem.length) { showToast('كمّل الاسم والهدف والنقاط واختر أعضاء'); return false; }
      const gs = pxRead(PX.groups, []); gs.push({ id: pxUid(), name: nm, goal, target: Math.round(tg), period: ov.querySelector('#pxGp').value, members: mem, claimed: [] }); pxWrite(PX.groups, gs); renderPoints();
    }, 'إنشاء');
  const labels = () => [...ov.querySelectorAll('.px-chips label')];
  ov.querySelector('#pxSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; ov.querySelectorAll('#pxSeg button').forEach(x => x.classList.toggle('on', x === b)); ov.querySelector('#pxGp').value = b.dataset.p; });
  ov.querySelector('.px-chips').addEventListener('change', e => { const l = e.target.closest('label'); if (l) l.classList.toggle('on', e.target.checked); });
  const srch = ov.querySelector('#pxGs');
  if (srch) srch.addEventListener('input', () => { const q = srch.value.trim(); labels().forEach(l => { l.style.display = !q || l.textContent.includes(q) ? '' : 'none'; }); });
  ov.querySelector('#pxAll').addEventListener('click', e => {
    const vis = labels().filter(l => l.style.display !== 'none'), all = vis.every(l => l.querySelector('input').checked);
    vis.forEach(l => { const i = l.querySelector('input'); i.checked = !all; l.classList.toggle('on', !all); });
    e.target.textContent = all ? 'تحديد الكل' : 'إلغاء الكل';
  });
}

/* ---------- الألعاب (v88) ---------- */
const PX_GAME_PTS = 3;
let pxG = { mode: 'hub', stu: '' };
const gmIcons = {
  quiz: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.4a2.5 2.5 0 1 1 3.4 2.3c-.7.3-1 .8-1 1.5M12 16.4v.1"/></svg>',
  mem: '<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="7.5" height="10" rx="2"/><rect x="13" y="9" width="7.5" height="10" rx="2"/></svg>',
  ord: '<svg viewBox="0 0 24 24"><path d="M5 7h9M5 12h12M5 17h15"/><circle cx="19" cy="7" r="1.2"/></svg>',
  hl: '<svg viewBox="0 0 24 24"><path d="M6 20V12M12 20V5M18 20v-5"/></svg>',
  scr: '<svg viewBox="0 0 24 24"><rect x="3.5" y="7" width="7" height="10" rx="2"/><rect x="13.5" y="7" width="7" height="10" rx="2"/></svg>',
  team: '<svg viewBox="0 0 24 24"><path d="M5 20V5l12 3-12 3M5 20h4"/></svg>',
  pick: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 12V5M12 12l5 3M12 12l-5 3"/></svg>'
};
function gmShuffle(a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function gmPickDistinct(vals, correct, n) { const out = new Set([correct]); for (const v of gmShuffle(vals)) { if (out.size >= n) break; out.add(v); } return gmShuffle([...out]); }
function gmMakeQuiz() {
  const S = ALL_114_SURAHS, qs = [];
  const kinds = gmShuffle(['next', 'order', 'count', 'next', 'order', 'count', 'next', 'order']);
  const used = new Set();
  for (const k of kinds) {
    if (qs.length >= 5) break;
    let sr, tries = 0;
    do { sr = S[Math.floor(Math.random() * (k === 'count' ? 114 : 113))]; tries++; } while ((used.has(sr[0]) || (k === 'count' && (sr[2] > 60))) && tries < 60);
    if (used.has(sr[0])) continue; used.add(sr[0]);
    if (k === 'next') {
      const nx = S[sr[0]]; qs.push({ q: 'ما السورة التي تأتي بعد «' + sr[1] + '» في المصحف؟', a: nx[1], o: gmPickDistinct(S.filter(x => x[0] !== nx[0]).map(x => x[1]), nx[1], 4) });
    } else if (k === 'order') {
      const near = S.filter(x => Math.abs(x[0] - sr[0]) <= 12 && x[0] !== sr[0]).map(x => toArNum(x[0]));
      qs.push({ q: 'ترتيب سورة «' + sr[1] + '» في المصحف؟', a: toArNum(sr[0]), o: gmPickDistinct(near, toArNum(sr[0]), 4) });
    } else {
      const cs = [...new Set(S.filter(x => x[2] <= 60 && x[2] !== sr[2]).map(x => toArNum(x[2])))];
      qs.push({ q: 'كم عدد آيات سورة «' + sr[1] + '»؟', a: toArNum(sr[2]), o: gmPickDistinct(cs, toArNum(sr[2]), 4) });
    }
  }
  return qs;
}
/* ألقاب السور: [اسم السورة، لقبها أو اسمها الآخر] — ألقاب مشهورة عند أهل العلم */
const LN_ITEMS = [
  ['الرحمن', 'عروس القرآن'], ['يس', 'قلب القرآن'], ['البقرة', 'سنام القرآن'],
  ['الفاتحة', 'أم الكتاب'], ['الملك', 'المانعة (المنجية)'], ['التوبة', 'الفاضحة'],
  ['الأنفال', 'سورة بدر'], ['الإسراء', 'بني إسرائيل'], ['غافر', 'سورة المؤمن'],
  ['فصلت', 'حم السجدة'], ['محمد', 'سورة القتال'], ['الإنسان', 'سورة الدهر'],
  ['القلم', 'سورة ن'], ['المسد', 'سورة اللهب'], ['الطلاق', 'النساء القصرى'],
  ['المائدة', 'سورة العقود'], ['الزمر', 'سورة الغرف'], ['الجاثية', 'سورة الشريعة'],
  ['الحشر', 'سورة بني النضير'], ['الإخلاص', 'سورة التوحيد']
];
/* أسئلة معلومات عن السور: [السؤال، اسم السورة الصحيح] */
const LN_FACTS = [
  ['أطول سورة في القرآن؟', 'البقرة'], ['أقصر سورة في القرآن؟', 'الكوثر'],
  ['السورة الوحيدة التي لا تبدأ بالبسملة؟', 'التوبة'], ['السورة التي فيها آية الكرسي؟', 'البقرة'],
  ['السورة التي يُستحب قراءتها يوم الجمعة؟', 'الكهف'], ['السورة التي تعدل ثلث القرآن؟', 'الإخلاص'],
  ['السورة التي نزلت أول آياتها أول ما نزل من القرآن؟', 'العلق'],
  ['آخر سورة نزلت كاملة؟', 'النصر'], ['السورة التي وردت فيها البسملة مرتين (واحدة في أولها وواحدة في آية)؟', 'النمل'],
  ['السورتان اللتان تسميان «الزهراوين»: البقرة و…؟', 'آل عمران'],
  ['المعوّذتان هما الفلق و…؟', 'الناس'], ['السورة التي سمّاها الله «أحسن القصص»؟', 'يوسف']
];
function gmMakeLaqab() {
  const S = ALL_114_SURAHS.map(x => x[1]), has = new Set(S);
  const items = gmShuffle(LN_ITEMS.filter(x => has.has(x[0])));
  const facts = gmShuffle(LN_FACTS.filter(x => has.has(x[1])));
  const fwd = it => ({ q: it[1].startsWith('سورة ') ? 'أي سورة تُسمّى أيضًا «' + it[1] + '»؟' : 'أي سورة تُلقَّب بـ«' + it[1] + '»؟', a: it[0], o: gmPickDistinct(S.filter(n => n !== it[0]), it[0], 4) });
  const rev = it => ({ q: 'ما اللقب أو الاسم الآخر لسورة «' + it[0] + '»؟', a: it[1], o: gmPickDistinct(LN_ITEMS.filter(x => x[0] !== it[0]).map(x => x[1]), it[1], 4) });
  const f = facts[0];
  const qs = [fwd(items[0]), fwd(items[1]), fwd(items[2]), rev(items[3]),
    { q: f[0], a: f[1], o: gmPickDistinct(S.filter(n => n !== f[1] && !f[0].includes(n)), f[1], 4) }];
  return gmShuffle(qs);
}
/* ===== من أنا؟ — ألغاز أنبياء وصحابة بتلميحات (من الأصعب للأسهل) ===== */
const WH_PROPHETS = [
  ['آدم', ['أسكنني الله الجنة.', 'خلقني الله بيده وأسجد لي ملائكته.', 'أنا أبو البشر وأول الأنبياء.']],
  ['نوح', ['دعوت قومي ألف سنة إلا خمسين عامًا.', 'أمرني الله أن أصنع السفينة.', 'أنجاني الله ومن آمن معي من الطوفان.']],
  ['إبراهيم', ['كسرتُ أصنام قومي.', 'نجّاني الله من النار فكانت بردًا وسلامًا.', 'لقبي خليل الله.']],
  ['موسى', ['ربّتني امرأة فرعون في قصره.', 'ضربتُ بعصاي البحر فانفلق.', 'كلّمني الله تكليمًا.']],
  ['عيسى', ['أُرسلتُ إلى بني إسرائيل.', 'أبرأتُ الأكمه والأبرص بإذن الله.', 'وُلدتُ بلا أب وتكلمتُ في المهد.']],
  ['يوسف', ['رأيتُ أحد عشر كوكبًا والشمس والقمر ساجدين لي.', 'أُلقيتُ في الجب وبِعتُ بثمن بخس.', 'صرتُ على خزائن أرض مصر.']],
  ['يونس', ['ذهبتُ مغاضبًا وركبتُ السفينة.', 'التقمني الحوت.', 'ناديتُ في الظلمات: لا إله إلا أنت سبحانك.']],
  ['أيوب', ['ابتُليتُ في جسدي ومالي وأهلي.', 'صبرتُ حتى ضُرب بي المثل.', 'ناديتُ ربي: أني مسّني الضر وأنت أرحم الراحمين.']],
  ['سليمان', ['ورثتُ الملك عن أبي.', 'علّمني الله منطق الطير.', 'سخّر الله لي الريح والجن.']],
  ['داود', ['أنا أبو سليمان.', 'آتاني الله الزبور.', 'ألان الله لي الحديد.']],
  ['صالح', ['أرسلني الله إلى قوم ثمود.', 'جعل الله لقومي ناقة آية.', 'عقروا الناقة فأخذتهم الصيحة.']],
  ['محمد ﷺ', ['وُلدتُ في مكة عام الفيل.', 'أُنزل عليّ القرآن.', 'أنا خاتم الأنبياء والمرسلين.']]
];
const WH_PROPHET_POOL = ['آدم', 'إدريس', 'نوح', 'هود', 'صالح', 'إبراهيم', 'لوط', 'إسماعيل', 'إسحاق', 'يعقوب', 'يوسف', 'أيوب', 'شعيب', 'موسى', 'هارون', 'داود', 'سليمان', 'يونس', 'زكريا', 'يحيى', 'عيسى', 'محمد ﷺ'];
const WH_COMPANIONS = [
  ['أبو بكر الصديق', ['كنتُ أول الرجال الأحرار إسلامًا.', 'رافقتُ النبي ﷺ في الهجرة واختبأنا في الغار.', 'أنا أول الخلفاء الراشدين.']],
  ['عمر بن الخطاب', ['أسلمتُ فاشتدّ المسلمون بإسلامي.', 'فُتحت القدس في عهدي.', 'ثاني الخلفاء الراشدين، ولقبي الفاروق.']],
  ['عثمان بن عفان', ['أنا من العشرة المبشرين بالجنة.', 'جهّزتُ جيش العسرة.', 'ثالث الخلفاء الراشدين، ولقبي ذو النورين.']],
  ['علي بن أبي طالب', ['أنا ابن عم النبي ﷺ ونشأتُ في بيته.', 'نمتُ في فراش النبي ﷺ ليلة الهجرة.', 'رابع الخلفاء الراشدين وزوج فاطمة الزهراء.']],
  ['بلال بن رباح', ['أصلي من الحبشة.', 'عُذّبتُ في مكة فكنتُ أقول: أحدٌ أحد.', 'أنا أول مؤذن في الإسلام.']],
  ['خالد بن الوليد', ['أسلمتُ قبل فتح مكة.', 'قُدتُ جيش المسلمين في معركة اليرموك.', 'لقبي سيف الله.']],
  ['خديجة بنت خويلد', ['كنتُ تاجرة من قريش.', 'أنا أول من آمن بالنبي ﷺ.', 'أم المؤمنين الأولى، وتوفيتُ قبل الهجرة.']],
  ['عائشة بنت أبي بكر', ['أنا من أمهات المؤمنين.', 'أبي هو الصدّيق.', 'من أكثر الصحابة روايةً للحديث.']],
  ['أبو هريرة', ['أسلمتُ في السنة السابعة للهجرة.', 'لازمتُ النبي ﷺ ملازمة شديدة.', 'أنا أكثر الصحابة روايةً للحديث.']],
  ['سلمان الفارسي', ['جئتُ من بلاد فارس أبحث عن الحق.', 'تنقلتُ بين البلاد حتى وصلتُ إلى المدينة.', 'أشرتُ على النبي ﷺ بحفر الخندق.']],
  ['مصعب بن عمير', ['كنتُ من أنعم شباب مكة قبل الإسلام.', 'أرسلني النبي ﷺ إلى المدينة أعلّم أهلها القرآن.', 'لُقّبتُ بأول سفير في الإسلام.']],
  ['حمزة بن عبد المطلب', ['أسلمتُ فكان إسلامي عزًّا للمسلمين.', 'أنا عمّ النبي ﷺ.', 'استُشهدتُ في غزوة أحد.']]
];
const WH_COMPANION_POOL = WH_COMPANIONS.map(x => x[0]).concat(['سعد بن أبي وقاص', 'أنس بن مالك', 'أبو عبيدة بن الجراح', 'عبد الرحمن بن عوف', 'طلحة بن عبيد الله', 'الزبير بن العوام', 'فاطمة الزهراء', 'أسماء بنت أبي بكر']);
function gmMakeWho() {
  const pr = gmShuffle(WH_PROPHETS).slice(0, 3), co = gmShuffle(WH_COMPANIONS).slice(0, 2);
  const mk = (it, pool, suffix) => {
    const opt = n => (suffix && n !== 'محمد ﷺ') ? n + suffix : n;
    return { q: 'مَن أنا؟', hints: it[1], a: opt(it[0]), o: gmPickDistinct(pool.filter(n => n !== it[0]).map(opt), opt(it[0]), 4) };
  };
  return gmShuffle(pr.map(it => mk(it, WH_PROPHET_POOL, ' عليه السلام')).concat(co.map(it => mk(it, WH_COMPANION_POOL, ''))));
}

/* ===== قصص القرآن ===== */
const QS_PROPHETS = [
  ['النبي الذي ابتلعه الحوت؟', 'يونس'], ['النبي الذي نجّاه الله من النار فكانت بردًا وسلامًا؟', 'إبراهيم'],
  ['النبي الذي أُلقي في الجب ثم صار على خزائن مصر؟', 'يوسف'], ['النبي الذي صنع السفينة بأمر الله؟', 'نوح'],
  ['النبي الذي ضُرب به المثل في الصبر على البلاء والمرض؟', 'أيوب'], ['النبي الذي سخّر الله له الريح والجن وعلّمه منطق الطير؟', 'سليمان'],
  ['النبي الذي ألان الله له الحديد؟', 'داود'], ['النبي الذي كلّمه الله تكليمًا؟', 'موسى'],
  ['النبي الذي تكلّم في المهد؟', 'عيسى'], ['النبي الذي أُرسل إلى قوم ثمود؟', 'صالح'],
  ['النبي الذي أُرسل إلى قوم عاد؟', 'هود'], ['النبي الذي أُرسل إلى أهل مدين؟', 'شعيب'],
  ['النبي الذي ابيضّت عيناه من الحزن على ابنه يوسف؟', 'يعقوب'], ['النبي الذي قال الله عنه: ﴿وَرَفَعْنَاهُ مَكَانًا عَلِيًّا﴾؟', 'إدريس'],
  ['النبي الذي بشّره الله بغلام اسمه يحيى؟', 'زكريا']
];
const QS_SURAHS = [
  ['السورة التي فيها قصة موسى مع الخضر؟', 'الكهف'], ['السورة التي فيها قصة مريم وميلاد عيسى وتحمل اسمها؟', 'مريم'],
  ['السورة التي ذكرت هلاك أصحاب الفيل؟', 'الفيل'], ['السورة التي ذكرت قصة أصحاب الأخدود؟', 'البروج'],
  ['السورة التي ذكرت قصة ملكة سبأ والهدهد مع سليمان؟', 'النمل'], ['السورة التي فيها وصايا لقمان لابنه؟', 'لقمان'],
  ['السورة التي ذكرت رحلة الإسراء؟', 'الإسراء'], ['السورة التي ذكرت غزوة أحد؟', 'آل عمران'],
  ['السورة التي ذكرت غزوة الأحزاب (الخندق)؟', 'الأحزاب'], ['السورة التي فيها قصة بقرة بني إسرائيل؟', 'البقرة'],
  ['السورة التي ذكرت نزول المائدة من السماء؟', 'المائدة'], ['السورة التي فيها قصة نبي الله يوسف كاملة؟', 'يوسف']
];
function gmMakeStories() {
  const S = ALL_114_SURAHS.map(x => x[1]), has = new Set(S);
  const pr = gmShuffle(QS_PROPHETS).slice(0, 3);
  const sr = gmShuffle(QS_SURAHS.filter(x => has.has(x[1]))).slice(0, 2);
  const qs = pr.map(it => ({ q: it[0], a: it[1] + ' عليه السلام', o: gmPickDistinct(WH_PROPHET_POOL.filter(n => n !== it[1] && n !== 'محمد ﷺ').map(n => n + ' عليه السلام'), it[1] + ' عليه السلام', 4) }))
    .concat(sr.map(it => ({ q: it[0], a: it[1], o: gmPickDistinct(S.filter(n => n !== it[1]), it[1], 4) })));
  return gmShuffle(qs);
}
function gmStuBar(stu) {
  const list = [...stu.values()].sort((a, b) => a.name.localeCompare(b.name, 'ar'));
  if (!stu.has(pxG.stu) && list.length) pxG.stu = list[0].key;
  return '<div class="px-bar-top"><select id="gmStuSel">' + list.map(x => '<option value="' + escapeHTML(x.key) + '"' + (x.key === pxG.stu ? ' selected' : '') + '>' + escapeHTML(x.name) + '</option>').join('') + '</select><span class="px-badge info">اللاعب</span></div>';
}
function gmAwardBtn(stu, why) {
  const s = stu.get(pxG.stu); if (!s) return '';
  return '<button type="button" id="gmAward" data-why="' + escapeHTML(why) + '">منح +' + PX_GAME_PTS + ' نقاط لـ ' + escapeHTML(s.name) + '</button>';
}
function pxGamesView(stu) {
  if (!stu.size) return '<p class="px-empty">أضف طلابًا الأول وبعدها العب معاهم.</p>';
  const m = pxG.mode;
  if (m === 'hub') {
    return '<div class="gm-hub"><div class="px-lbl" style="grid-column:1/-1;margin:0">اختبار بالآيات</div><p class="px-note" style="grid-column:1/-1;margin:0 0 4px">اختر اللعبة، ثم حدّد «نطاق الاختبار»: قصار السور، أو جزء، أو سورة (ومن آية لآية)، أو ربع. أول مرة لنطاق جديد تحتاج إلى الإنترنت، وبعدها يعمل بدونه.</p><button type="button" class="gm-tile" data-gm="vc">' + gmIcons.quiz + '<b>أكمل الآية</b><span>اختر الكلمة الناقصة في آخر الآية</span></button><button type="button" class="gm-tile" data-gm="vs">' + gmIcons.ord + '<b>من أي سورة؟</b><span>تعرّف على السورة من آيتها</span></button><button type="button" class="gm-tile wide" data-gm="vo">' + gmIcons.scr + '<b>رتّب كلمات الآية</b><span>ركّب الآية من كلماتها المبعثرة</span></button><div class="px-lbl" style="grid-column:1/-1;margin:0">تجويد ومتون</div><button type="button" class="gm-tile" data-gm="tj">' + gmIcons.quiz + '<b>أحكام التجويد</b><span>كلمة وتقول حكمها + أسئلة تعريفية</span></button><button type="button" class="gm-tile" data-gm="mt">' + gmIcons.ord + '<b>أكمل المتن</b><span>من تحفة الأطفال والجزرية</span></button><div class="px-lbl" style="grid-column:1/-1;margin:0">ألعاب أخرى</div><button type="button" class="gm-tile" data-gm="quiz">' + gmIcons.quiz + '<b>سؤال وجواب</b><span>٥ أسئلة عن ترتيب السور وعدد آياتها</span></button>' +
      '<button type="button" class="gm-tile" data-gm="ln">' + gmIcons.quiz + '<b>ألقاب السور</b><span>مين «عروس القرآن»؟ أسئلة عن أسماء السور وألقابها</span></button>' +
      '<button type="button" class="gm-tile" data-gm="wh">' + gmIcons.quiz + '<b>مَن أنا؟</b><span>ألغاز عن الأنبياء والصحابة بتلميحات</span></button>' +
      '<button type="button" class="gm-tile" data-gm="qs">' + gmIcons.quiz + '<b>قصص القرآن</b><span>مين النبي؟ وفي أنهي سورة القصة؟</span></button>' +
      '<button type="button" class="gm-tile" data-gm="mem">' + gmIcons.mem + '<b>لعبة الذاكرة</b><span>طابق اسم السورة برقمها</span></button>' +
      '<button type="button" class="gm-tile" data-gm="ord">' + gmIcons.ord + '<b>رتّب السور</b><span>رتّب ٤ سور حسب ترتيبها في المصحف</span></button>' +
      '<button type="button" class="gm-tile" data-gm="hl">' + gmIcons.hl + '<b>أيهما أكثر آيات؟</b><span>سلسلة صح متتالية، ٥ تكسب</span></button>' +
      '<button type="button" class="gm-tile" data-gm="duel">' + gmIcons.hl + '<b>تحدي العجلة</b><span>طالبين، ٥ لفّات لكل واحد</span></button>' +
      '<button type="button" class="gm-tile" data-gm="scr">' + gmIcons.scr + '<b>حروف مبعثرة</b><span>ركّب اسم السورة من حروفها</span></button>' +
      '<button type="button" class="gm-tile" data-gm="team">' + gmIcons.team + '<b>سباق الفرق</b><span>لوحة نقاط لفريقين في الحلقة</span></button>' +
      '<button type="button" class="gm-tile wide" data-gm="pick">' + gmIcons.pick + '<b>مين الدور عليه؟</b><span>اختيار عشوائي لطالب من الحلقة (قارئ اليوم)</span></button></div>' +
      '<p class="px-note">عند الفوز يظهر لك زرّ لمنح ' + PX_GAME_PTS + ' نقاط للاعب، وأنت من يقرر منحها أو لا. وتُضاف النقاط إلى رصيده وشجرته.</p>';
  }
  const back = '<div class="gm-top"><button type="button" class="secondary" data-gm="hub">رجوع</button>';
  if (m === 'quiz') {
    const g = pxG.quiz;
    if (g.i >= g.qs.length) {
      const win = g.score >= 4;
      return back + '<span class="px-badge info">النتيجة</span></div>' + gmStuBar(stu) + '<div class="px-card gm-res"><div class="big">' + toArNum(g.score) + ' / ' + toArNum(g.qs.length) + '</div><div class="px-sub">' + (win ? 'ممتاز، يستحق مكافأة' : 'محاولة جيدة، جرّب مرة أخرى') + '</div></div>' + (win ? gmAwardBtn(stu, g.why || 'سؤال وجواب') : '') + '<button type="button" class="secondary" data-gm="' + (g.again || 'quiz') + '">العب مرة أخرى</button>';
    }
    const q = g.qs[g.i];
    return back + '<span class="px-badge">سؤال ' + toArNum(g.i + 1) + ' من ' + toArNum(g.qs.length) + ' · الصح ' + toArNum(g.score) + '</span></div>' + (g.scopeLabel ? '<p class="px-note" style="margin:4px 0">النطاق: ' + escapeHTML(g.scopeLabel) + '</p>' : '') + '<div class="px-bar"><i style="width:' + Math.round(g.i / g.qs.length * 100) + '%"></i></div>' + (q.verse ? '<div class="gm-verse">' + q.verse + '</div>' : '') + (q.hints ? '<ol class="gm-hints">' + q.hints.map(h => '<li>' + escapeHTML(h) + '</li>').join('') + '</ol>' : '') + '<p class="gm-q">' + escapeHTML(q.q) + '</p><div class="gm-opts">' +
      q.o.map(o => '<button type="button" class="gm-opt' + (q.verse ? ' ar' : '') + (g.pick != null ? (o === q.a ? ' right' : o === g.pick ? ' wrong' : '') : '') + '" data-ans="' + escapeHTML(o) + '"' + (g.pick != null ? ' disabled' : '') + '>' + escapeHTML(o) + '</button>').join('') + '</div>';
  }
  if (m === 'mem') {
    const g = pxG.mem, all = g.cards.every(c => c.done);
    return back + '<span class="px-badge">المحاولات ' + toArNum(g.moves) + '</span></div>' + (all ? gmStuBar(stu) + '<div class="px-card gm-res"><div class="big">أحسنت</div><div class="px-sub">خلّصتها في ' + toArNum(g.moves) + ' محاولة</div></div>' + (g.moves <= 12 ? gmAwardBtn(stu, 'لعبة الذاكرة') : '') + '<button type="button" class="secondary" data-gm="mem">العب مرة أخرى</button>' :
      '<div class="gm-mem">' + g.cards.map((c, i) => '<button type="button" class="gm-card' + (c.done ? ' done' : c.up ? ' up' : '') + '" data-card="' + i + '">' + (c.up || c.done ? escapeHTML(c.t) : '؟') + '</button>').join('') + '</div><p class="px-note">اقلب ورقتين: اسم سورة ورقمها لازم يتطابقوا. الفوز في ١٢ محاولة أو أقل يستحق المكافأة.</p>');
  }
  if (m === 'pick') {
    const g = pxG.pick;
    return back + '<span class="px-badge">اختيار عشوائي</span></div><div class="gm-spin' + (g.run ? ' go' : '') + '" id="gmSpin">' + escapeHTML(g.name || '؟') + '</div><button type="button" id="gmSpinBtn"' + (g.run ? ' disabled' : '') + '>' + (g.name && !g.run ? 'لفّ مرة أخرى' : 'لفّ') + '</button>' + (g.name && !g.run ? '<p class="px-note">الدور على ' + escapeHTML(g.name) + '. إن أردت مكافأته، فاختره لاعبًا في لعبة أخرى.</p>' : '');
  }
  if (pxG.loading) return back + '<span class="px-badge">تحميل الآيات…</span></div><div class="px-card gm-res"><div class="px-sub">جارٍ تجهيز الآيات من المصحف…</div></div>';
  if (m === 'vo') {
    const g = pxG.vo;
    if (!g || !g.items.length) return back + '</div><p class="px-empty">لا توجد آيات متاحة الآن. افتح المصحف مرة وأنت متصل بالإنترنت ثم عد.</p>';
    if (g.i >= g.items.length) { const win = g.score >= 3; return back + '<span class="px-badge info">النتيجة</span></div>' + gmStuBar(stu) + '<div class="px-card gm-res"><div class="big">' + toArNum(g.score) + ' / ' + toArNum(g.items.length) + '</div></div>' + (win ? gmAwardBtn(stu, 'رتّب كلمات الآية' + (g.scopeLabel ? ' — ' + g.scopeLabel : '')) : '') + '<button type="button" class="secondary" data-gm="vo">العب مرة أخرى</button>'; }
    const it = g.items[g.i], built = g.built.map(k => it.shuf[k]).join(' ');
    return back + '<span class="px-badge">آية ' + toArNum(g.i + 1) + ' من ' + toArNum(g.items.length) + ' · الصح ' + toArNum(g.score) + '</span></div>' + (g.scopeLabel ? '<p class="px-note" style="margin:4px 0">النطاق: ' + escapeHTML(g.scopeLabel) + '</p>' : '') + '<p class="gm-q">رتّب كلمات الآية (من سورة ' + escapeHTML(it.name) + ')</p><div class="gm-verse' + (g.st === 'ok' ? ' ok' : '') + '" style="min-height:60px">' + (built ? escapeHTML(built) : '…') + '</div><div class="gm-words">' +
      it.shuf.map((w, k) => '<button type="button" class="gm-opt ar" data-vw="' + k + '"' + (g.built.includes(k) || g.st ? ' disabled' : '') + '>' + escapeHTML(w) + '</button>').join('') + '</div><button type="button" class="secondary" id="gmVoUndo"' + (g.st ? ' disabled' : '') + '>مسح كلمة</button>' + (g.st === 'no' ? '<div class="gm-verse" style="margin-top:12px">' + escapeHTML(it.text) + '</div>' : '');
  }
  if (m === 'ord') {
    const g = pxG.ord;
    if (g.i >= g.rounds.length) { const win = g.score >= 4; return back + '<span class="px-badge info">النتيجة</span></div>' + gmStuBar(stu) + '<div class="px-card gm-res"><div class="big">' + toArNum(g.score) + ' / ' + toArNum(g.rounds.length) + '</div><div class="px-sub">' + (win ? 'ترتيب ممتاز' : 'جرّب مرة أخرى') + '</div></div>' + (win ? gmAwardBtn(stu, 'رتّب السور') : '') + '<button type="button" class="secondary" data-gm="ord">العب مرة أخرى</button>'; }
    const r = g.rounds[g.i];
    return back + '<span class="px-badge">جولة ' + toArNum(g.i + 1) + ' من ' + toArNum(g.rounds.length) + ' · الصح ' + toArNum(g.score) + '</span></div><div class="px-bar"><i style="width:' + Math.round(g.i / g.rounds.length * 100) + '%"></i></div><p class="gm-q">اضغط السور من الأولى في المصحف للأخيرة</p><div class="gm-opts">' +
      r.items.map(x => '<button type="button" class="gm-opt' + (g.done.includes(x[0]) ? ' right' : g.bad === x[0] ? ' wrong' : '') + '" data-ord="' + x[0] + '"' + (g.done.includes(x[0]) || g.lock ? ' disabled' : '') + '>' + escapeHTML(x[1]) + (g.lock ? ' <small>(' + toArNum(x[0]) + ')</small>' : '') + '</button>').join('') + '</div>';
  }
  if (m === 'duel') return gmDuelHtml(back, stu);
  if (m === 'setup') {
    const cf = pxG.cfg = pxG.cfg || { t: 10 }, hiddenN = new Set(readHiddenRosterNames()), names = allStudentNames().filter(n => !hiddenN.has(studentKey(n)));
    return back + '<span class="px-badge">قبل ما نبدأ</span></div><p class="gm-q">مين يبدأ؟</p><div class="gm-opts">' +
      (names.length ? names.map(n => '<button type="button" class="gm-opt' + (pxG.stu === n ? ' right' : '') + '" data-gfirst="' + escapeHTML(n) + '">' + escapeHTML(n) + '</button>').join('') : '<p class="px-empty">أضف طلابًا أولًا</p>') +
      '</div>' + (['vc', 'vs', 'vo'].includes(pxG.pending) ? gmScopeHtml() : '') +
      (pxG.pending === 'vo' ? '' : '<p class="gm-q">وقت السؤال</p><div class="gm-opts">' + [5, 10, 15, 0].map(t => '<button type="button" class="gm-opt' + (cf.t === t ? ' right' : '') + '" data-gtime="' + t + '">' + (t ? toArNum(t) + ' ثانية' : 'بدون وقت') + '</button>').join('') + '</div>') +
      '<button type="button" id="gmGoStart">ابدأ</button>';
  }
  if (m === 'hl') {
    const g = pxG.hl;
    if (g.over && !g.show) { const win = g.streak >= 5; return back + '<span class="px-badge info">انتهت</span></div>' + gmStuBar(stu) + '<div class="px-card gm-res"><div class="big">' + toArNum(g.streak) + '</div><div class="px-sub">إجابات صح متتالية' + (g.last ? ' · ' + escapeHTML(g.last) : '') + '</div></div>' + (win ? gmAwardBtn(stu, 'أيهما أكثر آيات') : '') + '<button type="button" class="secondary" data-gm="hl">العب مرة أخرى</button>'; }
    return back + '<span class="px-badge">السلسلة ' + toArNum(g.streak) + ' · ٥ تكسب مكافأة</span></div><p class="gm-q">أيهما أكثر آيات؟</p><div class="gm-opts">' +
      g.pair.map((x, i) => '<button type="button" class="gm-opt' + (g.show ? (x[2] === Math.max(g.pair[0][2], g.pair[1][2]) ? ' right' : ' wrong') : '') + '" data-hl="' + i + '"' + (g.show ? ' disabled' : '') + '>' + escapeHTML(x[1]) + (g.show ? '<br><small>' + toArNum(x[2]) + ' آية</small>' : '') + '</button>').join('') + '</div>';
  }
  if (m === 'scr') {
    const g = pxG.scr;
    if (g.i >= g.words.length) { const win = g.score >= 4; return back + '<span class="px-badge info">النتيجة</span></div>' + gmStuBar(stu) + '<div class="px-card gm-res"><div class="big">' + toArNum(g.score) + ' / ' + toArNum(g.words.length) + '</div></div>' + (win ? gmAwardBtn(stu, 'حروف مبعثرة') : '') + '<button type="button" class="secondary" data-gm="scr">العب مرة أخرى</button>'; }
    const w = g.words[g.i], built = g.built.map(k => w.letters[k]).join('');
    return back + '<span class="px-badge">كلمة ' + toArNum(g.i + 1) + ' من ' + toArNum(g.words.length) + ' · الصح ' + toArNum(g.score) + '</span></div><p class="gm-q">ركّب اسم السورة</p><div class="gm-spin' + (g.st === 'ok' ? ' ok' : g.st === 'no' ? ' no' : '') + '">' + (built ? escapeHTML(built) : '…') + '</div><div class="gm-letters">' +
      w.letters.map((l, k) => '<button type="button" class="gm-opt gm-let" data-let="' + k + '"' + (g.built.includes(k) || g.st ? ' disabled' : '') + '>' + escapeHTML(l) + '</button>').join('') + '</div><button type="button" class="secondary" id="gmScrUndo"' + (g.st ? ' disabled' : '') + '>مسح حرف</button>' + (g.st === 'no' ? '<p class="px-note">الإجابة: ' + escapeHTML(w.name) + '</p>' : '');
  }
  if (m === 'team') {
    const t = pxG.team;
    return back + '<button type="button" class="secondary" id="gmTmReset">تصفير</button></div><div class="px-grid">' + t.map((x, i) => '<div class="px-card px-center"><b>' + escapeHTML(x.n) + '</b><div class="gm-res"><div class="big">' + toArNum(x.p) + '</div></div><div class="px-mini"><button type="button" data-tm="' + i + ':1">+١</button><button type="button" data-tm="' + i + ':5">+٥</button><button type="button" class="secondary" data-tm="' + i + ':-1">−١</button></div></div>').join('') + '</div><p class="px-note">لوحة سريعة للمنافسة بين فريقين في الحلقة. لا تمنح نقاط الطلاب تلقائيًا.</p>';
  }
  return '';
}
function gmStart(mode) {
  pxG.mode = mode;
  if (mode === 'ln') {
    pxG.quiz = { qs: gmMakeLaqab(), i: 0, score: 0, pick: null, again: 'ln', why: 'ألقاب السور' };
    pxG.mode = 'quiz'; renderPoints(); return;
  }
  if (mode === 'wh') {
    pxG.quiz = { qs: gmMakeWho(), i: 0, score: 0, pick: null, again: 'wh', why: 'مَن أنا؟' };
    pxG.mode = 'quiz'; renderPoints(); return;
  }
  if (mode === 'qs') {
    pxG.quiz = { qs: gmMakeStories(), i: 0, score: 0, pick: null, again: 'qs', why: 'قصص القرآن' };
    pxG.mode = 'quiz'; renderPoints(); return;
  }
  if (mode === 'quiz') pxG.quiz = { qs: gmMakeQuiz(), i: 0, score: 0, pick: null };
  if (mode === 'mem') {
    const pool = gmShuffle(ALL_114_SURAHS.filter(x => x[0] > 78 || x[0] === 1 || x[0] === 36 || x[0] === 55 || x[0] === 67)).slice(0, 6);
    const cards = []; pool.forEach(x => { cards.push({ k: x[0], t: x[1] }); cards.push({ k: x[0], t: toArNum(x[0]) }); });
    pxG.mem = { cards: gmShuffle(cards).map(c => Object.assign(c, { up: false, done: false })), moves: 0, first: -1, lock: false };
  }
  if (mode === 'tj' || mode === 'mt') {
    const qs = mode === 'tj' ? gmMakeTaj() : gmMakeMatn((pxG.cfg || {}).mt || 'tuhfa');
    if (!qs.length) { showToast('لا توجد أسئلة متاحة الآن'); pxG.mode = 'hub'; renderPoints(); return; }
    pxG.quiz = { qs, i: 0, score: 0, pick: null, again: mode, why: mode === 'tj' ? 'أحكام التجويد' : 'أكمل المتن' };
    pxG.mode = 'quiz'; renderPoints(); return;
  }
  if (mode === 'vc' || mode === 'vs' || mode === 'vo') { gmStartVerses(mode); return; }
  if (mode === 'ord') {
    const rounds = []; for (let k = 0; k < 5; k++) rounds.push({ items: gmShuffle(gmShuffle(ALL_114_SURAHS).slice(0, 4)) });
    pxG.ord = { rounds, i: 0, score: 0, done: [], bad: null, lock: false };
  }
  if (mode === 'duel') { pxG.duel = { a: '', b: '', sa: 0, sb: 0, n: 0, turn: 0, cur: null, spin: false, phase: 'pick' }; }
  if (mode === 'hl') { pxG.hl = { streak: 0, over: false, show: false, last: '', pair: gmPair() }; }
  if (mode === 'scr') {
    const pool = gmShuffle(ALL_114_SURAHS.filter(x => !x[1].includes(' ') && x[1].length >= 4 && x[1].length <= 7)).slice(0, 5);
    pxG.scr = { words: pool.map(x => { const L = [...x[1]]; let sh = gmShuffle(L), n = 0; while (sh.join('') === x[1] && n++ < 9) sh = gmShuffle(L); return { name: x[1], letters: sh }; }), i: 0, score: 0, built: [], st: '' };
  }
  if (mode === 'team' && !pxG.team) pxG.team = [{ n: 'الفريق الأول', p: 0 }, { n: 'الفريق الثاني', p: 0 }];
  if (mode === 'pick') pxG.pick = { name: '', run: false };
  renderPoints();
}
function gmAnswer(ans) {
  const g = pxG.quiz; if (g.pick != null) return;
  g.pick = ans; if (ans === g.qs[g.i].a) g.score++;
  renderPoints();
  setTimeout(() => { g.i++; g.pick = null; if (pxG.mode === 'quiz') renderPoints(); }, 900);
}
function gmFlip(i) {
  const g = pxG.mem, c = g.cards[i]; if (g.lock || c.up || c.done) return;
  c.up = true;
  if (g.first < 0) { g.first = i; renderPoints(); return; }
  const a = g.cards[g.first]; g.moves++; g.lock = true; renderPoints();
  if (a.k === c.k) { a.done = c.done = true; a.up = c.up = false; g.first = -1; g.lock = false; setTimeout(renderPoints, 350); }
  else setTimeout(() => { a.up = c.up = false; g.first = -1; g.lock = false; if (pxG.mode === 'mem') renderPoints(); }, 800);
}
function gmSpin() {
  const g = pxG.pick, names = [...pxCompute().values()].map(s => s.name); if (!names.length || g.run) return;
  g.run = true; renderPoints();
  const final = names[Math.floor(Math.random() * names.length)];
  let n = 0, total = 16 + Math.floor(Math.random() * 6);
  (function tick() {
    const el = document.getElementById('gmSpin');
    if (n >= total) { g.name = final; g.run = false; if (pxG.mode === 'pick') renderPoints(); return; }
    if (el) el.textContent = names[n % names.length]; n++;
    setTimeout(tick, 60 + n * n * 1.1);
  })();
}
function gmPair() {
  const S = ALL_114_SURAHS; let a, b, n = 0;
  do { a = S[Math.floor(Math.random() * 114)]; b = S[Math.floor(Math.random() * 114)]; n++; } while ((a[2] === b[2] || Math.abs(a[2] - b[2]) < 4) && n < 80);
  return [a, b];
}
function gmOrd(num) {
  const g = pxG.ord, r = g.rounds[g.i]; if (g.lock) return;
  const left = r.items.filter(x => !g.done.includes(x[0])).map(x => x[0]), want = Math.min(...left);
  if (num === want) {
    g.done.push(num);
    if (g.done.length === r.items.length) { g.score++; g.lock = true; renderPoints(); setTimeout(() => { g.i++; g.done = []; g.bad = null; g.lock = false; if (pxG.mode === 'ord') renderPoints(); }, 800); return; }
    renderPoints();
  } else {
    g.bad = num; g.lock = true; renderPoints();
    setTimeout(() => { g.i++; g.done = []; g.bad = null; g.lock = false; if (pxG.mode === 'ord') renderPoints(); }, 1500);
  }
}
function gmHL(i) {
  const g = pxG.hl; if (g.show) return;
  const win = g.pair[i][2] > g.pair[1 - i][2]; g.show = true;
  if (win) g.streak++; else { g.over = true; g.last = ''; }
  if (win && g.streak >= 10) { g.over = true; g.last = 'خلصتها'; }
  renderPoints();
  setTimeout(() => { if (pxG.mode !== 'hl') return; g.show = false; if (!g.over) g.pair = gmPair(); renderPoints(); }, 1700);
}
function gmLet(k) {
  const g = pxG.scr, w = g.words[g.i]; if (g.st || g.built.includes(k)) return;
  g.built.push(k);
  if (g.built.length === w.letters.length) {
    const ok = g.built.map(x => w.letters[x]).join('') === w.name; g.st = ok ? 'ok' : 'no'; if (ok) g.score++;
    renderPoints();
    setTimeout(() => { g.i++; g.built = []; g.st = ''; if (pxG.mode === 'scr') renderPoints(); }, ok ? 800 : 1700); return;
  }
  renderPoints();
}
const GM_STRIP = /[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;
/* ===== نطاق اختبار ألعاب الآيات: جزء / سورة / ربع ===== */
const GM_SCOPE_PFX = 'tibyan_scope_v1_', GM_SCOPE_PREF = 'tibyan_gm_scope';
function gmScope() {
  if (!pxG.scope) { try { pxG.scope = JSON.parse(safeStorageGet(GM_SCOPE_PREF) || 'null'); } catch (e) {} }
  const sc = pxG.scope;
  if (!sc || !['def', 'juz', 'surah', 'rub'].includes(sc.t)) pxG.scope = { t: 'def', juz: 30, surah: 78, rub: 1, from: '', to: '' };
  return pxG.scope;
}
function gmScopeSave() { safeStorageSet(GM_SCOPE_PREF, JSON.stringify(pxG.scope)); }
function gmRubLabel(n) { return toArNum(n) + ' — جزء ' + toArNum(Math.ceil(n / 8)) + ' · حزب ' + toArNum(Math.ceil(n / 4)) + ' (الربع ' + toArNum((n - 1) % 4 + 1) + ')'; }
function gmScopeLabel(sc) {
  if (sc.t === 'juz') return 'الجزء ' + toArNum(sc.juz);
  if (sc.t === 'rub') return 'الربع ' + toArNum(sc.rub) + ' (جزء ' + toArNum(Math.ceil(sc.rub / 8)) + ')';
  if (sc.t === 'surah') { const m = ALL_114_SURAHS.find(x => x[0] === sc.surah); return 'سورة ' + m[1] + (sc.from || sc.to ? ' (آية ' + toArNum(sc.from || 1) + ' إلى ' + toArNum(sc.to || m[2]) + ')' : ''); }
  return '';
}
function gmScopeHtml() {
  const sc = gmScope(), E = escapeHTML;
  let h = '<p class="gm-q">نطاق الاختبار</p><div class="gm-opts">' + [['def', 'قصار السور'], ['juz', 'جزء'], ['surah', 'سورة'], ['rub', 'ربع']].map(([k, l]) => '<button type="button" class="gm-opt' + (sc.t === k ? ' right' : '') + '" data-gsc="' + k + '">' + l + '</button>').join('') + '</div>';
  if (sc.t === 'juz') h += '<select id="gmScN" aria-label="الجزء">' + Array.from({ length: 30 }, (_, i) => '<option value="' + (i + 1) + '"' + (sc.juz === i + 1 ? ' selected' : '') + '>الجزء ' + toArNum(i + 1) + '</option>').join('') + '</select>';
  if (sc.t === 'rub') {
    const jz = Math.ceil(sc.rub / 8);
    h += '<select id="gmRubJuz" aria-label="الجزء">' + Array.from({ length: 30 }, (_, i) => '<option value="' + (i + 1) + '"' + (jz === i + 1 ? ' selected' : '') + '>الجزء ' + toArNum(i + 1) + '</option>').join('') + '</select><div class="gm-rubs">';
    for (let hz = 0; hz < 2; hz++) {
      h += '<div class="gm-rubhd">الحزب ' + toArNum((jz - 1) * 2 + hz + 1) + '</div>';
      for (let q = 0; q < 4; q++) { const n = (jz - 1) * 8 + hz * 4 + q + 1; h += '<button type="button" class="gm-opt gm-rb' + (sc.rub === n ? ' right' : '') + '" data-grub="' + n + '">الربع ' + toArNum(q + 1) + '</button>'; }
    }
    h += '</div>';
  }
  if (sc.t === 'surah') h += '<select id="gmScN" aria-label="السورة">' + ALL_114_SURAHS.map(x => '<option value="' + x[0] + '"' + (sc.surah === x[0] ? ' selected' : '') + '>' + toArNum(x[0]) + '. ' + E(x[1]) + ' (' + toArNum(x[2]) + ' آية)</option>').join('') + '</select>' +
    '<div style="display:flex;gap:8px;margin-top:8px"><input id="gmScFrom" type="number" min="1" inputmode="numeric" placeholder="من آية (اختياري)" value="' + (sc.from || '') + '"><input id="gmScTo" type="number" min="1" inputmode="numeric" placeholder="إلى آية (اختياري)" value="' + (sc.to || '') + '"></div>';
  const note = sc.t === 'def' ? 'آيات من قصار السور (جزء عمّ) والفاتحة.' : sc.t === 'surah' && pxG.pending === 'vs' ? 'تحتاج لعبة «من أي سورة؟» إلى أكثر من سورة، فاختر جزءًا أو ربعًا.' : 'أول مرة تحتاج إلى الإنترنت، وبعدها تعمل بدونه.';
  return h + '<p class="px-note">' + note + '</p>';
}
function gmScopeValid() {
  const sc = gmScope(); if (sc.t !== 'surah') return true;
  const m = ALL_114_SURAHS.find(x => x[0] === sc.surah), f = Number(sc.from) || 0, t = Number(sc.to) || 0;
  if ((f && f > m[2]) || (t && t > m[2])) { showToast('سورة ' + m[1] + ' فيها ' + m[2] + ' آية بس'); return false; }
  if (f && t && f > t) { showToast('«من آية» لازم تكون قبل «إلى آية»'); return false; }
  if (pxG.pending === 'vs') { showToast('«من أي سورة؟» تنفع مع جزء أو ربع أو قصار السور'); return false; }
  return true;
}
function gmCleanVerse(sn, idx, t) {
  t = String(t || '').trim(); if (!t) return '';
  if (idx === 0 && sn === 1) return '';
  if (idx === 0 && t.replace(GM_STRIP, '').startsWith('بسم')) t = t.split(/\s+/).slice(4).join(' ');
  return t;
}
async function gmScopeFetch(kind, n) {
  const key = GM_SCOPE_PFX + kind + n;
  try { const c = JSON.parse(safeStorageGet(key) || 'null'); if (Array.isArray(c) && c.length) return c; } catch (e) {}
  const json = await tbFetchJson('https://api.alquran.cloud/v1/' + kind + '/' + n + '/quran-uthmani', 15000);
  const out = (json && json.data && json.data.ayahs || []).filter(a => a && a.surah && a.surah.number).map(a => ({ sn: a.surah.number, idx: (a.numberInSurah || 1) - 1, text: a.text }));
  if (!out.length) throw new Error('empty');
  safeStorageSet(key, JSON.stringify(out));
  return out;
}
async function gmScopePool(sc) {
  let items = [];
  if (sc.t === 'surah') {
    const arr = await fetchSurahVerses(sc.surah);
    if (arr.some(t => /يتطلب اتصالًا/.test(t))) throw new Error('offline');
    const a = Number(sc.from) || 1, b = Number(sc.to) || arr.length;
    arr.forEach((t, idx) => { if (idx + 1 >= a && idx + 1 <= b) items.push({ sn: sc.surah, idx, text: t }); });
  } else items = await gmScopeFetch(sc.t === 'juz' ? 'juz' : 'hizbQuarter', sc.t === 'juz' ? sc.juz : sc.rub);
  const out = [];
  items.forEach(v => {
    const meta = ALL_114_SURAHS.find(x => x[0] === v.sn), txt = gmCleanVerse(v.sn, v.idx, v.text); if (!meta || !txt) return;
    const words = txt.split(/\s+/); if (words.length >= 3) out.push({ sn: v.sn, name: meta[1], idx: v.idx, text: txt, words });
  });
  return out;
}
async function gmVersePool() {
  const nums = gmShuffle([78,79,80,81,82,83,84,85,86,87,88,89,90,91,92,93,94,95,96,97,98,99,100,101,102,103,104,105,106,107,108,109,110,111]).slice(0, 4).concat([112, 113, 114, 1]);
  const out = [];
  const res = await Promise.all(nums.map(n => fetchSurahVerses(n).catch(() => [])));
  res.forEach((arr, k) => {
    const sn = nums[k], meta = ALL_114_SURAHS.find(x => x[0] === sn);
    (arr || []).forEach((t, idx) => {
      if (!t || /يتطلب اتصالًا/.test(t)) return;
      const plain = t.replace(GM_STRIP, '').trim();
      if (idx === 0 && sn !== 1 && plain.startsWith('بسم')) return;
      if (sn === 1 && idx === 0) return;
      const words = t.trim().split(/\s+/);
      if (words.length >= 3) out.push({ sn, name: meta[1], idx, text: t.trim(), words });
    });
  });
  return out;
}
async function gmStartVerses(mode) {
  pxG.mode = mode; pxG.loading = true; renderPoints();
  let pool = [], err = ''; const sc = gmScope(), scoped = sc.t !== 'def', sl = scoped ? gmScopeLabel(sc) : '';
  try { pool = scoped ? await gmScopePool(sc) : await gmVersePool(); } catch (e) { if (scoped) err = 'تعذّر تحميل ' + sl + '، محتاج إنترنت أول مرة'; }
  pxG.loading = false;
  if (pxG.mode !== mode) return;
  if (!err && scoped && !pool.length) err = 'لا توجد آيات متاحة في ' + sl;
  if (err) { showToast(err); pxG.pending = mode; pxG.mode = 'setup'; renderPoints(); return; }
  if (mode === 'vo') {
    let c0 = pool.filter(v => v.words.length >= 3 && v.words.length <= 7);
    if (scoped && c0.length < 2) c0 = pool.filter(v => v.words.length <= 12);
    const c = gmShuffle(c0).slice(0, 4);
    pxG.vo = { items: c.map(v => { let sh = gmShuffle(v.words), n = 0; while (sh.join(' ') === v.words.join(' ') && n++ < 9) sh = gmShuffle(v.words); return Object.assign({}, v, { shuf: sh }); }), i: 0, score: 0, built: [], st: '', scopeLabel: sl };
  } else if (mode === 'vc') {
    const c = gmShuffle(pool.filter(v => v.words.length >= 4)).slice(0, 5), qs = [];
    c.forEach(v => {
      const ans = v.words[v.words.length - 1], plainA = ans.replace(GM_STRIP, '');
      let others = [...new Set(pool.filter(x => x !== v).map(x => x.words[x.words.length - 1]).filter(w => w.replace(GM_STRIP, '') !== plainA))];
      if (others.length < 3) others = [...new Set(others.concat(pool.flatMap(x => x.words).filter(w => w.replace(GM_STRIP, '') !== plainA && w.replace(GM_STRIP, '').length > 1)))];
      if (others.length < 3) return;
      qs.push({ verse: v.words.slice(0, -1).map(escapeHTML).join(' ') + ' <span class="blank">أأأأ</span>', q: 'اختر الكلمة الناقصة', a: ans, o: gmPickDistinct(others, ans, 4) });
    });
    if (scoped && !qs.length) { showToast('هذا النطاق صغير على «أكمل الآية»، جرّب نطاقًا أكبر'); pxG.pending = mode; pxG.mode = 'setup'; renderPoints(); return; }
    pxG.quiz = { qs, i: 0, score: 0, pick: null, again: 'vc', why: 'أكمل الآية' + (sl ? ' — ' + sl : ''), scopeLabel: sl };
  } else {
    const c = gmShuffle(pool.filter(v => v.words.length >= 3)).slice(0, 5), names = ALL_114_SURAHS.map(x => x[1]), qs = [];
    c.forEach(v => qs.push({ verse: escapeHTML(v.text), q: 'من أي سورة هذه الآية؟', a: v.name, o: gmPickDistinct(names.filter(n => n !== v.name), v.name, 4) }));
    pxG.quiz = { qs, i: 0, score: 0, pick: null, again: 'vs', why: 'من أي سورة' + (sl ? ' — ' + sl : ''), scopeLabel: sl };
  }
  if (mode !== 'vo') pxG.mode = 'quiz';
  renderPoints();
}
function gmVW(k) {
  const g = pxG.vo, it = g.items[g.i]; if (g.st || g.built.includes(k)) return;
  g.built.push(k);
  if (g.built.length === it.shuf.length) {
    const ok = g.built.map(x => it.shuf[x]).join(' ') === it.words.join(' '); g.st = ok ? 'ok' : 'no'; if (ok) g.score++;
    renderPoints();
    setTimeout(() => { g.i++; g.built = []; g.st = ''; if (pxG.mode === 'vo') renderPoints(); }, ok ? 900 : 2600); return;
  }
  renderPoints();
}
function gmAward(why) {
  const stu = pxCompute(), s = stu.get(pxG.stu); if (!s) return;
  const b = pxRead(PX.bonus, []); b.push({ id: pxUid(), name: s.name, p: PX_GAME_PTS, why, date: getTodayISO() }); pxWrite(PX.bonus, b);
  showToast('تمت إضافة ' + PX_GAME_PTS + ' نقاط لـ ' + s.name); pxG.mode = 'hub'; renderPoints();
}

function renderPoints() {
  const root = document.getElementById('pxBody'); if (!root) return;
  renderPostponed();
  if (!document.getElementById('pointsZone')?.classList.contains('active')) return;
  document.querySelectorAll('#pxTabs [data-pv]').forEach(b => b.classList.toggle('active-filter', b.dataset.pv === pxView));
  const stu = pxCompute();
  const claimBar = '<div style="margin:0 0 10px"><button type="button" id="tbClaimPaste" class="secondary" style="width:100%">استلام ملخص طالب (لصق رابط أو كود)</button></div>';
  root.innerHTML = (pxView === 'games' ? '' : claimBar) + (pxView === 'leaders' ? pxLeadersView(stu) : pxView === 'store' ? pxStoreView(stu) : pxView === 'groups' ? pxGroupsView(stu) : pxView === 'games' ? pxGamesView(stu) : pxStudentsView(stu));
}
(function () {
  document.addEventListener('click', e => {
    const t = e.target;
    const pv = t.closest && t.closest('#pxTabs [data-pv]'); if (pv) { pxView = pv.dataset.pv; renderPoints(); return; }
    const pa = t.closest && t.closest('[data-pa]'); if (pa) { pxPostAction(pa.dataset.pa, pa.dataset.id); return; }
    const root = t.closest && t.closest('#pxBody'); if (!root) return;
    const stuCard = t.closest('.px-stu'); if (stuCard) { pxStudentDetail(stuCard.dataset.stu); return; }
    if (t.id === 'pxSaveCfg') {
      const c = pxCfg(), n = id => Math.max(0, Number(document.getElementById(id).value) || 0);
      c.session = n('pxCs'); c.recite = n('pxCr'); c.penalty = n('pxCp'); c.start = document.getElementById('pxCd').value || c.start;
      pxWrite(PX.cfg, { session: c.session, recite: c.recite, penalty: c.penalty, start: c.start }); showToast('تم حفظ الإعدادات'); renderPoints(); return;
    }
    const gb = t.closest('[data-gm]'); if (gb) { gb.dataset.gm === 'hub' ? (gmClearTimer(), pxG.mode = 'hub', renderPoints()) : gmGo(gb.dataset.gm); return; }
    const ds = t.closest('[data-dsel]'); if (ds) { const d = pxG.duel, k = ds.dataset.dsel; if (d.a === k) d.a = ''; else if (d.b === k) d.b = ''; else if (!d.a) d.a = k; else if (!d.b) d.b = k; renderPoints(); return; }
    if (t.id === 'duelStart') { pxG.duel.phase = 'play'; renderPoints(); return; }
    if (t.id === 'duelSpin') { gmDuelSpin(); return; }
    const dr = t.closest('[data-dres]'); if (dr) { gmDuelRes(dr.dataset.dres === '1'); return; }
    const gf = t.closest('[data-gfirst]'); if (gf) { pxG.stu = gf.dataset.gfirst; renderPoints(); return; }
    const gtm = t.closest('[data-gtime]'); if (gtm) { (pxG.cfg = pxG.cfg || {}).t = Number(gtm.dataset.gtime); renderPoints(); return; }
    const gsc = t.closest('[data-gsc]'); if (gsc) { gmScope().t = gsc.dataset.gsc; gmScopeSave(); renderPoints(); return; }
    const grub = t.closest('[data-grub]'); if (grub) { gmScope().rub = Number(grub.dataset.grub); gmScopeSave(); renderPoints(); return; }
    if (t.id === 'gmGoStart') { if (!gmScopeValid()) return; pxG.cfgOk = true; gmGo(pxG.pending); return; }
    const ga = t.closest('[data-ans]'); if (ga) { gmAnswer(ga.dataset.ans); return; }
    const gc = t.closest('[data-card]'); if (gc) { gmFlip(Number(gc.dataset.card)); return; }
    const gw = t.closest('[data-vw]'); if (gw) { gmVW(Number(gw.dataset.vw)); return; }
    if (t.id === 'gmVoUndo') { if (pxG.vo && !pxG.vo.st) { pxG.vo.built.pop(); renderPoints(); } return; }
    const go = t.closest('[data-ord]'); if (go) { gmOrd(Number(go.dataset.ord)); return; }
    const gh = t.closest('[data-hl]'); if (gh) { gmHL(Number(gh.dataset.hl)); return; }
    const gl = t.closest('[data-let]'); if (gl) { gmLet(Number(gl.dataset.let)); return; }
    if (t.id === 'gmScrUndo') { if (pxG.scr && !pxG.scr.st) { pxG.scr.built.pop(); renderPoints(); } return; }
    const gt = t.closest('[data-tm]'); if (gt) { const [i, d] = gt.dataset.tm.split(':').map(Number); pxG.team[i].p += d; renderPoints(); return; }
    if (t.id === 'gmTmReset') { pxG.team.forEach(x => x.p = 0); renderPoints(); return; }
    if (t.id === 'gmSpinBtn') { gmSpin(); return; }
    if (t.id === 'gmAward') { gmAward(t.dataset.why || 'لعبة'); return; }
    if (t.dataset.certname) { window.tbCertificate(t.dataset.certname); return; }
    if (t.dataset.buy) pxBuy(t.dataset.buy);
    else if (t.dataset.gdel) { const g = pxGifts().filter(x => x.id !== t.dataset.gdel); pxWrite(PX.gifts, g); renderPoints(); }
    else if (t.dataset.undo) { pxWrite(PX.spend, pxRead(PX.spend, []).filter(x => x.id !== t.dataset.undo)); showToast('رجع الرصيد'); renderPoints(); }
    else if (t.id === 'pxAddGift') pxAddGiftDialog();
    else if (t.id === 'pxNewGroup') pxGroupDialog();
    else if (t.dataset.gclaim) { const [gid, pk] = [t.dataset.gclaim.split('|')[0], t.dataset.gclaim.slice(t.dataset.gclaim.indexOf('|') + 1)]; const gs = pxRead(PX.groups, []); const g = gs.find(x => x.id === gid); if (g) { (g.claimed = g.claimed || []).push(pk); pxWrite(PX.groups, gs); renderPoints(); } }
    else if (t.dataset.gdelgrp) { pxWrite(PX.groups, pxRead(PX.groups, []).filter(x => x.id !== t.dataset.gdelgrp)); renderPoints(); }
  });
  document.addEventListener('change', e => {
    if (e.target.id === 'pxWeekSel') { pxWeekOff = Number(e.target.value); renderPoints(); }
    else if (e.target.id === 'pxStuSel') { pxStudent = e.target.value; renderPoints(); }
    else if (e.target.id === 'gmStuSel') { pxG.stu = e.target.value; renderPoints(); }
    else if (e.target.id === 'gmRubJuz') { const sc = gmScope(); sc.rub = (Number(e.target.value) - 1) * 8 + (sc.rub - 1) % 8 + 1; gmScopeSave(); renderPoints(); }
    else if (e.target.id === 'gmScN') { const sc = gmScope(); sc[sc.t] = Number(e.target.value) || 1; if (sc.t === 'surah') { sc.from = ''; sc.to = ''; } gmScopeSave(); if (sc.t === 'surah') renderPoints(); }
    else if (e.target.id === 'gmScFrom' || e.target.id === 'gmScTo') { const sc = gmScope(); sc[e.target.id === 'gmScFrom' ? 'from' : 'to'] = Math.max(0, Math.floor(Number(e.target.value) || 0)) || ''; gmScopeSave(); }
  });
  setTimeout(() => { try { renderPostponed(); } catch (e) {} }, 500);
})();

/* ===== المناهج: نور البيان، تحفة الأطفال، الجزرية، آداب ===== */
(function(){
  const KEY='quran_platform_curricula';
  const CU={
    nb:{t:'نور البيان',step:1,cum:0,d:['الحروف الهجائية','الحركات: الفتحة والضمة والكسرة','التنوين','السكون','الشدة','المد بالألف','المد بالياء','المد بالواو','ال الشمسية والقمرية','التاء المربوطة والمفتوحة']},
    nq:{t:'القاعدة النورانية',step:1,cum:3,d:["الحروف الهجائية | ٢٨ حرفًا، نتعلم شكل كل حرف واسمه ومخرجه • ا ب ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل م ن ه و ي", "تركيب الحروف | الحرف يتغيّر شكله حسب موقعه: أول الكلمة أو وسطها أو آخرها • بـ ـبـ ـب • سـ ـسـ ـس • عـ ـعـ ـع", "الحركات القصيرة | الفتحة فوق الحرف، والكسرة تحته، والضمة فوقه كواو صغيرة • بَ بِ بُ • تَ تِ تُ • ثَ ثِ ثُ", "التنوين | نون ساكنة تُنطق في آخر الاسم ولا تُكتب: فتحتان أو كسرتان أو ضمتان • بً بٍ بٌ • تً تٍ تٌ", "حروف المد | الألف بعد الفتحة، والياء الساكنة بعد الكسرة، والواو الساكنة بعد الضمة، ويُمدّ بها الصوت حركتين • بَا بِي بُو • تَا تِي تُو", "السكون | علامة تعني أن الحرف بلا حركة فيُنطق مرتبطًا بما قبله • أَبْ أَتْ إِبْ أُبْ مَنْ", "الشدّة | حرف مكرّر: الأول ساكن والثاني متحرك، يُنطقان معًا بقوة • بَّ تِّ ثُّ • رَبَّ • إِنَّ", "حروف اللين | الواو والياء الساكنتان بعد فتحة، يلين الصوت بهما من غير مدّ طويل • بَوْ بَيْ • خَوْفٌ • بَيْتٌ", "القلقلة | اهتزاز خفيف في صوت الحرف الساكن، وحروفها: ق ط ب ج د • قْ طْ بْ جْ دْ • يَجْعَلُ", "النون الساكنة والتنوين | أربعة أحكام: إظهار عند حروف الحلق، إدغام عند «يرملون»، إقلاب عند الباء، إخفاء عند باقي الحروف • مِنْ هَادٍ • مَنْ يَقُولُ • مِنْ بَعْدِ • مِنْ قَبْلِ"]},
    tuhfa:{t:'تحفة الأطفال',step:2,cum:8,d:["يَقُولُ رَاجِي رَحْمَةِ الْغَفُور … دَوْمًا سُلَيْمَانُ هُوَ الْجَمْزُورِي", "الْحَمْدُ لِلَّهِ مُصَلِّيًا عَلَى … مُحَمَّدٍ وَآلِهِ وَمَنْ تَلَا", "وَبَعْدُ هَذَا النَّظْمُ لِلْمُرِيدِ … فِي النُّونِ وَالتَّنْوِينِ وَالْمُدُودِ", "سَمَّيْتُهُ بِتُحْفَةِ الْأَطْفَالِ … عَنْ شَيْخِنَا الْمِيهِيِّ ذِي الْكَمَالِ", "أَرْجُو بِهِ أَنْ يَنْفَعَ الطُّلَّابَا … وَالْأَجْرَ وَالْقَبُولَ وَالثَّوَابَا", "لِلنُّونِ إِنْ تَسْكُنْ وَلِلتَّنْوِينِ … أَرْبَعُ أَحْكَامٍ فَخُذْ تَبْيِينِي", "فَالْأَوَّلُ الْإِظْهَارُ قَبْلَ أَحْرُفِ … لِلْحَلْقِ سِتٍّ رُتِّبَتْ فَلْتَعْرِفِ", "هَمْزٌ فَهَاءٌ ثُمَّ عَيْنٌ حَاءُ … مُهْمَلَتَانِ ثُمَّ غَيْنٌ خَاءُ", "وَالثَّانِ إِدْغَامٌ بِسِتَّةٍ أَتَتْ … فِي يَرْمَلُونَ عِنْدَهُمْ قَدْ ثَبَتَتْ", "لَكِنَّهَا قِسْمَانِ قِسْمٌ يُدْغَمَا … فِيهِ بِغُنَّةٍ بِيَنْمُو عُلِمَا", "إِلَّا إِذَا كَانَ بِكِلْمَةٍ فَلَا … تُدْغِمْ كَدُنْيَا ثُمَّ صِنْوَانٍ تَلَا", "وَالثَّانِ إِدْغَامٌ بِغَيْرِ غُنَّهْ … فِي اللَّامِ وَالرَّا ثُمَّ كَرِّرَنَّهْ", "وَالثَّالِثُ الْإِقْلَابُ عِنْدَ الْبَاءِ … مِيمًا بِغُنَّةٍ مَعَ الْإِخْفَاءِ", "وَالرَّابِعُ الْإِخْفَاءُ عِنْدَ الْفَاضِلِ … مِنَ الْحُرُوفِ وَاجِبٌ لِلْفَاضِلِ", "فِي خَمْسَةٍ مِنْ بَعْدِ عَشْرٍ رَمْزُهَا … فِي كِلْمِ هَذَا الْبَيْتِ قَدْ ضَمَّنْتُهَا", "صِفْ ذَا ثَنَا كَمْ جَادَ شَخْصٌ قَدْ سَمَا … دُمْ طَيِّبًا زِدْ فِي تُقًى ضَعْ ظَالِمَا", "وَغُنَّ مِيمًا ثُمَّ نُونًا شُدِّدَا … وَسَمِّ كُلًّا حَرْفَ غُنَّةٍ بَدَا", "وَالْمِيمُ إِنْ تَسْكُنْ تَجِي قَبْلَ الْهِجَا … لَا أَلِفٍ لَيِّنَةٍ لِذِي الْحِجَا", "أَحْكَامُهَا ثَلَاثَةٌ لِمَنْ ضَبَطْ … إِخْفَاءٌ ادْغَامٌ وَإِظْهَارٌ فَقَطْ", "فَالْأَوَّلُ الْإِخْفَاءُ عِنْدَ الْبَاءِ … وَسَمِّهِ الشَّفْوِيَّ لِلْقُرَّاءِ", "وَالثَّانِي إِدْغَامٌ بِمِثْلِهَا أَتَى … وَسَمِّ إِدْغَامًا صَغِيرًا يَا فَتَى", "وَالثَّالِثُ الْإِظْهَارُ فِي الْبَقِيَّهْ … مِنْ أَحْرُفٍ وَسَمِّهَا شَفْوِيَّهْ", "وَاحْذَرْ لَدَى وَاوٍ وَفَا أَنْ تَخْتَفِي … لِقُرْبِهَا وَلِاتِّحَادِ فَاعْرِفِ", "لِلَامِ أَلْ حَالَانِ قَبْلَ الْأَحْرُفِ … أُولَاهُمَا إِظْهَارُهَا فَلْتَعْرِفِ", "قَبْلَ ارْبَعٍ مَعْ عَشْرَةٍ خُذْ عِلْمَهُ … مِنْ ابْغِ حَجَّكَ وَخَفْ عَقِيمَهُ", "ثَانِيهِمَا إِدْغَامُهَا فِي أَرْبَعِ … وَعَشْرَةٍ أَيْضًا وَرَمْزُهَا فَعِ", "طِبْ ثُمَّ صِلْ رَحْمًا تَفُزْ ضِفْ ذَا نِعَمْ … دَعْ سُوءَ ظَنٍّ زُرْ شَرِيفًا لِلْكَرَمْ", "وَاللَّامَ الْأُولَى سَمِّهَا قَمَرِيَّهْ … وَاللَّامَ الْأُخْرَى سَمِّهَا شَمْسِيَّهْ", "وَأَظْهِرَنَّ لَامَ فِعْلٍ مُطْلَقَا … فِي نَحْوِ قُلْ نَعَمْ وَقُلْنَا وَالتَقَى", "إِنْ فِي الصِّفَاتِ وَالْمَخَارِجِ اتَّفَقْ … حَرْفَانِ فَالْمِثْلَانِ فِيهِمَا أَحَقّْ", "وَإِنْ يَكُونَا مَخْرَجًا تَقَارَبَا … وَفِي الصِّفَاتِ اخْتَلَفَا يُلَقَّبَا", "مُتَقَارِبَيْنِ أَوْ يَكُونَا اتَّفَقَا … فِي مَخْرَجٍ دُونَ الصِّفَاتِ حُقِّقَا", "بِالْمُتَجَانِسَيْنِ ثُمَّ إِنْ سَكَنْ … أَوَّلُ كُلٍّ فَالصَّغِيرَ سَمِّيَنْ", "أَوْ حُرِّكَ الْحَرْفَانِ فِي كُلٍّ فَقُلْ … كُلٌّ كَبِيرٌ وَافْهَمَنْهُ بِالْمُثُلْ", "وَالْمَدُّ أَصْلِيٌّ وَفَرْعِيٌّ لَهُ … وَسَمِّ أَوَّلًا طَبِيعِيًّا وَهُوْ", "مَا لَا تَوَقُّفٌ لَهُ عَلَى سَبَبْ … وَلَا بِدُونِهِ الْحُرُوفُ تُجْتَلَبْ", "بَلْ أَيُّ حَرْفٍ غَيْرِ هَمْزٍ أَوْ سُكُونْ … جَا بَعْدَ مَدٍّ فَالطَّبِيعِيُّ يَكُونْ", "وَالْآخَرُ الْفَرْعِيُّ مَوْقُوفٌ عَلَى … سَبَبْ كَهَمْزٍ أَوْ سُكُونٍ مُسْجَلَا", "حُرُوفُهُ ثَلَاثَةٌ فَعِيهَا … مِنْ لَفْظِ وَايٍ وَهْيَ فِي نُوحِيهَا", "وَالْكَسْرُ قَبْلَ الْيَا وَقَبْلَ الْوَاوِ ضَمّْ … شَرْطٌ وَفَتْحٌ قَبْلَ أَلِفٍ يُلْتَزَمْ", "وَاللِّينُ مِنْهَا الْيَا وَوَاوٌ سُكِّنَا … إِنِ انْفِتَاحٌ قَبْلَ كُلٍّ أُعْلِنَا", "لِلْمَدِّ أَحْكَامٌ ثَلَاثَةٌ تَدُومْ … وَهْيَ الْوُجُوبُ وَالْجَوَازُ وَاللُّزُومْ", "فَوَاجِبٌ إِنْ جَاءَ هَمْزٌ بَعْدَ مَدّْ … فِي كِلْمَةٍ وَذَا بِمُتَّصِلْ يُعَدّْ", "وَجَائِزٌ مَدٌّ وَقَصْرٌ إِنْ فُصِلْ … كُلٌّ بِكِلْمَةٍ وَهَذَا الْمُنْفَصِلْ", "وَمِثْلُ ذَا إِنْ عَرَضَ السُّكُونُ … وَقْفًا كَتَعْلَمُونَ نَسْتَعِينُ", "أَوْ قُدِّمَ الْهَمْزُ عَلَى الْمَدِّ وَذَا … بَدَلْ كَآمَنُوا وَإِيمَانًا خُذَا", "وَلَازِمٌ إِنِ السُّكُونُ أُصِّلَا … وَصْلًا وَوَقْفًا بَعْدَ مَدٍّ طُوِّلَا", "أَقْسَامُ لَازِمٍ لَدَيْهِمْ أَرْبَعَهْ … وَتِلْكَ كِلْمِيٌّ وَحَرْفِيٌّ مَعَهْ", "كِلَاهُمَا مُخَفَّفٌ مُثَقَّلُ … فَهَذِهِ أَرْبَعَةٌ تُفَصَّلُ", "فَإِنْ بِكِلْمَةٍ سُكُونٌ اجْتَمَعْ … مَعْ حَرْفِ مَدٍّ فَهْوَ كِلْمِيٌّ وَقَعْ", "أَوْ فِي ثُلَاثِيِّ الْحُرُوفِ وُجِدَا … وَالْمَدُّ وَسْطُهُ فَحَرْفِيٌّ بَدَا", "كِلَاهُمَا مُثَقَّلٌ إِنْ أُدْغِمَا … مُخَفَّفٌ كُلٌّ إِذَا لَمْ يُدْغَمَا", "وَاللَّازِمُ الْحَرْفِيُّ أَوَّلَ السُّوَرْ … وُجُودُهُ وَفِي ثَمَانٍ انْحَصَرْ", "يَجْمَعُهَا حُرُوفُ كَمْ عَسَلْ نَقَصْ … وَعَيْنُ ذُو وَجْهَيْنِ وَالطُّولُ أَخَصّْ", "وَمَا سِوَى الْحَرْفِ الثُّلَاثِيْ لَا أَلِفْ … فَمَدُّهُ مَدًّا طَبِيعِيًّا أُلِفْ", "وَذَاكَ أَيْضًا فِي فَوَاتِحِ السُّوَرْ … فِي لَفْظِ حَيٍّ طَاهِرٍ قَدِ انْحَصَرْ", "وَيَجْمَعُ الْفَوَاتِحَ الْأَرْبَعْ عَشَرْ … صِلْهُ سُحَيْرًا مَنْ قَطَعْكَ ذَا اشْتَهَرْ", "وَتَمَّ ذَا النَّظْمُ بِحَمْدِ اللهِ … عَلَى تَمَامِهِ بِلَا تَنَاهِي", "أَبْيَاتُهُ نَدٌّ بَدَا لِذِي النُّهَى … تَارِيخُهَا بُشْرَى لِمَنْ يُتْقِنُهَا", "ثُمَّ الصَّلَاةُ وَالسَّلَامُ أَبَدَا … عَلَى خِتَامِ الْأَنْبِيَاءِ أَحْمَدَا", "وَالْآلِ وَالصَّحْبِ وَكُلِّ تَابِعِ … وَكُلِّ قَارِئٍ وَكُلِّ سَامِعِ"]},
    jaz:{t:'الجزرية',step:2,cum:8,d:["يَقُولُ رَاجِي عَفْوِ رَبٍّ سَامِعِ … مُحَمَّدُ بْنُ الْجَزَرِيِّ الشَّافِعِي", "الْحَمْدُ لِلَّهِ وَصَلَّى اللهُ … عَلَى نَبِيِّهِ وَمُصْطَفَاهُ", "مُحَمَّدٍ وَآلِهِ وَصَحْبِهِ … وَمُقْرِئِ الْقُرْآنِ مَعْ مُحِبِّهِ", "وَبَعْدُ إِنَّ هَذِهِ مُقَدِّمَهْ … فِيمَا عَلَى قَارِئِهِ أَنْ يَعْلَمَهْ", "إِذْ وَاجِبٌ عَلَيْهِمُ مُحَتَّمُ … قَبْلَ الشُّرُوعِ أَوَّلًا أَنْ يَعْلَمُوا", "مَخَارِجَ الْحُرُوفِ وَالصِّفَاتِ … لِيَلْفِظُوا بِأَفْصَحِ اللُّغَاتِ", "مُحَرِّرِي التَّجْوِيدِ وَالْمَوَاقِفِ … وَمَا الَّذِي رُسِمَ فِي الْمَصَاحِفِ", "مِنْ كُلِّ مَقْطُوعٍ وَمَوْصُولٍ بِهَا … وَتَاءِ أُنْثَى لَمْ تَكُنْ تُكْتَبْ بِهَا", "مَخَارِجُ الْحُرُوفِ سَبْعَةَ عَشَرْ … عَلَى الَّذِي يَخْتَارُهُ مَنِ اخْتَبَرْ | باب مخارج الحروف", "فَأَلِفُ الْجَوْفِ وَأُخْتَاهَا وَهِي … حُرُوفُ مَدٍّ لِلْهَوَاءِ تَنْتَهِي", "ثُمَّ لِأَقْصَى الْحَلْقِ هَمْزٌ هَاءُ … ثُمَّ لِوَسْطِهِ فَعَيْنٌ حَاءُ", "أَدْنَاهُ غَيْنٌ خَاؤُهَا وَالْقَافُ … أَقْصَى اللِّسَانِ فَوْقُ ثُمَّ الْكَافُ", "أَسْفَلُ وَالْوَسْطُ فَجِيمُ الشِّينُ يَا … وَالضَّادُ مِنْ حَافَتِهِ إِذْ وَلِيَا", "الْأَضْرَاسَ مِنْ أَيْسَرَ أَوْ يُمْنَاهَا … وَاللَّامُ أَدْنَاهَا لِمُنْتَهَاهَا", "وَالنُّونُ مِنْ طَرَفِهِ تَحْتُ اجْعَلُوا … وَالرَّا يُدَانِيهِ لِظَهْرٍ أَدْخَلُ", "وَالطَّاءُ وَالدَّالُ وَتَا مِنْهُ وَمِنْ … عُلْيَا الثَّنَايَا وَالصَّفِيرُ مُسْتَكِنْ", "مِنْهُ وَمِنْ فَوْقِ الثَّنَايَا السُّفْلَى … وَالظَّاءُ وَالذَّالُ وَثَا لِلْعُلْيَا", "مِنْ طَرَفَيْهِمَا وَمِنْ بَطْنِ الشَّفَهْ … فَالْفَا مَعَ اطْرَافِ الثَّنَايَا الْمُشْرِفَهْ", "لِلشَّفَتَيْنِ الْوَاوُ بَاءٌ مِيمُ … وَغُنَّةٌ مَخْرَجُهَا الْخَيْشُومُ", "صِفَاتُهَا جَهْرٌ وَرِخْوٌ مُسْتَفِلْ … مُنْفَتِحٌ مُصْمَتَةٌ وَالضِّدَّ قُلْ | باب الصفات", "مَهْمُوسُهَا فَحَثَّهُ شَخْصٌ سَكَتْ … شَدِيدُهَا لَفْظُ أَجِدْ قَطٍ بَكَتْ", "وَبَيْنَ رِخْوٍ وَالشَّدِيدِ لِنْ عُمَرْ … وَسَبْعُ عُلْوٍ خُصَّ ضَغْطٍ قِظْ حَصَرْ", "وَصَادُ ضَادٌ طَاءُ ظَاءٌ مُطْبَقَهْ … وَفِرَّ مِنْ لُبٍّ الْحُرُوفُ الْمُذْلَقَهْ", "صَفِيرُهَا صَادٌ وَزَايٌ سِينُ … قَلْقَلَةٌ قُطْبُ جَدٍّ وَاللِّينُ", "وَاوٌ وَيَاءٌ سُكِّنَا وَانْفَتَحَا … قَبْلَهُمَا وَالانْحِرَافُ صُحِّحَا", "فِي اللَّامِ وَالرَّا وَبِتَكْرِيرٍ جُعِلْ … وَلِلتَّفَشِّي الشِّينُ ضَادًا اسْتَطِلْ", "وَالْأَخْذُ بِالتَّجْوِيدِ حَتْمٌ لَازِمُ … مَنْ لَمْ يُجَوِّدِ الْقُرْآنَ آثِمُ | باب التجويد", "لِأَنَّهُ بِهِ الْإِلَهُ أَنْزَلَا … وَهَكَذَا مِنْهُ إِلَيْنَا وَصَلَا", "وَهُوَ أَيْضًا حِلْيَةُ التِّلَاوَهْ … وَزِينَةُ الْأَدَاءِ وَالْقِرَاءَهْ", "وَهُوَ إِعْطَاءُ الْحُرُوفِ حَقَّهَا … مِنْ صِفَةٍ لَهَا وَمُسْتَحَقَّهَا", "وَرَدُّ كُلِّ وَاحِدٍ لِأَصْلِهِ … وَاللَّفْظُ فِي نَظِيرِهِ كَمِثْلِهِ", "مُكَمَّلًا مِنْ غَيْرِ مَا تَكَلُّفِ … بِاللُّطْفِ فِي النُّطْقِ بِلَا تَعَسُّفِ", "وَلَيْسَ بَيْنَهُ وَبَيْنَ تَرْكِهِ … إِلَّا رِيَاضَةُ امْرِئٍ بِفَكِّهِ", "فَرَقِّقَنْ مُسْتَفِلًا مِنْ أَحْرُفِ … وَحَاذِرَنْ تَفْخِيمَ لَفْظِ الْأَلِفِ | باب الترقيق وبعض التنبيهات", "كَهَمْزِ الْحَمْدُ أَعُوذُ إِهْدِنَا … اللهُ ثُمَّ لَامِ لِلَّهِ لَنَا", "وَلْيَتَلَطَّفْ وَعَلَى اللهِ وَلَا الضْ … وَالْمِيمِ مِنْ مَخْمَصَةٍ وَمِنْ مَرَضْ", "وَبَاءِ بَرْقٍ بَاطِلٍ بِهِمْ بِذِي … وَاحْرِصْ عَلَى الشِّدَّةِ وَالْجَهْرِ الَّذِي", "فِيهَا وَفِي الْجِيمِ كَحُبِّ الصَّبْرِ … رَبْوَةٍ اجْتُثَّتْ وَحَجِّ الْفَجْرِ", "وَبَيِّنَنْ مُقَلْقَلًا إِنْ سَكَنَا … وَإِنْ يَكُنْ فِي الْوَقْفِ كَانَ أَبْيَنَا", "وَحَاءَ حَصْحَصَ أَحَطْتُ الْحَقُّ … وَسِينَ مُسْتَقِيمٍ يَسْطُو يَسْقُوا", "وَرَقِّقِ الرَّاءَ إِذَا مَا كُسِرَتْ … كَذَاكَ بَعْدَ الْكَسْرِ حَيْثُ سَكَنَتْ | باب الراءات", "إِنْ لَمْ تَكُنْ مِنْ قَبْلِ حَرْفِ اسْتِعْلَا … أَوْ كَانَتِ الْكَسْرَةُ لَيْسَتْ أَصْلَا", "وَالْخُلْفُ فِي فِرْقٍ لِكَسْرٍ يُوجَدُ … وَأَخْفِ تَكْرِيرًا إِذَا تُشَدَّدُ", "وَفَخِّمِ اللَّامَ مِنِ اسْمِ اللهِ … عَنْ فَتْحٍ أَوْ ضَمٍّ كَعَبْدُ اللهِ | باب اللامات", "وَحَرْفَ الِاسْتِعْلَاءِ فَخِّمْ وَاخْصُصَا … الْإِطْبَاقَ أَقْوَى نَحْوَ قَالَ وَالْعَصَا", "وَبَيِّنِ الْإِطْبَاقَ مِنْ أَحَطْتُ مَعْ … بَسَطْتَ وَالْخُلْفُ بِنَخْلُقْكُمْ وَقَعْ", "وَاحْرِصْ عَلَى السُّكُونِ فِي جَعَلْنَا … أَنْعَمْتَ وَالْمَغْضُوبِ مَعْ ضَلَلْنَا", "وَخَلِّصِ انْفِتَاحَ مَحْذُورًا عَسَى … خَوْفَ اشْتِبَاهِهِ بِمَحْظُورًا عَصَى", "وَرَاعِ شِدَّةً بِكَافٍ وَبِتَا … كَشِرْكِكُمْ وَتَتَوَفَّى فِتْنَتَا", "وَأَوَّلَيْ مِثْلٍ وَجِنْسٍ إِنْ سَكَنْ … أَدْغِمْ كَقُلْ رَبِّ وَبَلْ لَا وَأَبِنْ | باب الإدغام والإظهار", "فِي يَوْمِ مَعْ قَالُوا وَهُمْ وَقُلْ نَعَمْ … سَبِّحْهُ لَا تُزِغْ قُلُوبَ فَالْتَقَمْ", "وَالضَّادَ بِاسْتِطَالَةٍ وَمَخْرَجِ … مَيِّزْ مِنَ الظَّاءِ وَكُلُّهَا تَجِي | باب الضاد والظاء", "فِي الظَّعْنِ ظِلُّ الظُّهْرِ عُظْمِ الْحِفْظِ … أَيْقِظْ وَأَنْظِرْ عَظْمَ ظَهْرِ اللَّفْظِ", "ظَاهِرْ لَظَى شُوَاظُ كَظْمِ ظَلَمَا … أُغْلُظْ ظَلَامَ ظُفُرٍ انْتَظِرْ ظَمَا", "أَظْفَرَ ظَنًّا كَيْفَ جَا وَعْظٍ سِوَى … عِضِينَ ظَلَّ النَّحْلِ زُخْرُفٍ سَوَا", "وَظَلْتَ ظَلْتُمْ وَبِرُومٍ ظَلُّوا … كَالْحِجْرِ ظَلَّتْ شُعَرَا نَظَلُّ", "يَظْلَلْنَ مَحْظُورًا مَعَ الْمُحْتَظِرِ … وَكُنْتَ فَظًّا وَجَمِيعِ النَّظَرِ", "إِلَّا بِوَيْلٍ هَلْ وَأُولَى نَاضِرَهْ … وَالْغَيْظِ لَا الرَّعْدِ وَهُودٍ قَاصِرَهْ", "وَالْحَظُّ لَا الْحَضُّ عَلَى الطَّعَامِ … وَفِي ظَنِينٍ الْخِلَافُ سَامِي", "وَإِنْ تَلَاقَيَا الْبَيَانُ لَازِمُ … أَنْقَضَ ظَهْرَكَ يَعَضُّ الظَّالِمُ", "وَاضْطُرَّ مَعْ وَعَظْتَ مَعْ أَفَضْتُمُ … وَصِفْ هَا جِبَاهُهُمْ عَلَيْهِمُ", "وَأَظْهِرِ الْغُنَّةَ مِنْ نُونٍ وَمِنْ … مِيمٍ إِذَا مَا شُدِّدَا وَأَخْفِيَنْ | باب الميم والنون المشددتين والميم الساكنة", "الْمِيمَ إِنْ تَسْكُنْ بِغُنَّةٍ لَدَى … بَاءٍ عَلَى الْمُخْتَارِ مِنْ أَهْلِ الْأَدَا", "وَأَظْهِرَنْهَا عِنْدَ بَاقِي الْأَحْرُفِ … وَاحْذَرْ لَدَى وَاوٍ وَفَا أَنْ تَخْتَفِي", "وَحُكْمُ تَنْوِينٍ وَنُونٍ يُلْفَى … إِظْهَارٌ ادْغَامٌ وَقَلْبٌ اخْفَا | باب حكم النون الساكنة والتنوين", "فَعِنْدَ حَرْفِ الْحَلْقِ أَظْهِرْ وَادَّغِمْ … فِي اللَّامِ وَالرَّا لَا بِغُنَّةٍ لَزِمْ", "وَأَدْغِمَنْ بِغُنَّةٍ فِي يُومِنُ … إِلَّا بِكِلْمَةٍ كَدُنْيَا عَنْوَنُوا", "وَالْقَلْبُ عِنْدَ الْبَا بِغُنَّةٍ كَذَا … لِإِخْفَا لَدَى بَاقِي الْحُرُوفِ أُخِذَا", "وَالْمَدُّ لَازِمٌ وَوَاجِبٌ أَتَى … وَجَائِزٌ وَهْوَ وَقَصْرٌ ثَبَتَا | باب المد والقصر", "فَلَازِمٌ إِنْ جَاءَ بَعْدَ حَرْفِ مَدّْ … سَاكِنُ حَالَيْنِ وَبِالطُّولِ يُمَدّْ", "وَوَاجِبٌ إِنْ جَاءَ قَبْلَ هَمْزَةِ … مُتَّصِلًا إِنْ جُمِعَا بِكِلْمَةِ", "وَجَائِزٌ إِذَا أَتَى مُنْفَصِلَا … أَوْ عَرَضَ السُّكُونُ وَقْفًا مُسْجَلَا", "وَبَعْدَ تَجْوِيدِكَ لِلْحُرُوفِ … لَابُدَّ مِنْ مَعْرِفَةِ الْوُقُوفِ | باب معرفة الوقف", "وَالِابْتِدَا وَهْيَ تُقْسَمُ إِذَنْ … ثَلَاثَةٌ تَامٌ وَكَافٍ وَحَسَنْ", "وَهْيَ لِمَا تَمَّ فَإِنْ لَمْ يُوجَدِ … تَعَلُّقٌ أَوْ كَانَ مَعْنًى فَابْتَدِي", "فَالتَّامُ فَالْكَافِي وَلَفْظًا فَامْنَعَنْ … إِلَّا رُؤُوسَ الْآيِ جَوِّزْ فَالْحَسَنْ", "وَغَيْرُ مَا تَمَّ قَبِيحٌ وَلَهُ … يُوقَفُ مُضْطَرًّا وَيُبْدَا قَبْلَهُ", "وَلَيْسَ فِي الْقُرْآنِ مِنْ وَقْفٍ وَجَبْ … وَلَا حَرَامٍ غَيْرَ مَا لَهُ سَبَبْ", "وَاعْرِفْ لِمَقْطُوعٍ وَمَوْصُولٍ وَتَا … فِي مُصْحَفِ الْإِمَامِ فِيمَا قَدْ أَتَى | باب معرفة المقطوع والموصول", "فَاقْطَعْ بِعَشْرِ كَلِمَاتٍ أَنْ لَا … مَعْ مَلْجَأٍ وَلَا إِلَهَ إِلَّا", "وَتَعْبُدُوا يَاسِينَ ثَانِي هُودَ لَا … يُشْرِكْنَ تُشْرِكْ يَدْخُلَنْ تَعْلُوا عَلَى", "أَنْ لَا يَقُولُوا لَا أَقُولَ إِنْ مَا … بِالرَّعْدِ وَالْمَفْتُوحَ صِلْ وَعَنْ مَا", "نُهُوا اقْطَعُوا مِنْ مَا بِرُومٍ وَالنِّسَا … خُلْفُ الْمُنَافِقِينَ أَمْ مَنْ أَسَّسَا", "فُصِّلَتِ النِّسَا وَذَبْحِ حَيْثُ مَا … وَأَنْ لَمْ الْمَفْتُوحَ كَسْرُ إِنَّ مَا", "الْأَنْعَامَ وَالْمَفْتُوحَ يَدْعُونَ مَعَا … وَخُلْفُ الْأَنْفَالِ وَنَحْلٍ وَقَعَا", "وَكُلِّ مَا سَأَلْتُمُوهُ وَاخْتُلِفْ … رُدُّوا كَذَا قُلْ بِئْسَمَا وَالْوَصْلَ صِفْ", "خَلَفْتُمُونِي وَاشْتَرَوْا فِي مَا اقْطَعَا … أُوحِيَ أَفَضْتُمْ اشْتَهَتْ يَبْلُوا مَعَا", "ثَانِي فَعَلْنَ وَقَعَتْ رُومٍ كِلَا … تَنْزِيلِ شُعَرَا وَغَيْرِ ذِي صِلَا", "فَأَيْنَمَا كَالنَّحْلِ صِلْ وَمُخْتَلِفْ … فِي الظُّلَّةِ الْأَحْزَابِ وَالنِّسَا وُصِفْ", "وَصِلْ فَإِلَّمْ هُودَ أَلَّنْ نَجْعَلَا … نَجْمَعَ كَيْلَا تَحْزَنُوا تَأْسَوْا عَلَى", "حَجٌّ عَلَيْكَ حَرَجٌ وَقَطْعُهُمْ … عَنْ مَنْ يَشَاءُ مَنْ تَوَلَّى يَوْمَ هُمْ", "وَمَالِ هَذَا وَالَّذِينَ هَؤُلَا … تَ حِينَ فِي الْإِمَامِ صِلْ وَوُهِّلَا", "وَوَزَنُوهُمْ وَكَالُوهُمْ صِلْ … كَذَا مِنَ الْ وَهَا وَيَا لَا تَفْصِلِ", "وَرَحْمَتُ الزُّخْرُفِ بِالتَّا زَبَرَهْ … الْأَعْرَافِ رُومٍ هُودُ كَافِ الْبَقَرَهْ | باب التاءات", "نِعْمَتُهَا ثَلَاثُ نَحْلٍ ابْرَهَمْ … مَعًا أَخِيرَاتٍ عُقُودُ الثَّانِ هَمْ", "لُقْمَانُ ثُمَّ فَاطِرٌ كَالطُّورِ … عِمْرَانُ لَعْنَتْ بِهَا وَالنُّورِ", "وَامْرَأَتُ يُوسُفَ عِمْرَانَ الْقَصَصْ … تَحْرِيمُ مَعْصِيَتْ بِقَدْ سَمِعْ يُخَصّْ", "شَجَرَتَ الدُّخَانِ سُنَّتْ فَاطِرِ … كُلًّا وَالْأَنْفَالِ وَحَرْفَ غَافِرِ", "قُرَّتُ عَيْنٍ جَنَّتُ فِي وَقَعَتْ … فِطْرَتْ بَقِيَّتْ وَابْنَتْ وَكَلِمَتْ", "أَوْسَطَ الْأَعْرَافِ وَكُلَّ مَا اخْتُلِفْ … جَمْعًا وَفَرْدًا فِيهِ بِالتَّاءِ عُرِفْ", "وَابْدَأْ بِهَمْزِ الْوَصْلِ مِنْ فِعْلٍ بِضَمّْ … إِنْ كَانَ ثَالِثٌ مِنَ الْفِعْلِ يُضَمّْ | باب همزة الوصل", "وَاكْسِرْهُ حَالَ الْكَسْرِ وَالْفَتْحِ وَفِي … الْأَسْمَاءِ غَيْرِ اللَّامِ كَسْرُهَا وَفِي", "ابْنِ مَعَ ابْنَتِ امْرِئٍ وَاثْنَيْنِ … وَامْرَأَةٍ وَاسْمٍ مَعَ اثْنَتَيْنِ", "وَحَاذِرِ الْوَقْفَ بِكُلِّ الْحَرَكَهْ … إِلَّا إِذَا رُمْتَ فَبَعْضُ حَرَكَهْ", "إِلَّا بِفَتْحٍ أَوْ بِنَصْبٍ وَأَشِمّْ … إِشَارَةً بِالضَّمِّ فِي رَفْعٍ وَضَمّْ", "وَقَدْ تَقَضَّى نَظْمِيَ الْمُقَدِّمَهْ … مِنِّي لِقَارِئِ الْقُرْآنِ تَقْدِمَهْ", "وَالْحَمْدُ لِلَّهِ لَهَا خِتَامُ … ثُمَّ الصَّلَاةُ بَعْدُ وَالسَّلَامُ", "عَلَى النَّبِيِّ الْمُصْطَفَى وَآلِهِ … وَصَحْبِهِ وَتَابِعِي مِنْوَالِهِ", "أَبْيَاتُهَا قَافٌ وَزَايٌ فِي الْعَدَدْ … مَنْ يُتْقِنِ التَّجْوِيدَ يَظْفَرْ بِالرَّشَدْ"]},
    adab:{t:'آداب',step:1,cum:0,d:["آداب السلام | نقول «السلام عليكم ورحمة الله وبركاته» • يسلّم الصغير على الكبير، والمار على القاعد، والقليل على الكثير (البخاري) • نرد السلام بأحسن منه أو بمثله • نُفشي السلام بين الناس (مسلم) • نسلّم بصوت مسموع ووجه مبتسم", "آداب الطعام والشراب | نغسل أيدينا قبل الأكل • نقول «بسم الله»، وإن نسينا نقول «بسم الله أوله وآخره» • نأكل بيميننا ومما يلينا (متفق عليه) • لا نعيب الطعام، ولا نملأ البطن (الترمذي) • نشرب بيميننا ولا نتنفس داخل الإناء • بعد الأكل: «الحمد لله الذي أطعمني هذا ورزقنيه من غير حول مني ولا قوة»", "دخول البيت والخروج منه | نسلّم على أهل البيت عند الدخول • عند الدخول: «بسم الله ولجنا وبسم الله خرجنا وعلى الله ربنا توكلنا» • عند الخروج: «بسم الله توكلت على الله، ولا حول ولا قوة إلا بالله» • نستأذن الوالدين قبل الخروج ونخبرهم أين نذهب • نرتّب أحذيتنا في مكانها", "آداب النوم والاستيقاظ | نتوضأ قبل النوم وننام مبكرين • ننام على الشق الأيمن (متفق عليه) • نقول: «باسمك اللهم أموت وأحيا» (البخاري) • نقرأ آية الكرسي وأذكار النوم • عند الاستيقاظ: «الحمد لله الذي أحيانا بعد ما أماتنا وإليه النشور» (البخاري)", "آداب المسجد | نأتي المسجد بسكينة ووقار وطهارة وثياب نظيفة • ندخل بالرجل اليمنى ونقول «اللهم افتح لي أبواب رحمتك»، ونخرج باليسرى ونقول «اللهم إني أسألك من فضلك» (مسلم) • نصلي ركعتين قبل أن نجلس (متفق عليه) • لا نرفع أصواتنا ولا نلعب ولا نجري • لا نأتي المسجد برائحة كريهة (متفق عليه) • نحافظ على نظافته ونسدّ فُرَج الصف", "آداب الاستئذان | نطرق الباب أو نضغط الجرس برفق • نقول «السلام عليكم، أأدخل؟» • نستأذن ثلاثًا، فإن أُذن لنا دخلنا وإلا رجعنا (متفق عليه) • نقف بجانب الباب ولا ننظر داخل البيت (متفق عليه) • نستأذن على والدينا قبل دخول غرفتهما في أوقات الراحة (النور ٥٨)", "بر الوالدين | نطيعهما في غير معصية الله • لا نقول لهما «أف» ولا نرفع أصواتنا عليهما (الإسراء ٢٣) • نخدمهما ونشكرهما ونُدخل السرور عليهما • ندعو لهما: ﴿رَبِّ ارْحَمْهُمَا كَمَا رَبَّيَانِي صَغِيرًا﴾ • للأم حق عظيم: «أمك ثم أمك ثم أمك ثم أبوك» (متفق عليه)", "آداب الكلام | نقول خيرًا أو نصمت (متفق عليه) • نصدق ولا نكذب • نسمع حتى ينتهي المتكلم ولا نقاطعه • لا نسب ولا نغتاب ولا نسخر من أحد • نخفض أصواتنا ونتكلم بلطف", "آداب قضاء الحاجة | ندخل بالرجل اليسرى ونقول «اللهم إني أعوذ بك من الخبث والخبائث» (متفق عليه) • نخرج بالرجل اليمنى ونقول «غفرانك» (أبو داود والترمذي) • لا نمسّ الأذى بيميننا (متفق عليه) • نغسل أيدينا بالماء والصابون بعدها • نحافظ على نظافة المكان", "آداب العطاس والتثاؤب | نغطي الفم عند العطاس ونقول «الحمد لله» • يقول السامع: «يرحمك الله» • يرد العاطس: «يهديكم الله ويصلح بالكم» (البخاري) • نحاول رد التثاؤب ونضع اليد على الفم (مسلم)", "آداب الطريق | نغض أبصارنا ونكف الأذى ونرد السلام (متفق عليه) • إماطة الأذى عن الطريق صدقة (متفق عليه) • نمشي بهدوء ولا نرفع أصواتنا • نلتزم قواعد المرور ونعبر من أماكن العبور • نعين الضعيف والكبير", "آداب المجلس | نسلّم على أهله ونجلس حيث ينتهي بنا المجلس (أبو داود والترمذي) • لا نقيم أحدًا من مكانه لنجلس فيه (متفق عليه) • نفسح لمن يأتي: ﴿تَفَسَّحُوا فِي الْمَجَالِسِ فَافْسَحُوا﴾ • لا نفرّق بين اثنين إلا بإذنهما (أبو داود والترمذي) • نُحسن الاستماع ولا نتحدث عن غائب بسوء", "آداب اللباس | نبدأ باليمين عند اللبس وباليسار عند الخلع (متفق عليه) • نلبس ثيابًا نظيفة ساترة • لا نسرف ولا نتكبر بلباسنا • نحافظ على نظافة ثيابنا وأحذيتنا", "حق الجار | نحسن إلى جيراننا ونكرمهم • «ما زال جبريل يوصيني بالجار حتى ظننت أنه سيورّثه» (متفق عليه) • لا نؤذيهم بالصوت العالي أو برمي القمامة • نتفقدهم ونُهاديهم • نعودهم إذا مرضوا ونحفظ أسرارهم", "آداب طلب العلم | نحترم معلمنا وننصت له • لا نقاطعه ونرفع أيدينا إذا أردنا السؤال • نأتي مبكرين ومعنا أدواتنا • لا نسخر من زملائنا ونتعاون معهم • نعمل بما تعلمناه ونُخلص النية لله", "آداب زيارة المريض | نزور المريض ونتخير الوقت المناسب (مسلم) • نخفف الزيارة ولا نرفع أصواتنا • ندعو له: «لا بأس، طهور إن شاء الله» (البخاري) • نسأله عن حاله برفق ونُدخل عليه الفرح"]}
  };
  window.TB_CU=CU;
  const empty=()=>({lists:{},pos:{},log:[]});
  let st;
  function ld(){ try{st=JSON.parse(safeStorageGet(KEY)||'')||empty();}catch(e){st=empty();} st.lists=st.lists||{};st.pos=st.pos||{};st.log=st.log||[]; }
  ld();
  let cur='nb', stu='', view='study';
  const fmt=x=>{const a=x.split(' | '), rest=a.slice(1).join(' | ');return '<b>'+escapeHTML(a[0])+'</b>'+(a.length>1?'<br><span style="font-size:.9em;line-height:1.9">'+(rest.includes(' • ')?rest.split(' • ').map(t=>'• '+escapeHTML(t)).join('<br>'):escapeHTML(rest))+'</span>':'');};
  const save=()=>safeStorageSet(KEY,JSON.stringify(st));
  const items=k=>(st.lists[k]&&st.lists[k].length?st.lists[k]:CU[k].d);
  const E=escapeHTML;
  function render(){
    ld();
    const tabs=document.getElementById('cuTabs'), sel=document.getElementById('cuStudent'), body=document.getElementById('cuBody');
    if(!tabs)return;
    tabs.innerHTML=Object.keys(CU).map(k=>'<button type="button" class="'+(k===cur?'':'secondary')+'" data-cu="'+k+'">'+CU[k].t+'</button>').join('');
    const hdC=new Set(readHiddenRosterNames()),names=allStudentNames().filter(n=>!hdC.has(studentKey(n)));
    if(!names.includes(stu))stu=names[0]||'';
    sel.innerHTML=names.map(n=>'<option'+(n===stu?' selected':'')+'>'+E(n)+'</option>').join('');
    const c=CU[cur], L=items(cur);
    if(!stu){body.innerHTML='<p>أضف طالبًا أولًا.</p>';return;}
    const pk=cur+'|'+stu, p=st.pos[pk]||0;
    let h='<div style="display:flex;gap:8px;margin-bottom:8px"><button type="button" class="'+(view==='study'?'':'secondary')+'" data-v="study" style="flex:1">الحصة</button><button type="button" class="'+(view==='read'?'':'secondary')+'" data-v="read" style="flex:1">📖 قراءة الكتاب</button></div>';
    h+='<p>'+E(stu)+' وصل: <b>'+Math.min(p,L.length)+'</b> من '+L.length+'</p>';
    if(view==='read'&&L.length){
      h+='<p style="font-size:.85em">اضغط على أي سطر لتبدأ '+E(stu)+' منه.</p><div class="mushaf-page" dir="rtl">'+L.map((x,i)=>'<div data-line="'+i+'" style="padding:8px 10px;border-radius:10px;margin:4px 0;line-height:2;'+(i>=p&&i<p+c.step?'background:var(--accent-soft);':'')+(i<p?'opacity:.55;':'')+'">'+(i<p?'✓ ':'')+fmt(x)+'</div>').join('')+'</div>';
      body.innerHTML=h;return;
    }
    if(!L.length){h+='<p>ألصق نص '+c.t+' تحت، كل بيت أو درس في سطر.</p>';}
    else if(p>=L.length){h+='<p>أتمّ '+c.t+' بحمد الله</p>';}
    else{
      const nw=L.slice(p,p+c.step);
      h+='<div style="background:var(--surface-2);border-radius:14px;padding:12px;margin:8px 0"><b>الجديد</b><br>'+nw.map(fmt).join('<br>')+'</div>';
      if(c.cum&&p>0){const rv=L.slice(Math.max(0,p-c.cum),p);h+='<div style="background:var(--surface-2);border-radius:14px;padding:12px;margin:8px 0"><b>مراجعة تراكمية (آخر '+rv.length+')</b><br>'+rv.map(x=>E(x.split(' | ')[0])).join('<br>')+'</div>';}
      h+='<input id="cuNote" placeholder="ملاحظة (اختياري)" style="width:100%;margin:6px 0"><div style="display:flex;gap:8px"><button type="button" data-do="ok" style="flex:1">متقن، التالي</button><button type="button" class="secondary" data-do="re" style="flex:1">محتاج إعادة</button></div>';
    }
    const mine=st.log.filter(x=>x.s===stu&&x.c===cur);
    h+='<p style="margin-top:12px;font-size:.9em">تقرير: متقن '+mine.filter(x=>x.r==='ok').length+' | إعادة '+mine.filter(x=>x.r==='re').length+'</p>';
    h+='<details style="margin-top:8px"><summary>إضافة / تعديل نص الكتاب</summary><p style="font-size:.85em">سطر لكل بيت أو درس. للدرس بشرح: العنوان | الشرح. أو اختر ملف نص (.txt).</p><input type="file" id="cuFile" accept=".txt,text/plain"><textarea id="cuText" rows="8" style="width:100%">'+E(L.join('\n'))+'</textarea><button type="button" class="secondary" data-do="saveText">حفظ النص</button></details>';
    body.innerHTML=h;
  }
  document.addEventListener('click',async e=>{
    const z=document.getElementById('curriculaZone'); if(!z||!z.contains(e.target))return;
    ld();
    const vb=e.target.closest('[data-v]'); if(vb){view=vb.dataset.v;render();return;}
    const ln=e.target.closest('[data-line]'); if(ln){if(await tbConfirm('تبدأ '+stu+' من هنا؟','ابدأ')){st.pos[cur+'|'+stu]=+ln.dataset.line;save();view='study';render();}return;}
    const t=e.target.closest('[data-cu]'); if(t){cur=t.dataset.cu;render();return;}
    const b=e.target.closest('[data-do]'); if(!b)return;
    const L=items(cur), pk=cur+'|'+stu, p=st.pos[pk]||0, a=b.dataset.do;
    if(a==='saveText'){st.lists[cur]=document.getElementById('cuText').value.split('\n').map(x=>x.trim()).filter(Boolean);save();render();return;}
    st.log.push({c:cur,s:stu,i:p,r:a,n:(document.getElementById('cuNote')||{}).value||'',d:getTodayISO()});
    if(a==='ok')st.pos[pk]=Math.min(L.length,p+CU[cur].step);
    save();render();
  });
  document.addEventListener('change',e=>{if(e.target.id!=='cuFile'||!e.target.files[0])return;const r=new FileReader();r.onload=()=>{document.getElementById('cuText').value=String(r.result).replace(/\r/g,'');};r.readAsText(e.target.files[0],'utf-8');});
  document.getElementById('cuStudent')?.addEventListener('change',e=>{stu=e.target.value;render();});
  document.querySelector('.seg-tab[data-tab="curriculaZone"]')?.addEventListener('click',render);
  document.querySelector('[data-go="curriculaZone"]')?.addEventListener('click',()=>setTimeout(render,50));
  window.cuReportHtml=function(name){const r=Object.keys(CU).map(k=>{const L=items(k),p=st.pos[k+'|'+name],lg=st.log.filter(x=>x.s===name&&x.c===k);if(p==null&&!lg.length)return '';return '<div>'+CU[k].t+'<b>'+(p||0)+'/'+L.length+'</b> <small>إعادة '+lg.filter(x=>x.r==='re').length+'</small></div>';}).join('');return r?'<h3>المناهج</h3><div class="box">'+r+'</div>':'';};
})();

/* ===== إعداد الألعاب: اللاعب الأول والتايمر ===== */
const GM_SETUP = ['quiz', 'vc', 'vs', 'vo', 'hl', 'tj', 'mt', 'ln', 'wh', 'qs'];
let gmTm = { key: '', id: 0 };
function gmGo(m) {
  if (GM_SETUP.includes(m) && !pxG.cfgOk) { pxG.pending = m; pxG.mode = 'setup'; renderPoints(); return; }
  pxG.cfgOk = false; gmStart(m);
}
function gmClearTimer() { clearInterval(gmTm.id); gmTm = { key: '', id: 0 }; }
function gmTick() {
  const t = pxG.cfg && pxG.cfg.t; let key = '';
  if (t && pxG.mode === 'quiz' && pxG.quiz && pxG.quiz.i < pxG.quiz.qs.length && pxG.quiz.pick == null) key = 'q' + pxG.quiz.i + pxG.quiz.qs.length + pxG.quiz.score;
  if (t && pxG.mode === 'hl' && pxG.hl && !pxG.hl.over && !pxG.hl.show) key = 'h' + pxG.hl.streak + pxG.hl.pair[0][0] + pxG.hl.pair[1][0];
  if (!key) { gmClearTimer(); return; }
  const q = document.querySelector('#pointsZone .gm-q'); if (!q) return;
  if (!document.getElementById('gmTimerBar')) q.insertAdjacentHTML('beforebegin', '<div class="px-bar" style="margin:6px 0"><i id="gmTimerBar" style="width:100%"></i></div>');
  if (gmTm.key === key) return;
  gmClearTimer(); gmTm.key = key; const end = Date.now() + t * 1000;
  gmTm.id = setInterval(() => {
    if (!document.getElementById('pointsZone')?.classList.contains('active')) { gmClearTimer(); return; }
    const left = end - Date.now(), b = document.getElementById('gmTimerBar');
    if (b) b.style.width = Math.max(0, left / (t * 1000) * 100) + '%';
    if (left > 0) { const sec = Math.ceil(left / 1000); if (sec <= 3 && gmTm.lastTick !== sec) { gmTm.lastTick = sec; gmSnd('tick'); } return; }
    gmClearTimer(); showToast('انتهى الوقت'); gmSnd('end');
    if (pxG.mode === 'quiz') gmAnswer('__timeout__');
    else if (pxG.mode === 'hl') { const g = pxG.hl; gmHL(g.pair[0][2] > g.pair[1][2] ? 1 : 0); }
  }, 200);
}
(function () { const _rp = renderPoints; renderPoints = function () { _rp.apply(this, arguments); gmTick(); }; })();

/* ===== v106: أصوات الألعاب (مولَّدة بـ WebAudio، بدون ملفات وتعمل أوفلاين) ===== */
const GMS = { key: 'tibyan_game_sound_off', ctx: null };
function gmSoundOn() { return safeStorageGet(GMS.key) !== '1'; }
function gmAC() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    if (!GMS.ctx) GMS.ctx = new AC();
    if (GMS.ctx.state === 'suspended') GMS.ctx.resume();
    return GMS.ctx;
  } catch (e) { return null; }
}
function gmTone(c, f, t0, dur, type, vol) {
  const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + t0;
  o.type = type || 'sine'; o.frequency.value = f; o.connect(g); g.connect(c.destination);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.start(t); o.stop(t + dur + 0.03);
}
function gmClap(c, t0, n) {
  const len = Math.floor(c.sampleRate * 0.05), buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
  for (let k = 0; k < n; k++) {
    const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter();
    s.buffer = buf; f.type = 'bandpass'; f.frequency.value = 1800 + Math.random() * 1500; g.gain.value = 0.22;
    s.connect(f); f.connect(g); g.connect(c.destination);
    s.start(c.currentTime + t0 + Math.random() * 1.1);
  }
}
function gmSnd(kind) {
  if (!gmSoundOn() || (typeof sndMode === 'function' && sndMode() === 'off')) return;
  const c = gmAC(); if (!c) return;
  try {
    if (kind === 'tick') gmTone(c, 1000, 0, 0.07, 'square', 0.07);
    else if (kind === 'end') { gmTone(c, 330, 0, 0.18, 'sawtooth', 0.15); gmTone(c, 247, 0.2, 0.4, 'sawtooth', 0.15); }
    else if (kind === 'win') {
      [523, 659, 784, 1047].forEach((f, i) => gmTone(c, f, i * 0.13, 0.24, 'triangle', 0.22));
      [784, 1047, 1319].forEach(f => gmTone(c, f, 0.55, 0.9, 'sine', 0.11));
      gmTone(c, 1568, 0.6, 0.5, 'triangle', 0.14);
      gmClap(c, 0.5, 14);
    }
  } catch (e) {}
}
/* صوت الفوز: مرة واحدة لكل شاشة نتيجة فيها زر منح النقاط */
(function () {
  const _rp = renderPoints, seen = new WeakSet();
  renderPoints = function () {
    _rp.apply(this, arguments);
    try {
      if (!document.getElementById('pointsZone')?.classList.contains('active')) return;
      if (!document.getElementById('gmAward')) return;
      const o = pxG[pxG.mode];
      if (o && typeof o === 'object' && !seen.has(o)) { seen.add(o); gmSnd('win'); }
    } catch (e) {}
  };
})();

/* ===== v106: أسئلة التجويد والمتون ===== */
const TJ_QN = 'ما حكم النون الساكنة هنا؟', TJ_QT = 'ما حكم التنوين في الكلمة الأولى؟';
const TJ_POOL = {
  n: ['إظهار حلقي', 'إدغام بغنة', 'إدغام بغير غنة', 'إقلاب', 'إخفاء حقيقي', 'إظهار مطلق'],
  m: ['إخفاء شفوي', 'إدغام شفوي (مثلين صغير)', 'إظهار شفوي'],
  d: ['مد طبيعي', 'مد متصل', 'مد منفصل', 'مد لازم', 'مد عارض للسكون'],
  l: ['لام شمسية (تُدغم)', 'لام قمرية (تُظهر)'],
  q: ['قلقلة صغرى', 'قلقلة كبرى', 'إدغام', 'إخفاء'],
  g: ['غنة بمقدار حركتين', 'إقلاب', 'قلقلة', 'إخفاء شفوي']
};
const TJ_Q = { m: 'ما حكم الميم الساكنة هنا؟', d: 'ما نوع المد هنا؟', l: 'ما نوع اللام في أول الكلمة؟' };
const TJ_ITEMS = [
  ['n', 'مِنْ بَعْدِ', 'إقلاب', TJ_QN], ['n', 'سَمِيعٌ بَصِيرٌ', 'إقلاب', TJ_QT], ['n', 'أَنْبِئْهُمْ', 'إقلاب', TJ_QN],
  ['n', 'مَنْ آمَنَ', 'إظهار حلقي', TJ_QN], ['n', 'عَلِيمٌ حَكِيمٌ', 'إظهار حلقي', TJ_QT], ['n', 'عَذَابٌ أَلِيمٌ', 'إظهار حلقي', TJ_QT],
  ['n', 'أَنْعَمْتَ', 'إظهار حلقي', TJ_QN], ['n', 'مَنْ هَاجَرَ', 'إظهار حلقي', TJ_QN],
  ['n', 'مَنْ يَقُولُ', 'إدغام بغنة', TJ_QN], ['n', 'مِنْ وَالٍ', 'إدغام بغنة', TJ_QN], ['n', 'خَيْرًا يَرَهُ', 'إدغام بغنة', TJ_QT], ['n', 'يَوْمَئِذٍ نَاعِمَةٌ', 'إدغام بغنة', TJ_QT],
  ['n', 'مِنْ رَبِّهِمْ', 'إدغام بغير غنة', TJ_QN], ['n', 'مِنْ رَبِّكُمْ', 'إدغام بغير غنة', TJ_QN], ['n', 'هُدًى لِلْمُتَّقِينَ', 'إدغام بغير غنة', TJ_QT], ['n', 'غَفُورٌ رَحِيمٌ', 'إدغام بغير غنة', TJ_QT],
  ['n', 'مِنْ تَحْتِهَا', 'إخفاء حقيقي', TJ_QN], ['n', 'مِنْ قَبْلِ', 'إخفاء حقيقي', TJ_QN], ['n', 'جَنَّاتٍ تَجْرِي', 'إخفاء حقيقي', TJ_QT], ['n', 'قَوْلًا سَدِيدًا', 'إخفاء حقيقي', TJ_QT],
  ['n', 'دُنْيَا', 'إظهار مطلق', TJ_QN], ['n', 'صِنْوَانٌ', 'إظهار مطلق', TJ_QN],
  ['m', 'هُمْ بِالْآخِرَةِ', 'إخفاء شفوي'], ['m', 'تَرْمِيهِمْ بِحِجَارَةٍ', 'إخفاء شفوي'],
  ['m', 'لَهُمْ مَا', 'إدغام شفوي (مثلين صغير)'], ['m', 'وَهُمْ مِنْ', 'إدغام شفوي (مثلين صغير)'],
  ['m', 'هُمْ فِيهَا', 'إظهار شفوي'], ['m', 'عَلَيْهِمْ وَلَا', 'إظهار شفوي'],
  ['d', 'جَاءَ', 'مد متصل'], ['d', 'السَّمَاءِ', 'مد متصل'],
  ['d', 'بِمَا أُنْزِلَ', 'مد منفصل'], ['d', 'إِنَّا أَعْطَيْنَاكَ', 'مد منفصل'], ['d', 'يَا أَيُّهَا', 'مد منفصل'],
  ['d', 'الضَّالِّينَ', 'مد لازم'], ['d', 'الْحَاقَّةُ', 'مد لازم'], ['d', 'الطَّامَّةُ', 'مد لازم'],
  ['d', 'قَالَ', 'مد طبيعي'], ['d', 'يَقُولُ', 'مد طبيعي'],
  ['d', 'نَسْتَعِينُ', 'مد عارض للسكون', 'ما نوع المد في الكلمة عند الوقف عليها؟'], ['d', 'الرَّحِيمِ', 'مد عارض للسكون', 'ما نوع المد في الكلمة عند الوقف عليها؟'],
  ['l', 'الشَّمْسُ', 'لام شمسية (تُدغم)'], ['l', 'النَّاسِ', 'لام شمسية (تُدغم)'], ['l', 'الصَّمَدُ', 'لام شمسية (تُدغم)'], ['l', 'اللَّيْلِ', 'لام شمسية (تُدغم)'],
  ['l', 'الْقَمَرُ', 'لام قمرية (تُظهر)'], ['l', 'الْكِتَابُ', 'لام قمرية (تُظهر)'], ['l', 'الْفَلَقِ', 'لام قمرية (تُظهر)'], ['l', 'الْحَمْدُ', 'لام قمرية (تُظهر)'],
  ['q', 'يَدْخُلُونَ', 'قلقلة صغرى', 'ما حكم الدال الساكنة في هذه الكلمة؟'], ['q', 'يَقْطَعُونَ', 'قلقلة صغرى', 'ما حكم القاف الساكنة في هذه الكلمة؟'],
  ['q', 'أَحَدٌ', 'قلقلة كبرى', 'ما حكم الدال عند الوقف على هذه الكلمة؟'], ['q', 'الْفَلَقِ', 'قلقلة كبرى', 'ما حكم القاف عند الوقف على هذه الكلمة؟'],
  ['g', 'إِنَّ', 'غنة بمقدار حركتين', 'ما حكم النون المشددة هنا؟'], ['g', 'ثُمَّ', 'غنة بمقدار حركتين', 'ما حكم الميم المشددة هنا؟']
];
const TJ_DEFS = [
  { q: 'ما حروف الإظهار الحلقي؟', a: 'ء ه ع ح غ خ', w: ['ي ن م و', 'ل ر', 'ب'] },
  { q: 'ما حروف الإدغام بغنة (يَنْمُو)؟', a: 'ي ن م و', w: ['ل ر', 'ء ه ع ح غ خ', 'ب'] },
  { q: 'ما حرفا الإدغام بغير غنة؟', a: 'ل ر', w: ['ي ن م و', 'ء ه ع ح غ خ', 'ب م'] },
  { q: 'عند أي حرف تُقلب النون الساكنة أو التنوين ميمًا؟', a: 'الباء', w: ['الميم', 'الراء', 'اللام'] },
  { q: 'كم حرفًا للإخفاء الحقيقي؟', a: '١٥ حرفًا', w: ['٦ أحرف', '٤ أحرف', '١٠ أحرف'] },
  { q: 'كم حكمًا للنون الساكنة والتنوين؟', a: 'أربعة أحكام', w: ['ثلاثة أحكام', 'خمسة أحكام', 'حكمان'] },
  { q: 'كم حكمًا للميم الساكنة؟', a: 'ثلاثة أحكام', w: ['أربعة أحكام', 'حكمان', 'خمسة أحكام'] },
  { q: 'ما مقدار المد الطبيعي؟', a: 'حركتان', w: ['٤ حركات', '٦ حركات', 'حركة واحدة'] },
  { q: 'ما مقدار المد اللازم؟', a: '٦ حركات', w: ['حركتان', '٣ حركات', '٤ حركات'] },
  { q: 'ما سبب المد المتصل؟', a: 'همزة بعد حرف المد في كلمة واحدة', w: ['همزة بعد حرف المد في كلمة تالية', 'سكون أصلي بعد حرف المد', 'سكون عارض بسبب الوقف'] },
  { q: 'ما سبب المد المنفصل؟', a: 'همزة في أول الكلمة التالية بعد حرف المد', w: ['همزة بعد حرف المد في نفس الكلمة', 'سكون أصلي بعد حرف المد', 'سكون عارض بسبب الوقف'] },
  { q: 'ما حروف المد الثلاثة؟', a: 'ا و ي', w: ['ء ه ع', 'ب م ف', 'ق ط ب'] },
  { q: 'ما حروف القلقلة؟', a: 'ق ط ب ج د', w: ['ي ن م و', 'ي ر م ل و ن', 'ء ه ع ح غ خ'] },
  { q: 'متى يكون الإدغام الشفوي (مثلين صغير)؟', a: 'ميم ساكنة بعدها ميم', w: ['ميم ساكنة بعدها باء', 'نون ساكنة بعدها باء', 'ميم ساكنة بعدها فاء'] },
  { q: 'متى يكون الإخفاء الشفوي؟', a: 'ميم ساكنة بعدها باء', w: ['ميم ساكنة بعدها ميم', 'ميم ساكنة بعدها فاء', 'نون ساكنة بعدها باء'] },
  { q: 'ما هي الغنة؟', a: 'صوت لذيذ يخرج من الخيشوم', w: ['صوت يخرج من الحلق', 'إطالة حرف المد', 'تشديد الحرف'] },
  { q: 'ما معنى الإقلاب؟', a: 'قلب النون الساكنة أو التنوين ميمًا عند الباء مع غنة وإخفاء', w: ['إدخال النون في الحرف بعدها', 'النطق بالنون من مخرجها بلا غنة', 'إخفاء النون بلا قلب'] },
  { q: 'ما معنى الإدغام؟', a: 'إدخال حرف ساكن في حرف متحرك فيصيران حرفًا مشددًا', w: ['النطق بالحرف من مخرجه بلا تغيير', 'قلب الحرف إلى حرف آخر', 'إطالة صوت الحرف'] }
];
function gmMakeTaj() {
  const w = gmShuffle(TJ_ITEMS), pick = [], cats = new Set();
  w.forEach(x => { if (pick.length < 3 && !cats.has(x[0])) { pick.push(x); cats.add(x[0]); } });
  const qs = pick.map(x => ({ verse: escapeHTML(x[1]), q: x[3] || TJ_Q[x[0]], a: x[2], o: gmPickDistinct(TJ_POOL[x[0]], x[2], 4) }));
  gmShuffle(TJ_DEFS).slice(0, 2).forEach(d => qs.push({ q: d.q, a: d.a, o: gmShuffle([d.a].concat(d.w)) }));
  return gmShuffle(qs);
}
/* أكمل المتن: من نص التحفة والجزرية الموجود في المناهج (النص المراجَع) */
function gmMakeMatn(src) {
  const CU = window.TB_CU; if (!CU) return [];
  const pool = [];
  const add = (key, name, skipFirst, skipLines) => (CU[key] ? CU[key].d : []).forEach((ln, i) => {
    if (i < skipFirst || (skipLines && skipLines.includes(i + 1))) return;
    const p = String(ln).split(/\s*…\s*/); if (p.length !== 2) return;
    const b = p[1].trim().split(/\s+/); if (b.length < 2) return;
    const last = b[b.length - 1], plain = last.replace(GM_STRIP, '');
    if (plain.length < 3) return;
    pool.push({ name, a: p[0].trim(), head: b.slice(0, -1).join(' '), last, plain });
  });
  if (src !== 'jaz') add('tuhfa', 'تحفة الأطفال', 5, null);
  if (src !== 'tuhfa') add('jaz', 'الجزرية', 3, [61, 68, 84, 86, 91, 98]); /* أبيات الجزرية المطلوب مراجعتها بصريًا مستبعدة */
  const qs = [];
  gmShuffle(pool).forEach(x => {
    if (qs.length >= 5) return;
    const same = pool.filter(y => y.plain !== x.plain), tail = x.plain.slice(-1), seen = new Set([x.plain]), opts = [];
    gmShuffle(same.filter(y => y.plain.slice(-1) === tail)).concat(gmShuffle(same)).forEach(y => {
      if (opts.length < 3 && !seen.has(y.plain)) { seen.add(y.plain); opts.push(y.last); }
    });
    if (opts.length < 3) return;
    qs.push({ verse: escapeHTML(x.a) + ' … ' + escapeHTML(x.head) + ' <span class="blank">أأأأ</span>', q: 'أكمل المتن (' + x.name + ')', a: x.last, o: gmShuffle([x.last].concat(opts)) });
  });
  return qs;
}
/* واجهة: اختيار المتن في شاشة الإعداد + زر كتم الصوت في الشاشة الرئيسية */
(function () {
  const _pg = pxGamesView;
  pxGamesView = function () {
    let h = _pg.apply(this, arguments);
    if (pxG.mode === 'setup' && pxG.pending === 'mt') {
      const s = (pxG.cfg || {}).mt || 'tuhfa';
      const b = (k, t) => '<button type="button" class="gm-opt' + (s === k ? ' right' : '') + '" data-gmt="' + k + '">' + t + '</button>';
      h = h.replace('<button type="button" id="gmGoStart">', '<p class="gm-q">المتن</p><div class="gm-opts">' + b('tuhfa', 'تحفة الأطفال') + b('jaz', 'الجزرية') + b('both', 'الاثنان') + '</div><button type="button" id="gmGoStart">');
    }
    if (pxG.mode === 'hub') h += '<button type="button" class="secondary" id="gmSndTgl" style="margin-top:10px">' + (gmSoundOn() ? '🔊 الصوت: شغّال' : '🔇 الصوت: مكتوم') + '</button>';
    return h;
  };
  document.addEventListener('click', e => {
    const t = e.target; if (!t.closest || !t.closest('#pxBody')) return;
    const g = t.closest('[data-gmt]');
    if (g) { pxG.cfg = pxG.cfg || { t: 10 }; pxG.cfg.mt = g.dataset.gmt; renderPoints(); return; }
    if (t.closest('#gmSndTgl')) { safeStorageSet(GMS.key, gmSoundOn() ? '1' : '0'); if (gmSoundOn()) gmSnd('tick'); renderPoints(); }
  });
})();


/* ===== v147: ألعاب بالصور للصغار (صور جاهزة من رموز الجهاز + رسم بسيط، تعمل بدون إنترنت) ===== */
(function () {
  const ANI = [['🐱', 'قطة'], ['🐶', 'كلب'], ['🐴', 'حصان'], ['🐄', 'بقرة'], ['🐑', 'خروف'], ['🐘', 'فيل'], ['🦁', 'أسد'], ['🐒', 'قرد'], ['🐔', 'دجاجة'], ['🐟', 'سمكة'], ['🐪', 'جمل'], ['🐇', 'أرنب'], ['🐢', 'سلحفاة'], ['🐝', 'نحلة'], ['🐻', 'دب'], ['🐸', 'ضفدع']];
  const FRU = [['🍎', 'تفاحة'], ['🍌', 'موزة'], ['🍇', 'عنب'], ['🍉', 'بطيخ'], ['🍊', 'برتقالة'], ['🍓', 'فراولة'], ['🍋', 'ليمونة'], ['🍅', 'طماطم'], ['🥕', 'جزرة'], ['🌽', 'ذرة'], ['🍐', 'كمثرى'], ['🍒', 'كرز']];
  const VEH = [['🚗', 'سيارة'], ['🚌', 'حافلة'], ['✈️', 'طائرة'], ['🚲', 'دراجة'], ['🚂', 'قطار'], ['🚢', 'سفينة'], ['🚁', 'مروحية']];
  const COL = [['أحمر', '#e53935'], ['أزرق', '#1e88e5'], ['أخضر', '#43a047'], ['أصفر', '#fdd835'], ['برتقالي', '#fb8c00'], ['بنفسجي', '#8e24aa'], ['وردي', '#ec407a'], ['بني', '#6d4c41'], ['أسود', '#212121'], ['أبيض', '#ffffff']];
  const WHY = { pn: 'ما اسم الصورة؟', pc: 'ما اللون؟', pk: 'كم عددها؟', po: 'أيهما مختلف؟', memp: 'ذاكرة الصور' };
  const big = (s, em) => '<span style="font-size:' + (em || 3.4) + 'em;line-height:1.3">' + s + '</span>';
  const pick = (a, n) => gmShuffle(a).slice(0, n);
  const gmTop = () => { const b = document.getElementById('pxBody'); if (b && b.scrollIntoView) b.scrollIntoView({ block: 'start' }); };
  const ICO = {
    pn: '<svg viewBox="0 0 24 24"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="2.8"/></svg>',
    pc: '<svg viewBox="0 0 24 24"><path d="M12 3.5S6 10 6 14a6 6 0 0 0 12 0c0-4-6-10.5-6-10.5z"/></svg>',
    pk: '<svg viewBox="0 0 24 24"><path d="M7 7v11M7 7 4.5 9.5M14 9.5a2.6 2.6 0 1 1 4.6 1.7L14 17.5h5"/></svg>',
    po: '<svg viewBox="0 0 24 24"><circle cx="7" cy="8" r="2.6"/><circle cx="17" cy="8" r="2.6"/><rect x="9.4" y="13.5" width="5.2" height="5.2" rx="1"/></svg>',
    memp: gmIcons.mem
  };

  function mkName() {
    const all = ANI.concat(FRU, VEH), names = all.map(x => x[1]);
    return pick(all, 5).map(it => ({ q: 'ما اسم هذه الصورة؟', verse: big(it[0]), a: it[1], o: gmPickDistinct(names, it[1], 3) }));
  }
  function mkColor() {
    const names = COL.map(x => x[0]);
    return pick(COL, 5).map(c => ({ q: 'ما لون هذه الدائرة؟', verse: '<span style="display:inline-block;width:78px;height:78px;border-radius:50%;background:' + c[1] + ';border:3px solid rgba(0,0,0,.3)"></span>', a: c[0], o: gmPickDistinct(names, c[0], 3) }));
  }
  const rows = (s, n) => { const r = []; for (let i = 0; i < n; i += 4) r.push(s.repeat(Math.min(4, n - i))); return r.join('<br>'); };
  function mkCount() {
    const things = ['🍎', '⭐', '🎈', '🐟', '🌸', '🚗'], nums = [1, 2, 3, 4, 5, 6, 7, 8].map(toArNum);
    return pick([1, 2, 3, 4, 5, 6, 7, 8], 5).map(n => ({ q: 'كم عدد الصور؟', verse: big(rows(things[Math.floor(Math.random() * things.length)], n), 2.3), a: toArNum(n), o: gmPickDistinct(nums, toArNum(n), 3) }));
  }
  function mkOdd() {
    const cats = [ANI, FRU, VEH], qs = [];
    for (let i = 0; i < 5; i++) {
      const c = gmShuffle(cats), three = pick(c[0], 3).map(x => x[0]), odd = pick(c[1], 1)[0][0];
      qs.push({ q: 'أيّ صورة تختلف عن الباقي؟', a: odd, o: gmShuffle(three.concat(odd)) });
    }
    return qs;
  }

  const _gs = gmStart;
  gmStart = function (m) {
    if (!WHY[m]) return _gs.apply(this, arguments);
    if (m === 'memp') {
      const cards = []; pick(ANI.concat(FRU, VEH), 4).forEach((x, i) => { cards.push({ k: i, t: x[0] }); cards.push({ k: i, t: x[0] }); });
      pxG.mem = { cards: gmShuffle(cards).map(c => Object.assign(c, { up: false, done: false })), moves: 0, first: -1, lock: false, pic: true };
      pxG.mode = 'mem'; renderPoints(); gmTop(); return;
    }
    const mk = { pn: mkName, pc: mkColor, pk: mkCount, po: mkOdd }[m];
    pxG.quiz = { qs: mk(), i: 0, score: 0, pick: null, again: m, why: WHY[m], pic: true, big: m === 'po' || m === 'pk' };
    pxG.mode = 'quiz'; renderPoints(); gmTop();
  };

  /* بدون عدّاد وقت في ألعاب الصور: الصغار لا يُستعجلون */
  const _gt = gmTick;
  gmTick = function () {
    if (pxG.mode === 'quiz' && pxG.quiz && pxG.quiz.pic) { gmClearTimer(); return; }
    return _gt.apply(this, arguments);
  };

  const _pv = pxGamesView;
  pxGamesView = function () {
    let h = _pv.apply(this, arguments);
    if (pxG.mode === 'hub') {
      const tile = (k, t, s, w) => '<button type="button" class="gm-tile' + (w ? ' wide' : '') + '" data-gm="' + k + '">' + ICO[k] + '<b>' + t + '</b><span>' + s + '</span></button>';
      h = h.replace('<div class="px-lbl" style="grid-column:1/-1;margin:0">ألعاب أخرى</div>',
        '<div class="px-lbl" style="grid-column:1/-1;margin:0">ألعاب بالصور</div>' +
        tile('pn', 'ما اسم الصورة؟', 'حيوانات وفواكه ومركبات') + tile('pc', 'ما اللون؟', 'اختر اسم اللون') +
        tile('pk', 'كم عددها؟', 'عُدّ الصور واختر الرقم') + tile('po', 'أيهما مختلف؟', 'اختر الصورة التي لا تشبه الباقي') +
        tile('memp', 'ذاكرة الصور', 'اقلب البطاقتين وابحث عن الزوج المتطابق', true) +
        '<div class="px-lbl" style="grid-column:1/-1;margin:0">ألعاب أخرى</div>');
    } else if (pxG.mode === 'quiz' && pxG.quiz && pxG.quiz.pic) {
      h = h.replace(/gm-opt ar/g, 'gm-opt').replace('class="gm-opts"', 'class="gm-opts pic3"');
      if (pxG.quiz.big) h = h.replace(/class="gm-opt(?!s)/g, 'class="gm-opt pic');
    } else if (pxG.mode === 'mem' && pxG.mem && pxG.mem.pic) {
      h = h.replace('class="gm-mem"', 'class="gm-mem pic4"').replace(/class="gm-card/g, 'class="gm-card pic')
        .replace('data-gm="mem"', 'data-gm="memp"').replace('data-why="لعبة الذاكرة"', 'data-why="ذاكرة الصور"')
        .replace('اقلب ورقتين: اسم سورة ورقمها لازم يتطابقوا.', 'اقلب بطاقتين: لازم تتطابق الصورتان.');
    }
    return h;
  };
})();

/* ===== v155: ثلاث ألعاب جديدة — من الحرف للصورة، أخلاق وآداب بالصور، أكمل النمط ===== */
(function () {
  const W = { 'أ': [['🦁', 'أسد'], ['🐇', 'أرنب']], 'ب': [['🦆', 'بطة'], ['🐄', 'بقرة'], ['🍉', 'بطيخ']], 'ت': [['🍎', 'تفاحة'], ['🐊', 'تمساح']], 'ث': [['🦊', 'ثعلب'], ['🐂', 'ثور']], 'ج': [['🐪', 'جمل'], ['🥕', 'جزرة']], 'ح': [['🐴', 'حصان'], ['🐋', 'حوت']], 'خ': [['🐑', 'خروف'], ['🥒', 'خيار']], 'د': [['🐻', 'دب'], ['🐔', 'دجاجة']], 'ذ': [['🌽', 'ذرة']], 'ز': [['🦒', 'زرافة'], ['🌸', 'زهرة']], 'س': [['🐟', 'سمكة'], ['🚗', 'سيارة'], ['🚢', 'سفينة']], 'ش': [['☀️', 'شمس']], 'ض': [['🐸', 'ضفدع']], 'ط': [['✈️', 'طائرة']], 'ع': [['🍇', 'عنب'], ['🐦', 'عصفور']], 'ف': [['🐘', 'فيل'], ['🦋', 'فراشة']], 'ق': [['🐱', 'قطة'], ['🐒', 'قرد'], ['🚂', 'قطار']], 'ك': [['🐶', 'كلب']], 'ل': [['🍋', 'ليمونة']], 'م': [['🍌', 'موزة']], 'ن': [['🐝', 'نحلة'], ['⭐', 'نجمة']], 'ه': [['🌙', 'هلال']] };
  const ADAB = [
    ['🏠', 'دخلتَ بيتك، ماذا تفعل؟', 'أقول: السلام عليكم', ['أدخل دون أن أكلّم أحدًا', 'أدخل وأنا غاضب']],
    ['🍽️', 'تريد أن تأكل، ماذا تقول أولًا؟', 'بسم الله', ['لا أقول شيئًا', 'أبدأ بسرعة وأنا واقف']],
    ['🥛', 'انتهيتَ من الطعام، ماذا تقول؟', 'الحمد لله', ['أترك الأطباق وأذهب', 'أقول: لم يعجبني']],
    ['🤕', 'سقط زميلك أمامك، ماذا تفعل؟', 'أساعده على القيام', ['أضحك عليه', 'أتركه وأمضي']],
    ['🗑️', 'رأيتَ ورقة على أرض الحلقة', 'ألتقطها وأضعها في السلة', ['أتركها مكانها', 'أركلها بقدمي']],
    ['👨‍🏫', 'معلمك يتحدث، ماذا تفعل؟', 'أنصت وأرفع يدي لأسأل', ['أتحدث مع زميلي', 'ألعب بأدواتي']],
    ['🎁', 'أعطاك صديقك هدية', 'أقول: جزاك الله خيرًا', ['آخذها وأسكت', 'أقول: لا أريدها']],
    ['💰', 'وجدتَ مالًا ليس لك', 'أعطيه لمعلمي أو لأهلي', ['آخذه لنفسي', 'أخبّئه ولا أخبر أحدًا']],
    ['🕌', 'سمعتَ الأذان وأنت تلعب', 'أتوقف وأستعد للصلاة', ['أكمل ولا أهتم', 'أرفع صوت اللعب']],
    ['🤝', 'أخطأتَ في حق زميلك', 'أعتذر له', ['أنكر ما فعلت', 'ألومه هو']]
  ];
  const SYM = ['🍎', '🍌', '🍇', '🐱', '🐶', '⭐', '🌸', '🔴', '🔵', '🟢', '🟡', '🚗'];
  const WHY2 = { lp: 'من الحرف للصورة', ak: 'أخلاق وآداب', ap: 'أكمل النمط' };
  const big = (s, em) => '<span style="font-size:' + (em || 3) + 'em;line-height:1.3">' + s + '</span>';
  const gmTop2 = () => { const b = document.getElementById('pxBody'); if (b && b.scrollIntoView) b.scrollIntoView({ block: 'start' }); };
  function mkLetter() {
    const L = gmShuffle(Object.keys(W)).slice(0, 5), all = [];
    Object.keys(W).forEach(l => W[l].forEach(x => all.push([l, x[0]])));
    return L.map(l => { const a = gmShuffle(W[l])[0][0], d = gmShuffle(all.filter(x => x[0] !== l)).slice(0, 3).map(x => x[1]); return { q: 'أيّ صورة تبدأ بحرف:', verse: big(l, 3.6), a, o: gmShuffle([a].concat(d)) }; });
  }
  function mkAdab() { return gmShuffle(ADAB).slice(0, 5).map(x => ({ q: x[1], verse: big(x[0], 3), a: x[2], o: gmShuffle([x[2]].concat(x[3])) })); }
  function mkPattern() {
    const T = [[['A', 'B', 'A', 'B', 'A'], 'B'], [['A', 'A', 'B', 'A', 'A', 'B', 'A', 'A'], 'B'], [['A', 'B', 'C', 'A', 'B'], 'C'], [['A', 'B', 'B', 'A', 'B', 'B', 'A', 'B'], 'B'], [['A', 'B', 'C', 'A', 'B', 'C', 'A', 'B'], 'C']];
    return [0, 0, 1, 2, 3].map(n => n).map(n => {
      const t = T[n], s = gmShuffle(SYM).slice(0, 3), m = { A: s[0], B: s[1], C: s[2] }, a = m[t[1]], d = gmShuffle(SYM.filter(x => x !== a)).slice(0, 3);
      return { q: 'ما الشكل الذي يكمل النمط؟', verse: big(t[0].map(k => m[k]).join(' ') + ' ❓', 2), a, o: gmShuffle([a].concat(d)) };
    });
  }
  const ICO2 = {
    lp: '<svg viewBox="0 0 24 24"><path d="M12 4v10"/><circle cx="12" cy="19" r="1.6"/><path d="M7 9h10"/></svg>',
    ak: '<svg viewBox="0 0 24 24"><path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 5.5-7 10-7 10z"/></svg>',
    ap: '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="2"/><rect x="9.5" y="10" width="4" height="4" rx=".6"/><circle cx="19" cy="12" r="2"/></svg>'
  };
  const _gs = gmStart;
  gmStart = function (m) {
    if (!WHY2[m]) return _gs.apply(this, arguments);
    const mk = { lp: mkLetter, ak: mkAdab, ap: mkPattern }[m];
    pxG.quiz = { qs: mk(), i: 0, score: 0, pick: null, again: m, why: WHY2[m], pic: m !== 'ak', big: m !== 'ak', nt: m === 'ak' };
    pxG.mode = 'quiz'; renderPoints(); gmTop2();
  };
  const _gt = gmTick;
  gmTick = function () { if (pxG.mode === 'quiz' && pxG.quiz && pxG.quiz.nt) { gmClearTimer(); return; } return _gt.apply(this, arguments); };
  const _pv = pxGamesView;
  pxGamesView = function () {
    let h = _pv.apply(this, arguments);
    if (pxG.mode === 'hub') {
      const tile = (k, t, s) => '<button type="button" class="gm-tile" data-gm="' + k + '">' + ICO2[k] + '<b>' + t + '</b><span>' + s + '</span></button>';
      h = h.replace('<div class="px-lbl" style="grid-column:1/-1;margin:0">ألعاب أخرى</div>', '<div class="px-lbl" style="grid-column:1/-1;margin:0">قراءة وأخلاق وتفكير</div>' + tile('lp', 'من الحرف للصورة', 'اختر الصورة التي تبدأ بالحرف') + tile('ak', 'أخلاق وآداب', 'اختر التصرف الصحيح') + tile('ap', 'أكمل النمط', 'ما الشكل التالي؟') + '<div class="px-lbl" style="grid-column:1/-1;margin:0">ألعاب أخرى</div>');
    }
    return h;
  };
})();

/* ===== v156: ثلاث ألعاب جديدة للصغار — ظل الصورة، أصوات الحيوانات، ترتيب القصة ===== */
(function () {
  const POOL = {
    a: [['🐱', 'قطة'], ['🐶', 'كلب'], ['🐴', 'حصان'], ['🐄', 'بقرة'], ['🐑', 'خروف'], ['🐘', 'فيل'], ['🦁', 'أسد'], ['🐒', 'قرد'], ['🐔', 'دجاجة'], ['🐟', 'سمكة'], ['🐪', 'جمل'], ['🐇', 'أرنب'], ['🐢', 'سلحفاة'], ['🐝', 'نحلة'], ['🐻', 'دب'], ['🐸', 'ضفدع'], ['🦒', 'زرافة'], ['🐊', 'تمساح'], ['🦆', 'بطة'], ['🦋', 'فراشة'], ['🐋', 'حوت'], ['🦊', 'ثعلب']],
    f: [['🍎', 'تفاحة'], ['🍌', 'موزة'], ['🍇', 'عنب'], ['🍉', 'بطيخ'], ['🍊', 'برتقالة'], ['🍓', 'فراولة'], ['🍋', 'ليمونة'], ['🍅', 'طماطم'], ['🥕', 'جزرة'], ['🌽', 'ذرة'], ['🍐', 'كمثرى'], ['🍒', 'كرز']],
    v: [['🚗', 'سيارة'], ['🚌', 'حافلة'], ['✈️', 'طائرة'], ['🚲', 'دراجة'], ['🚂', 'قطار'], ['🚢', 'سفينة'], ['🚁', 'مروحية']]
  };
  const SND = [['🐱', 'مواء'], ['🐶', 'نباح'], ['🐄', 'خوار'], ['🐑', 'ثغاء'], ['🐴', 'صهيل'], ['🦁', 'زئير'], ['🐸', 'نقيق'], ['🐔', 'قوقأة'], ['🐓', 'صياح'], ['🐝', 'طنين'], ['🐺', 'عواء'], ['🐦', 'تغريد']];
  const STORIES = [
    ['🌱', 'بذرة', '🌿', 'نبتة', '🌳', 'شجرة', '🍎', 'ثمرة'],
    ['🥚', 'بيضة', '🐣', 'كتكوت', '🐔', 'دجاجة'],
    ['😴', 'أنام', '🪥', 'أفرّش أسناني', '🍳', 'أفطر', '🎒', 'أذهب للمدرسة'],
    ['🌾', 'قمح', '🥣', 'عجين', '🔥', 'فرن', '🍞', 'خبز'],
    ['☁️', 'سحابة', '🌧️', 'مطر', '🌈', 'قوس قزح'],
    ['🚰', 'أفتح الماء', '🧼', 'أضع الصابون', '🙌', 'أفرك يدي', '🧻', 'أجفف يدي'],
    ['🥚', 'بيضة', '🐛', 'يرقة', '🦋', 'فراشة']
  ];
  const WHY3 = { sh: 'ظل الصورة', sn: 'أصوات الحيوانات', sto: 'ترتيب القصة' };
  const big = (s, em) => '<span style="font-size:' + (em || 3.4) + 'em;line-height:1.3">' + s + '</span>';
  const pk = (a, n) => gmShuffle(a).slice(0, n);
  const top3 = () => { const b = document.getElementById('pxBody'); if (b && b.scrollIntoView) b.scrollIntoView({ block: 'start' }); };

  function mkShadow() {
    const cats = ['a', 'a', 'f', 'v', 'a'];
    return gmShuffle(cats).map(c => {
      const four = pk(POOL[c], 4), ans = four[0];
      return { q: 'من صاحب هذا الظل؟', verse: '<span style="display:inline-block;padding:6px 22px;border-radius:18px;background:#f2e9d8;font-size:3.6em;line-height:1.3"><span style="display:inline-block;filter:brightness(0)">' + ans[0] + '</span></span>', a: ans[0], o: gmShuffle(four.map(x => x[0])), big: true };
    });
  }
  function mkSound() {
    return pk(SND, 5).map((s, i) => {
      const others = SND.filter(x => x !== s && !(s[0] === '🐓' && x[0] === '🐔') && !(s[0] === '🐔' && x[0] === '🐓')); // لا يجتمع الديك والدجاجة في خيارات واحدة
      if (i % 2 === 0) { // صورة ← الصوت
        const d = pk(others, 3).map(x => x[1]);
        return { q: 'ما صوت هذا الحيوان؟', verse: big(s[0]), a: s[1], o: gmShuffle([s[1]].concat(d)), big: false };
      }
      const d = pk(others, 3).map(x => x[0]); // الصوت ← صورة
      return { q: 'من يصدر هذا الصوت؟', verse: '<span style="font-size:2.2em;font-family:Amiri,\'Scheherazade New\',serif">🔊 ' + s[1] + '</span>', a: s[0], o: gmShuffle([s[0]].concat(d)), big: true };
    });
  }
  function mkStory() {
    return pk(STORIES, 5).map(st => {
      const items = []; for (let i = 0; i < st.length; i += 2) items.push({ idx: i / 2, e: st[i], w: st[i + 1] });
      return { items: gmShuffle(items) };
    });
  }

  const _gs = gmStart;
  gmStart = function (m) {
    if (!WHY3[m]) return _gs.apply(this, arguments);
    if (m === 'sto') { pxG.sto = { rounds: mkStory(), i: 0, score: 0, done: [], bad: null, lock: false }; pxG.mode = 'sto'; renderPoints(); top3(); return; }
    pxG.quiz = { qs: (m === 'sh' ? mkShadow : mkSound)(), i: 0, score: 0, pick: null, again: m, why: WHY3[m], pic: true, big: true, v156: m };
    pxG.mode = 'quiz'; renderPoints(); top3();
  };

  function stoTap(idx) {
    const g = pxG.sto, r = g.rounds[g.i]; if (!g || g.lock || g.i >= g.rounds.length) return;
    const next = () => { g.i++; g.done = []; g.bad = null; g.lock = false; if (pxG.mode === 'sto') renderPoints(); };
    if (idx === g.done.length) {
      g.done.push(idx);
      if (g.done.length === r.items.length) { g.score++; g.lock = true; renderPoints(); setTimeout(next, 900); return; }
      renderPoints();
    } else { g.bad = idx; g.lock = true; renderPoints(); setTimeout(next, 1800); }
  }
  document.addEventListener('click', e => {
    const t = e.target; if (!t.closest || !t.closest('#pxBody')) return;
    const b = t.closest('[data-sto]'); if (b && pxG.mode === 'sto') stoTap(Number(b.dataset.sto));
  });

  const ICO3 = {
    sh: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 0 0 16z" fill="currentColor"/></svg>',
    sn: '<svg viewBox="0 0 24 24"><path d="M4 10v4h3l5 4V6L7 10z"/><path d="M16 9a4.5 4.5 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11"/></svg>',
    sto: '<svg viewBox="0 0 24 24"><rect x="3" y="7" width="5" height="10" rx="1"/><rect x="9.5" y="7" width="5" height="10" rx="1"/><rect x="16" y="7" width="5" height="10" rx="1"/></svg>'
  };
  const _pv = pxGamesView;
  pxGamesView = function (stu) {
    const q = pxG.quiz;
    if (pxG.mode === 'quiz' && q && q.v156 && q.qs[q.i]) q.big = !!q.qs[q.i].big;
    if (pxG.mode === 'sto' && pxG.sto) {
      const g = pxG.sto, back = '<div class="gm-top"><button type="button" class="secondary" data-gm="hub">رجوع</button>';
      if (g.i >= g.rounds.length) {
        const win = g.score >= 4;
        return back + '<span class="px-badge info">النتيجة</span></div>' + gmStuBar(stu) + '<div class="px-card gm-res"><div class="big">' + toArNum(g.score) + ' / ' + toArNum(g.rounds.length) + '</div><div class="px-sub">' + (win ? 'ترتيب ممتاز، يستحق مكافأة' : 'محاولة جيدة، جرّب مرة أخرى') + '</div></div>' + (win ? gmAwardBtn(stu, 'ترتيب القصة') : '') + '<button type="button" class="secondary" data-gm="sto">العب مرة أخرى</button>';
      }
      const r = g.rounds[g.i], n = r.items.length, chosen = g.done.map(k => r.items.find(x => x.idx === k).e).join(' ← ');
      return back + '<span class="px-badge">قصة ' + toArNum(g.i + 1) + ' من ' + toArNum(g.rounds.length) + ' · الصح ' + toArNum(g.score) + '</span></div><div class="px-bar"><i style="width:' + Math.round(g.i / g.rounds.length * 100) + '%"></i></div><p class="gm-q">اضغط الصور بالترتيب: ماذا يحدث أولًا؟</p><div class="gm-verse" style="min-height:64px;font-size:2em;line-height:1.5">' + (chosen || '…') + '</div><div class="gm-opts pic3">' +
        r.items.map(x => '<button type="button" class="gm-opt' + (g.done.includes(x.idx) ? ' right' : g.bad === x.idx ? ' wrong' : '') + '" data-sto="' + x.idx + '"' + (g.done.includes(x.idx) || g.lock ? ' disabled' : '') + '><span style="font-size:2.3em;display:block;line-height:1.25">' + x.e + '</span><small>' + escapeHTML(x.w) + (g.lock ? ' (' + toArNum(x.idx + 1) + ')' : '') + '</small></button>').join('') + '</div>' + (n ? '' : '');
    }
    let h = _pv.apply(this, arguments);
    if (pxG.mode === 'hub') {
      const tile = (k, t, s, w) => '<button type="button" class="gm-tile' + (w ? ' wide' : '') + '" data-gm="' + k + '">' + ICO3[k] + '<b>' + t + '</b><span>' + s + '</span></button>';
      h = h.replace('<div class="px-lbl" style="grid-column:1/-1;margin:0">قراءة وأخلاق وتفكير</div>',
        tile('sh', 'ظل الصورة', 'خمّن صاحب الظل') + tile('sn', 'أصوات الحيوانات', 'من يقول مواء؟ ومن ينبح؟') + tile('sto', 'ترتيب القصة', 'رتّب الصور: ماذا يحدث أولًا؟', true) +
        '<div class="px-lbl" style="grid-column:1/-1;margin:0">قراءة وأخلاق وتفكير</div>');
    } else if (pxG.mode === 'quiz' && q && q.v156 === 'sh' && q.pick != null) {
      h = h.replace('filter:brightness(0)', 'filter:none'); // يظهر الرسم الحقيقي بعد الإجابة
    }
    return h;
  };
})();

/* ===== v159: ألعاب للكبار — الآية التالية، المتشابهات اللفظية، في أي جزء؟، أحداث السيرة، مكي أم مدني (مع مستوى صعب) ===== */
(function () {
  const WHY4 = { nv: 'الآية التالية', sm: 'المتشابهات اللفظية', jz: 'في أي جزء؟', sq: 'أحداث السيرة', mm: 'مكي أم مدني' };
  const E = escapeHTML;
  const nm = n => (ALL_114_SURAHS.find(x => x[0] === n) || [n, ''])[1];
  const pl = t => String(t || '').replace(GM_STRIP, '').replace(/\u0671/g, '\u0627').replace(/\s+/g, ' ').trim();
  if (!GM_SETUP.includes('nv')) GM_SETUP.push('nv', 'sm', 'jz', 'sq', 'mm');
  const isStu = typeof STU !== 'undefined'; /* في ركن الطالب فقط: تظهر ألعاب الكبار لمن فتحها له المعلم */
  const lockedStu = () => isStu && !STU.ag;
  const lv = () => (pxG.cfg && pxG.cfg.lv ? 1 : 0), hs = () => (lv() ? ' (صعب)' : ''); /* المستوى: ٠ عادي، ١ صعب (خيارات أكثر تقاربًا) */

  /* 1) الآية التالية: آية، ثم اختر الآية التي تليها مباشرة (والمشتتات من نفس السورة أولًا) */
  function mkNext(pool, hard) {
    const by = new Map(); pool.forEach(v => by.set(v.sn + ':' + v.idx, v));
    const ok = v => v.words.length >= 3 && v.words.length <= (hard ? 18 : 14);
    const pairs = pool.filter(ok).map(v => [v, by.get(v.sn + ':' + (v.idx + 1))]).filter(p => p[1] && ok(p[1]));
    const qs = [];
    gmShuffle(pairs).forEach(([v, n]) => {
      if (qs.length >= 5) return;
      const have = new Set([pl(n.text), pl(v.text)]), d = [];
      const same0 = pool.filter(x => x.sn === v.sn && ok(x)), same = hard ? same0.sort((x, y) => Math.abs(x.idx - n.idx) - Math.abs(y.idx - n.idx)) : gmShuffle(same0), rest = gmShuffle(pool.filter(x => x.sn !== v.sn && ok(x)));
      for (const x of same.concat(rest)) { const p = pl(x.text); if (have.has(p)) continue; have.add(p); d.push(x.text); if (d.length >= 3) break; }
      if (d.length < 3) return;
      qs.push({ verse: E(v.text), q: 'ما الآية التي تأتي بعدها مباشرة؟', a: n.text, o: gmShuffle([n.text].concat(d)) });
    });
    return qs;
  }
  async function startNext() {
    pxG.mode = 'nv'; pxG.loading = true; renderPoints();
    let pool = [], err = ''; const sc = gmScope(), scoped = sc.t !== 'def', sl = scoped ? gmScopeLabel(sc) : '';
    try { pool = scoped ? await gmScopePool(sc) : await gmVersePool(); } catch (e) { if (scoped) err = 'تعذّر تحميل ' + sl + '، محتاج إنترنت أول مرة'; }
    pxG.loading = false;
    if (pxG.mode !== 'nv') return;
    const qs = err ? [] : mkNext(pool, lv());
    if (!err && qs.length < 3) err = scoped ? 'النطاق صغير على هذه اللعبة، جرّب نطاقًا أكبر' : 'لا توجد آيات كافية الآن. افتح المصحف مرة وأنت متصل بالإنترنت';
    if (err) { showToast(err); pxG.pending = 'nv'; pxG.mode = 'setup'; renderPoints(); return; }
    pxG.quiz = { qs, i: 0, score: 0, pick: null, again: 'nv', why: WHY4.nv + hs() + (sl ? ' — ' + sl : ''), scopeLabel: sl };
    pxG.mode = 'quiz'; renderPoints();
  }

  /* 2) المتشابهات اللفظية: تُحسب من نص المصحف نفسه (بدون كتابة آيات يدويًا) وتُحفظ للعمل بدون إنترنت */
  const SIM_KEY = 'tibyan_sim_v2', JUZ_KEY = 'tibyan_juz_v1';
  function readBank(k) { try { const c = JSON.parse(safeStorageGet(k) || 'null'); if (c && Array.isArray(c.q) && c.q.length >= 20) return c.q; } catch (e) {} return null; }
  async function buildBanks() {
    const j = await tbFetchJson('https://api.alquran.cloud/v1/quran/quran-uthmani', 60000), all = [];
    ((j && j.data && j.data.surahs) || []).forEach(s => (s.ayahs || []).forEach((a, idx) => {
      const t = gmCleanVerse(s.number, idx, a.text); if (t) all.push({ sn: s.number, idx, t, p: pl(t), j: Number(a.juz) || 0 });
    }));
    if (all.length < 5000) throw new Error('incomplete');
    const full = new Map(), k3 = new Map(), k2 = new Map(), fj = new Map(), add = (m, k, s) => { let x = m.get(k); if (!x) m.set(k, x = new Set()); x.add(s); };
    all.forEach(v => { const w = v.p.split(' '); v.k3 = w.slice(0, 3).join(' '); v.k2 = w.slice(0, 2).join(' '); add(full, v.p, v.sn); add(k3, v.k3, v.sn); add(k2, v.k2, v.sn); add(fj, v.p, v.j); });
    const sim = [], byJ = new Map();
    all.forEach(v => {
      const n = v.p.split(' ').length;
      if (n >= 5 && n <= 16 && full.get(v.p).size === 1) { /* الآية تخص سورة واحدة فقط، فتكون الإجابة وحيدة */
        let d = [...k3.get(v.k3)].filter(s => s !== v.sn), h = d.length >= 3 ? 1 : 0; /* h: ثلاث سور على الأقل تشاركها أول ثلاث كلمات (للمستوى الصعب) */
        if (d.length < 2) { d = [...k2.get(v.k2)].filter(s => s !== v.sn); h = 0; }
        if (d.length >= 2) sim.push({ s: v.sn, i: v.idx, t: v.t, d: d.slice(0, 8), h });
      }
      if (v.j >= 1 && v.j <= 30 && n >= 6 && n <= 18 && fj.get(v.p).size === 1) { /* نص الآية لا يتكرر في جزء آخر */
        let x = byJ.get(v.j); if (!x) byJ.set(v.j, x = []); x.push({ s: v.sn, i: v.idx, t: v.t, j: v.j });
      }
    });
    const jz = []; byJ.forEach(arr => gmShuffle(arr).slice(0, 14).forEach(x => jz.push(x)));
    const out = { sim: sim.length >= 20 ? gmShuffle(sim).slice(0, 400) : null, jz: jz.length >= 60 ? jz : null };
    if (out.sim) safeStorageSet(SIM_KEY, JSON.stringify({ q: out.sim }));
    if (out.jz) safeStorageSet(JUZ_KEY, JSON.stringify({ q: out.jz }));
    return out;
  }
  let banksP = null;
  async function getBank(kind) {
    const c = readBank(kind === 'sim' ? SIM_KEY : JUZ_KEY); if (c) return c;
    if (!banksP) banksP = buildBanks().finally(() => { banksP = null; });
    const b = (await banksP)[kind]; if (!b) throw new Error('empty'); return b;
  }
  function mkSim(bank, hard) {
    let src = hard ? bank.filter(c => c.h) : bank; if (src.length < 5) src = bank;
    return gmShuffle(src).slice(0, 5).map(c => {
      const ans = nm(c.s); let others = [...new Set(c.d.map(nm))].filter(n => n && n !== ans);
      if (others.length < 3) others = others.concat(gmShuffle(ALL_114_SURAHS.map(x => x[1]).filter(n => n !== ans && !others.includes(n))).slice(0, 3 - others.length));
      return { verse: E(c.t), q: 'من أي سورة هذه الآية؟ (بدايتها تشبه آيات في سور أخرى)', a: ans, o: gmPickDistinct(others, ans, 4) };
    });
  }
  async function startSim() {
    pxG.mode = 'sm'; pxG.loading = true; renderPoints();
    let qs = [], err = '';
    try { qs = mkSim(await getBank('sim'), lv()); } catch (e) { err = 'تحتاج هذه اللعبة إلى الإنترنت أول مرة فقط (نحو ١ ميجا)، ثم تعمل بدونه'; }
    pxG.loading = false;
    if (pxG.mode !== 'sm') return;
    if (!err && qs.length < 3) err = 'تعذّر تجهيز الأسئلة الآن';
    if (err) { showToast(err); pxG.pending = 'sm'; pxG.mode = 'setup'; renderPoints(); return; }
    pxG.quiz = { qs, i: 0, score: 0, pick: null, again: 'sm', why: WHY4.sm + hs() };
    pxG.mode = 'quiz'; renderPoints();
  }


  /* 2ب) في أي جزء؟ — الجزء مأخوذ من بيانات المصحف نفسها لكل آية، والآية لا تتكرر في جزء آخر */
  const jl = n => 'الجزء ' + toArNum(n);
  function mkJuz(bank, hard) {
    return gmShuffle(bank).slice(0, 5).map(c => {
      const all = Array.from({ length: 30 }, (_, k) => k + 1).filter(n => n !== c.j);
      const pool = hard ? all.filter(n => Math.abs(n - c.j) <= 3) : all; /* الصعب: أجزاء مجاورة فقط */
      return { verse: E(c.t), q: 'في أي جزء توجد هذه الآية؟', a: jl(c.j), o: gmPickDistinct(pool.map(jl), jl(c.j), 4) };
    });
  }
  async function startJuz() {
    pxG.mode = 'jz'; pxG.loading = true; renderPoints();
    let qs = [], err = '';
    try { qs = mkJuz(await getBank('jz'), lv()); } catch (e) { err = 'تحتاج هذه اللعبة إلى الإنترنت أول مرة فقط (نحو ١ ميجا)، ثم تعمل بدونه'; }
    pxG.loading = false;
    if (pxG.mode !== 'jz') return;
    if (!err && qs.length < 3) err = 'تعذّر تجهيز الأسئلة الآن';
    if (err) { showToast(err); pxG.pending = 'jz'; pxG.mode = 'setup'; renderPoints(); return; }
    pxG.quiz = { qs, i: 0, score: 0, pick: null, again: 'jz', why: WHY4.jz + hs() };
    pxG.mode = 'quiz'; renderPoints();
  }

  /* 3) أحداث السيرة: الترتيب الزمني المعروف، والأسئلة من نوافذ قريبة حتى لا تكون سهلة */
  const TL = ['مولد النبي ﷺ (عام الفيل)', 'وفاة أمه آمنة بنت وهب', 'زواجه ﷺ من خديجة رضي الله عنها', 'نزول الوحي في غار حراء', 'الجهر بالدعوة', 'الهجرة الأولى إلى الحبشة', 'عام الحزن (وفاة أبي طالب وخديجة)', 'بيعة العقبة الثانية', 'الهجرة إلى المدينة', 'بناء المسجد النبوي', 'تحويل القبلة', 'غزوة بدر', 'غزوة أحد', 'غزوة الخندق (الأحزاب)', 'صلح الحديبية', 'غزوة خيبر', 'غزوة مؤتة', 'فتح مكة', 'غزوة حنين', 'غزوة تبوك', 'حجة الوداع', 'وفاة النبي ﷺ'];
  function mkSira(hard) {
    const N = TL.length, pick = (a, n) => gmShuffle(a).slice(0, n), lab = r => TL[r];
    return gmShuffle(['first', 'last', 'between', 'after', 'before']).map(t => {
      const W = hard ? 6 : 8, s = Math.floor(Math.random() * (N - W + 1)), w = Array.from({ length: W }, (_, k) => s + k);
      if (t === 'first' || t === 'last') {
        const r = pick(w, 4).sort((x, y) => x - y);
        return { q: t === 'first' ? 'أيّ هذه الأحداث وقع أولًا؟' : 'أيّ هذه الأحداث وقع أخيرًا؟', a: lab(t === 'first' ? r[0] : r[3]), o: gmShuffle(r.map(lab)) };
      }
      if (t === 'between') {
        const ia = Math.floor(Math.random() * (W - 3)), ic = ia + 2 + Math.floor(Math.random() * 2), A = w[ia], C = w[ic], B = w[ia + 1 + Math.floor(Math.random() * (ic - ia - 1))];
        const out = TL.map((_, r) => r).filter(r => r < A || r > C).sort((x, y) => Math.min(Math.abs(x - A), Math.abs(x - C)) - Math.min(Math.abs(y - A), Math.abs(y - C))).slice(0, 6);
        return { q: 'أيّ هذه الأحداث وقع بين «' + lab(A) + '» و«' + lab(C) + '»؟', a: lab(B), o: gmShuffle([B].concat(pick(out, 3)).map(lab)) };
      }
      const ix = (t === 'before' && hard ? 1 : 3) + Math.floor(Math.random() * 2), X = w[ix], lo = w.slice(0, ix), hi = w.slice(ix + 1);
      if (t === 'after') return { q: 'أيّ هذه الأحداث وقع بعد «' + lab(X) + '»؟', a: lab(pick(hi, 1)[0]), o: null, d: pick(lo, 3) };
      return { q: 'أيّ هذه الأحداث وقع قبل «' + lab(X) + '»؟', a: lab(pick(lo, 1)[0]), o: null, d: pick(hi, 3) };
    }).map(x => { if (!x.o) { x.o = gmShuffle([x.a].concat(x.d.map(lab))); delete x.d; } return x; });
  }

  /* 4) مكي أم مدني: من السور المتفق عليها فقط (٢٠ مدنية بالاتفاق، ومكية لا خلاف فيها) */
  const MADANI = [2, 3, 4, 5, 8, 9, 24, 33, 47, 48, 49, 57, 58, 59, 60, 62, 63, 65, 66, 110];
  const MAKKI = [6, 7, 10, 11, 12, 14, 15, 16, 17, 18, 19, 20, 21, 23, 25, 26, 27, 28, 30, 31, 32, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 50, 51, 52, 53, 54, 56, 67, 68, 69, 70, 71, 72, 73, 74, 75, 77, 78, 79, 80, 81, 82, 84, 85, 86, 87, 88, 89, 90, 91, 92, 93, 94, 100, 101, 102, 103, 104, 105, 106, 108, 109, 111];
  function mkMakki(hard) {
    const cnt = n => (ALL_114_SURAHS.find(x => x[0] === n) || [0, '', 0])[2], used = new Set();
    const mad = gmShuffle(MADANI), mak = gmShuffle(MAKKI);
    const near = (list, ref, k) => hard ? gmShuffle(list.slice().sort((x, y) => Math.abs(cnt(x) - ref) - Math.abs(cnt(y) - ref)).slice(0, 6)).slice(0, k) : gmShuffle(list).slice(0, k); /* الصعب: سور قريبة في الطول */
    return gmShuffle(['md', 'mk', 'md', 'mk', Math.random() < 0.5 ? 'md' : 'mk']).map(t => {
      const own = t === 'md' ? mad : mak; let a = own.pop(); while (used.has(a) && own.length) a = own.pop(); used.add(a);
      const d = near((t === 'md' ? MAKKI : MADANI).filter(n => !used.has(n)), cnt(a), 3); d.forEach(n => used.add(n));
      return { q: t === 'md' ? 'أيّ هذه السور مدنية؟' : 'أيّ هذه السور مكية؟', a: nm(a), o: gmShuffle([a].concat(d).map(nm)) };
    });
  }

  /* ركن الطالب (لمن فُتحت له ألعاب الكبار): تنطوي ألعاب الصغار ويفتحها بضغطة */
  const LB = t => '<div class="px-lbl" style="grid-column:1/-1;margin:0">' + t + '</div>';
  function foldKids(h) {
    const a = h.indexOf(LB('ألعاب بالصور')), z = h.indexOf(LB('ألعاب أخرى'));
    if (a < 0 || z < a) return h;
    const n = (h.slice(a, z).match(/data-gm=/g) || []).length;
    return h.slice(0, a) + '<details class="gm-fold" style="grid-column:1/-1"' + (pxG.kidsOpen ? ' open' : '') + '><summary>ألعاب الصغار (' + toArNum(n) + ' لعبة)</summary><div class="gm-hub" style="margin-top:8px">' + h.slice(a, z) + '</div></details>' + h.slice(z);
  }
  if (isStu) {
    const st = document.createElement('style');
    st.textContent = '.gm-fold>summary{cursor:pointer;font-weight:700;padding:12px 14px;border-radius:14px;background:var(--surface-2);border:1px solid var(--border);color:var(--text);list-style:none}.gm-fold>summary::-webkit-details-marker{display:none}.gm-fold>summary::before{content:"◂ "}.gm-fold[open]>summary::before{content:"▾ "}';
    document.head.appendChild(st);
    document.addEventListener('toggle', e => { if (e.target && e.target.classList && e.target.classList.contains('gm-fold')) pxG.kidsOpen = e.target.open; }, true);
  }

  const _gs = gmStart;
  gmStart = function (m) {
    if (!WHY4[m]) return _gs.apply(this, arguments);
    if (lockedStu()) { showToast('هذه الألعاب يفتحها لك معلمك'); return; }
    if (m === 'nv') { startNext(); return; }
    if (m === 'sm') { startSim(); return; }
    if (m === 'jz') { startJuz(); return; }
    pxG.quiz = { qs: m === 'sq' ? mkSira(lv()) : mkMakki(lv()), i: 0, score: 0, pick: null, again: m, why: WHY4[m] + hs(), scopeLabel: m === 'mm' ? 'السور المتفق على تصنيفها فقط' : '' };
    pxG.mode = 'quiz'; renderPoints();
  };

  const ICO4 = {
    nv: '<svg viewBox="0 0 24 24"><path d="M5 7h10M5 12h14M5 17h8"/><path d="M17 15l3 2-3 2"/></svg>',
    sm: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="11" height="12" rx="2"/><rect x="10" y="8" width="11" height="12" rx="2"/></svg>',
    sq: '<svg viewBox="0 0 24 24"><path d="M4 12h16"/><circle cx="7" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="17" cy="12" r="2"/></svg>',
    mm: '<svg viewBox="0 0 24 24"><path d="M4 20h16M6 20v-8l6-5 6 5v8"/><path d="M10 20v-4h4v4"/></svg>',
    jz: '<svg viewBox="0 0 24 24"><path d="M5 4h14v16H5z"/><path d="M9 4v16M12 9h4M12 13h4"/></svg>'
  };
  document.addEventListener('click', e => {
    const b = e.target && e.target.closest && e.target.closest('[data-glv]');
    if (b && b.closest('#pxBody')) { (pxG.cfg = pxG.cfg || {}).lv = Number(b.dataset.glv) ? 1 : 0; renderPoints(); }
  });
  const _pv = pxGamesView;
  pxGamesView = function () {
    let h = _pv.apply(this, arguments);
    if (pxG.mode === 'hub') {
      const tile = (k, t, s, w) => '<button type="button" class="gm-tile' + (w ? ' wide' : '') + '" data-gm="' + k + '">' + ICO4[k] + '<b>' + t + '</b><span>' + s + '</span></button>';
      const sec = '<div class="px-lbl" style="grid-column:1/-1;margin:0">تحدّي الكبار</div>' +
        tile('nv', 'الآية التالية', 'أيّ آية تأتي بعدها مباشرة؟') + tile('sm', 'المتشابهات اللفظية', 'آيات تتشابه بدايتها: من أي سورة؟') +
        tile('jz', 'في أي جزء؟', 'آية: من أي جزء من القرآن؟') + tile('sq', 'أحداث السيرة', 'ما الذي وقع أولًا؟ وما الذي بعده؟') +
        tile('mm', 'مكي أم مدني؟', 'أيّ هذه السور مدنية؟ وأيّها مكية؟', true);
      const anchor = '</div><p class="px-note">عند الفوز';
      if (!lockedStu()) h = h.includes(anchor) ? h.replace(anchor, sec + anchor) : h.replace('<div class="gm-hub">', '<div class="gm-hub">' + sec);
      if (isStu && STU.ag) h = foldKids(h);
    } else if (pxG.mode === 'setup' && WHY4[pxG.pending]) {
      const p = pxG.pending, tm = '<p class="gm-q">وقت السؤال</p>', go = '<button type="button" id="gmGoStart">';
      const lvl = '<p class="gm-q">المستوى</p><div class="gm-opts">' + [[0, 'عادي'], [1, 'صعب']].map(([k, l]) => '<button type="button" class="gm-opt' + (lv() === k ? ' right' : '') + '" data-glv="' + k + '">' + l + '</button>').join('') + '</div>';
      h = h.replace(tm, (p === 'nv' ? gmScopeHtml() : '') + lvl + tm);
      let note = p === 'nv' ? 'لعبة تحتاج قراءة: يُنصح بـ ١٥ ثانية أو بدون وقت.' : (p === 'sm' || p === 'jz') ? 'أول مرة تحتاج الإنترنت (نحو ١ ميجا)، وبعدها تعمل بدونه. يُنصح بـ ١٥ ثانية.' : 'لعبة معلومات: يُنصح بـ ١٥ ثانية.';
      note += ' المستوى الصعب: خيارات أكثر تقاربًا.';
      h = h.replace(go, '<p class="px-note">' + note + '</p>' + go);
    }
    return h;
  };
})();

/* ===== تحدي العجلة بين طالبين ===== */
function gmDuelHtml(back, stu) {
  const d = pxG.duel, nm = k => (stu.get(k) || {}).name || '', E = escapeHTML;
  const L = [...stu.values()].sort((a, b) => a.name.localeCompare(b.name, 'ar'));
  if (d.phase === 'pick') return back + '<span class="px-badge">اختر اللاعبين</span></div><p class="gm-q">اختر طالبين</p><div class="gm-opts">' + L.map(x => '<button type="button" class="gm-opt' + (d.a === x.key || d.b === x.key ? ' right' : '') + '" data-dsel="' + E(x.key) + '">' + E(x.name) + '</button>').join('') + '</div><button type="button" id="duelStart"' + (d.a && d.b ? '' : ' disabled') + '>ابدأ التحدي</button>' + (d.a && d.b ? '' : '<p class="px-note">' + (L.length < 2 ? 'يلزم طالبان على الأقل في كشف الطلاب لبدء التحدي' : 'اختر طالبين لبدء التحدي') + '</p>');
  if (d.phase === 'end') { const w = d.sa > d.sb ? d.a : d.b; pxG.stu = w; return back + '<span class="px-badge info">النتيجة</span></div><div class="px-card gm-res"><div class="big">' + toArNum(d.sa) + ' : ' + toArNum(d.sb) + '</div><div class="px-sub">الفائز: ' + E(nm(w)) + '</div></div>' + gmAwardBtn(stu, 'تحدي العجلة') + '<button type="button" class="secondary" data-gm="duel">تحدي جديد</button>'; }
  const pk = d.turn ? d.b : d.a;
  return back + '<span class="px-badge">' + E(nm(d.a)) + ' ' + toArNum(d.sa) + ' : ' + toArNum(d.sb) + ' ' + E(nm(d.b)) + '</span></div><p class="gm-q">الدور على ' + E(nm(pk)) + ' · لفّة ' + toArNum(Math.floor(d.n / 2) + 1) + (d.n >= 10 ? ' (إضافية)' : ' من ٥') + '</p><div class="gm-spin' + (d.spin ? ' go' : '') + '" id="gmSpin">' + E(d.cur ? d.cur[1] : '؟') + '</div>' +
    (d.cur && !d.spin ? '<p class="px-note">يسمّع سورة ' + E(d.cur[1]) + '</p><div class="gm-opts"><button type="button" class="gm-opt right" data-dres="1">أجاب صح</button><button type="button" class="gm-opt wrong" data-dres="0">غلط</button></div>' : '<button type="button" id="duelSpin"' + (d.spin ? ' disabled' : '') + '>لفّ</button>');
}
function gmDuelSpin() {
  const d = pxG.duel; if (d.spin) return; d.spin = true; d.cur = null; renderPoints();
  const S = ALL_114_SURAHS, fin = S[Math.floor(Math.random() * S.length)]; let n = 0; const tot = 14 + Math.floor(Math.random() * 5);
  (function tick() {
    const el = document.getElementById('gmSpin');
    if (n >= tot) { d.cur = fin; d.spin = false; if (pxG.mode === 'duel') renderPoints(); return; }
    if (el) el.textContent = S[Math.floor(Math.random() * S.length)][1]; n++;
    setTimeout(tick, 60 + n * n * 1.2);
  })();
}
function gmDuelRes(ok) {
  const d = pxG.duel; if (ok) { d.turn ? d.sb++ : d.sa++; }
  d.n++; d.turn = 1 - d.turn; d.cur = null;
  if (d.n >= 10 && d.n % 2 === 0 && d.sa !== d.sb) d.phase = 'end';
  renderPoints();
}

/* ===== المعلم: نقاط ومكافآت شخصية ===== */
(function () {
  const K = 'quran_platform_teacher'; let T;
  const SUGG = [
    { n: 'شاي أو قهوة مميزة', c: 20 }, { n: 'قطعة حلوى أو شوكولاتة', c: 15 }, { n: 'آيس كريم أو حلوى تحبها', c: 30 },
    { n: 'وجبة تحبها (غدا أو عشا)', c: 120 }, { n: 'قيلولة أو ساعة راحة بدون إزعاج', c: 25 },
    { n: 'مشوار مشي أو دراجة في مكان جميل', c: 40 }, { n: 'فيلم أو مسلسل تحبه', c: 40 },
    { n: 'حصة رياضة أو سباحة', c: 60 }, { n: 'هدية صغيرة لنفسك', c: 80 }, { n: 'كتاب جديد', c: 100 }
  ];
  const ldT = () => { try { T = JSON.parse(safeStorageGet(K) || '') || {}; } catch (e) { T = {}; } T.log = T.log || []; T.rw = T.rw || SUGG.slice(0, 5).concat(SUGG.slice(9)).map(x => ({ n: x.n, c: x.c })); };
  ldT();
  const bal = () => T.log.reduce((a, x) => a + x.p, 0), save = () => safeStorageSet(K, JSON.stringify(T)), E = escapeHTML;
  const CATS = ['الحلقة والطلاب', 'الورد والعبادة', 'تطوير نفسك', 'صحتك'];
  const ACT = [
    ['حضرت الحصة', 5, 0], ['جهّزت الدرس', 2, 0], ['راجعت الحفظ', 3, 0], ['تابعت طالبًا غائبًا أو متعثرًا', 3, 0], ['ابتكرت نشاط أو لعبة للطلاب', 4, 0], ['شجّعت طالب بكلمة طيبة', 1, 0],
    ['ورد القرآن', 5, 1], ['أذكار الصباح والمساء', 3, 1], ['صلاة الضحى أو قيام ركعتين', 3, 1], ['صدقة ولو بسيطة', 2, 1], ['دعوت لطلابي', 1, 1],
    ['قرأت صفحات في كتاب نافع', 3, 2], ['شاهدت أو سمعت درس علم', 3, 2], ['تعلمت شيئًا جديدًا في التجويد أو التدريس', 4, 2], ['حضرت دورة أو لقاء علمي', 5, 2],
    ['مشي ٢٠ دقيقة', 3, 3], ['تمارين خفيفة', 3, 3], ['شربت ٨ أكواب ماء', 2, 3], ['أكلة صحية', 2, 3], ['نمت كفاية', 2, 3]
  ];
  const addDays = (iso, n) => { const p = iso.split('-').map(Number); return getTodayISO(new Date(p[0], p[1] - 1, p[2] + n, 12)); };
  function streak() {
    const days = new Set(T.log.filter(x => x.p > 0).map(x => x.d)); let d = getTodayISO(), n = 0;
    if (!days.has(d)) d = addDays(d, -1);
    while (days.has(d)) { n++; d = addDays(d, -1); }
    return n;
  }
  function cheer(n) {
    if (n === 0) return 'ابدأ بإنجاز صغير، وربنا يبارك لك';
    if (n < 3) return 'بداية حلوة، كمّل بإذن الله';
    if (n < 6) return 'ما شاء الله، يوم نشيط';
    return 'يوم مبارك، جزاك الله خيرًا على همّتك';
  }
  function render() {
    const z = document.getElementById('teacherBody'); if (!z) return; ldT(); const today = getTodayISO();
    const todayLog = T.log.filter(x => x.d === today && x.p > 0), todayPts = todayLog.reduce((a, x) => a + x.p, 0), st = streak();
    const have = new Set(T.rw.map(r => r.n));
    const row = 'class="px-card" style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin:6px 0"';
    z.innerHTML = '<div class="px-card px-center"><div class="gm-res"><div class="big">' + toArNum(bal()) + '</div><div class="px-sub">رصيد نقاط المعلم</div></div>' +
      '<p class="px-sub" style="margin:8px 0 0">اليوم: ' + toArNum(todayLog.length) + ' إنجاز · +' + toArNum(todayPts) + ' نقطة' + (st > 0 ? ' · ' + (st === 1 ? 'يوم متتالٍ' : st === 2 ? 'يومان متتاليان' : st <= 10 ? toArNum(st) + ' أيام متتالية' : toArNum(st) + ' يومًا متتاليًا') : '') + '</p>' +
      '<p class="px-sub" style="margin:4px 0 0">' + cheer(todayLog.length) + '</p></div><h3>سجّل إنجاز اليوم</h3>' +
      CATS.map((c, ci) => '<h4 style="margin:12px 4px 6px">' + c + '</h4><div class="gm-opts">' + ACT.map((a, i) => [a, i]).filter(([a]) => a[2] === ci).map(([a, i]) => { const dn = T.log.some(x => x.d === today && x.w === a[0]); return '<button type="button" class="gm-opt' + (dn ? ' right' : '') + '" data-ta="' + i + '"' + (dn ? ' disabled' : '') + '>' + a[0] + ' +' + toArNum(a[1]) + '</button>'; }).join('') + '</div>').join('') +
      '<h3>مكافآتي</h3>' + T.rw.map((r, i) => '<div ' + row + '><span>' + E(r.n) + ' · ' + toArNum(r.c) + ' نقطة</span><span style="display:flex;gap:6px"><button type="button" data-tr="' + i + '"' + (bal() >= r.c ? '' : ' disabled') + '>استبدل</button><button type="button" class="secondary" data-td="' + i + '" aria-label="حذف المكافأة">✕</button></span></div>').join('') +
      '<details style="margin-top:8px"><summary>مكافآت مقترحة (أكل، راحة، رياضة)</summary>' + (SUGG.filter(x => !have.has(x.n)).map((x, i) => '<div ' + row + '><span>' + E(x.n) + ' · ' + toArNum(x.c) + ' نقطة</span><button type="button" class="secondary" data-ts="' + SUGG.indexOf(x) + '">إضافة</button></div>').join('') || '<p class="px-sub">ضفت كل المقترحات.</p>') + '</details>' +
      '<details style="margin-top:8px"><summary>إضافة مكافأة من عندك</summary><input id="trName" placeholder="اسم المكافأة" style="width:100%;margin:6px 0"><input id="trCost" type="number" placeholder="التكلفة بالنقاط" style="width:100%;margin-bottom:6px"><button type="button" id="trAdd">إضافة</button></details>' +
      '<h3>آخر ما سجّلته</h3>' + (T.log.length ? T.log.map((x, i) => [x, i]).slice(-6).reverse().map(([x, i]) => '<div ' + row + '><span>' + E(x.d || '') + ' · ' + E(x.w) + ' · ' + (x.p > 0 ? '+' : '') + toArNum(x.p) + '</span><button type="button" class="secondary" data-tu="' + i + '">تراجع</button></div>').join('') : '<p class="px-sub">لا توجد تسجيلات بعد.</p>');
  }
  document.addEventListener('click', async e => {
    const z = document.getElementById('teacherZone'); if (!z || !z.contains(e.target)) return;
    ldT();
    const a = e.target.closest('[data-ta]'), r = e.target.closest('[data-tr]'), u = e.target.closest('[data-tu]'), d = e.target.closest('[data-td]'), sg = e.target.closest('[data-ts]');
    if (u) { const x = T.log[+u.dataset.tu]; if (x && await tbConfirm('تراجع عن «' + x.w + '»؟', 'تراجع')) { T.log.splice(+u.dataset.tu, 1); save(); showToast('تم التراجع'); render(); } }
    else if (d) { const x = T.rw[+d.dataset.td]; if (x && await tbConfirm('حذف المكافأة «' + x.n + '»؟', 'حذف')) { T.rw.splice(+d.dataset.td, 1); save(); render(); } }
    else if (sg) { const x = SUGG[+sg.dataset.ts]; if (x && !T.rw.some(q => q.n === x.n)) { T.rw.push({ n: x.n, c: x.c }); save(); showToast('اتضافت للمكافآت'); render(); } }
    else if (a) { const x = ACT[+a.dataset.ta]; T.log.push({ w: x[0], p: x[1], d: getTodayISO() }); save(); showToast('+' + x[1] + ' نقاط، بارك الله فيك'); render(); }
    else if (r) { const x = T.rw[+r.dataset.tr]; if (bal() >= x.c) { T.log.push({ w: 'استبدال: ' + x.n, p: -x.c, d: getTodayISO() }); save(); showToast('بالهنا والشفا، تستاهل'); render(); } }
    else if (e.target.id === 'trAdd') { const n = document.getElementById('trName').value.trim(), c = +document.getElementById('trCost').value; if (n && c > 0) { T.rw.push({ n, c }); save(); render(); } }
  });
  document.querySelector('.seg-tab[data-tab="teacherZone"]')?.addEventListener('click', render);
})();


/* ===== تقسيم «المزيد» لمجموعات + الأكثر استخدامًا ===== */
(function () {
  const g = document.querySelector('#bnSheet .bn-more-grid'); if (!g) return;
  const it = {}; g.querySelectorAll('.bn-more-item').forEach(b => it[b.dataset.go] = b);
  const G = [['الحلقة', ['tasksZone', 'pointsZone', 'curriculaZone', 'attendance', 'dailySchedule'], true], ['العبادة', ['prayerTimes', 'hisnZone', 'mushafZone'], false], ['أدوات', ['teacherZone', 'backupTools', 'trashZone', 'waterModal', 'tour'], false]];
  const FK = 'quran_platform_morefav'; let fav; try { fav = JSON.parse(safeStorageGet(FK) || '{}') || {}; } catch (e) { fav = {}; }
  const wrap = document.createElement('div'); wrap.id = 'bnFav'; wrap.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px';
  g.innerHTML = ''; g.style.display = 'block'; g.appendChild(wrap);
  G.forEach(([t, ks, open]) => {
    const d = document.createElement('details'); d.open = open; d.style.cssText = 'margin-bottom:8px';
    d.innerHTML = '<summary style="font-weight:700;padding:8px 4px;cursor:pointer">' + t + '</summary><div class="bn-more-grid"></div>';
    ks.forEach(k => it[k] && d.querySelector('.bn-more-grid').appendChild(it[k])); g.appendChild(d);
  });
  Object.keys(it).forEach(k => { if (!it[k].parentNode.closest('details')) g.appendChild(it[k]); });
  function favs() {
    const top = Object.keys(fav).filter(k => it[k]).sort((a, b) => fav[b] - fav[a]).slice(0, 3);
    wrap.innerHTML = top.length ? '<span style="width:100%;font-size:.85em;opacity:.8">الأكثر استخدامًا</span>' : '';
    top.forEach(k => { const b = document.createElement('button'); b.type = 'button'; b.className = 'secondary'; b.textContent = it[k].textContent.trim(); b.onclick = () => it[k].click(); wrap.appendChild(b); });
  }
  Object.keys(it).filter(k => k !== 'tour').forEach(k => it[k].addEventListener('click', () => { try { fav = JSON.parse(safeStorageGet(FK) || '{}') || {}; } catch (e) { fav = {}; } fav[k] = (fav[k] || 0) + 1; safeStorageSet(FK, JSON.stringify(fav)); favs(); }));
  favs();
})();

/* v94: عناوين الأعمدة تتنسخ تلقائيًا لكل خلية لتظهر كعناوين في كروت الموبايل */
(function setupCardLabels(){
  const IDS = ['studentsTotalTable','attTable','absenceLogTable'];
  const FIX = { 'م': 'الرقم' };
  IDS.forEach(id => {
    const table = document.getElementById(id);
    if (!table || !table.tBodies[0]) return;
    const heads = [...table.querySelectorAll('thead th')].map(th => {
      const t = th.textContent.trim();
      return FIX[t] || t;
    });
    let busy = false;
    const apply = () => {
      if (busy) return; busy = true;
      table.tBodies[0].querySelectorAll('tr').forEach(tr => {
        [...tr.cells].forEach((td, i) => {
          if (td.colSpan > 1) return;
          if (heads[i] && td.dataset.label !== heads[i]) td.dataset.label = heads[i];
        });
      });
      busy = false;
    };
    new MutationObserver(apply).observe(table.tBodies[0], { childList: true, subtree: true });
    apply();
  });
})();

/* ===== v107: أصوات التطبيق (WebAudio مولَّدة، بدون ملفات، أوفلاين) =====
   الشكل: ناعم / مرح / صامت، ومستوى الصوت. الإعدادات في نافذة الألوان. */
function sndMode() { const m = safeStorageGet(SND.modeKey); return m === 'fun' || m === 'off' || m === 'soft' ? m : 'auto'; }
function sndEff() {
  const m = sndMode(); if (m !== 'auto') return m;
  const th = document.body.getAttribute('data-th');
  return th === 'material' || th === 'butterfly' || th === 'moonmint' || th === 'notebook' || th === 'kawaii' || th === 'clouds' || th === 'balloons' || th === 'joy' || th === 'fireworks' ? 'fun' : 'soft';
}
function sndVol() { const v = parseFloat(safeStorageGet(SND.volKey)); return isFinite(v) ? Math.min(1, Math.max(0.1, v)) : 0.6; }
function sndMaster(c) {
  if (!c.__tbm) { c.__tbm = c.createGain(); c.__tbm.connect(c.destination); }
  c.__tbm.gain.value = sndVol();
  return c.__tbm;
}
function sndTone(c, f, t0, dur, type, vol) {
  const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + t0;
  o.type = type; o.frequency.value = f; o.connect(g); g.connect(sndMaster(c));
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.start(t); o.stop(t + dur + 0.03);
}
function tbSnd(kind) {
  const mode = sndEff(); if (mode === 'off') return;
  const c = gmAC(); if (!c) return;
  const fun = mode === 'fun', ty = fun ? 'triangle' : 'sine';
  const N = (arr, step, dur, vol) => arr.forEach((f, i) => sndTone(c, f, i * step, dur, ty, vol));
  try {
    if (kind === 'done') fun ? N([523, 659, 784], 0.09, 0.2, 0.2) : N([660, 880], 0.1, 0.22, 0.16);
    else if (kind === 'absent') fun ? N([392, 294], 0.12, 0.22, 0.18) : N([330], 0, 0.35, 0.14);
    else if (kind === 'later') N([523], 0, 0.25, fun ? 0.18 : 0.13);
    else if (kind === 'pay') N([988, 1319], 0.08, fun ? 0.3 : 0.25, fun ? 0.2 : 0.14);
    else if (kind === 'del') N([440, 330], 0.08, 0.16, fun ? 0.18 : 0.12);
    else if (kind === 'restore') N([440, 587], 0.08, 0.18, fun ? 0.18 : 0.12);
    else if (kind === 'cheer') { N([523, 659, 784, 1047], 0.1, 0.24, fun ? 0.22 : 0.15); [784, 1047, 1319].forEach(f => sndTone(c, f, 0.5, 0.8, 'sine', fun ? 0.12 : 0.08)); }
    else if (kind === 'dayDone') { N([523, 659, 784, 1047, 1319], 0.11, 0.26, fun ? 0.22 : 0.15); }
    else if (kind === 'tab') sndTone(c, fun ? 900 : 1300, 0, 0.04, ty, fun ? 0.07 : 0.04);
  } catch (e) {}
}
/* ربط الأصوات بالأحداث الموجودة بدون تغيير منطقها */
(function () {
  const wrap = (name, fn) => { const orig = window[name]; if (typeof orig !== 'function') return; window[name] = function () { const r = orig.apply(this, arguments); try { fn.apply(null, arguments); } catch (e) {} return r; }; };
  wrap('markTodayStatus', (n, f, t, st) => tbSnd(st === 'تم' ? 'done' : st === 'غائب' ? 'absent' : 'later'));
  wrap('addToTrash', () => tbSnd('del'));
  wrap('restoreTrashItem', () => tbSnd('restore'));
  wrap('confirmStudentPayment', () => tbSnd('pay'));
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('.seg-tab,.bn-item')) tbSnd('tab'); }, true);
  const modes = document.getElementById('sndModes'), vol = document.getElementById('sndVol'), tests = document.getElementById('sndTests');
  const mark = () => { const m = sndMode(); document.querySelectorAll('#sndModes button').forEach(b => { const on = b.dataset.snd === m; b.classList.toggle('sel', on); b.setAttribute('aria-checked', on ? 'true' : 'false'); }); };
  if (modes) modes.addEventListener('click', e => { const b = e.target.closest('button[data-snd]'); if (!b) return; safeStorageSet(SND.modeKey, b.dataset.snd); mark(); tbSnd('done'); });
  if (vol) { vol.value = Math.round(sndVol() * 100); vol.addEventListener('input', () => safeStorageSet(SND.volKey, String(vol.value / 100))); vol.addEventListener('change', () => tbSnd('done')); }
  if (tests) tests.addEventListener('click', e => { const b = e.target.closest('button[data-t]'); if (b) tbSnd(b.dataset.t); });
  mark();
  /* التسميع: حالة التسميع أو الإتقان */
  const rp = document.getElementById('recitationPlan');
  if (rp) rp.addEventListener('change', e => {
    const el = e.target; if (!el || el.tagName !== 'SELECT') return;
    const v = el.value;
    if (v === 'سمّع' || v === 'حافظ') tbSnd('done');
    else if (v === 'لم يسمّع' || v === 'مش حافظ') tbSnd('absent');
    else if (v === 'إعادة') tbSnd('later');
  });
  /* الغياب السريع: الصوت لو اتسجّل فعلًا */
  const _qa = window.recordQuickAbsence;
  if (typeof _qa === 'function') window.recordQuickAbsence = function () {
    let n0 = 0; try { n0 = readAbsenceLog().length; } catch (e) {}
    const r = _qa.apply(this, arguments);
    try { if (readAbsenceLog().length > n0) tbSnd('absent'); } catch (e) {}
    return r;
  };
  /* تحقيق هدف المجموعة */
  document.addEventListener('click', e => {
    if (e.target.closest && e.target.closest('[data-gclaim]')) tbSnd('cheer');
  }, true);
  /* إنهاء اليوم: كل حصص اليوم اتسجّلت (تم أو غائب)، مرة واحدة في اليوم */
  const _mt = window.markTodayStatus;
  if (typeof _mt === 'function') window.markTodayStatus = function (n, f, t, st) {
    const r = _mt.apply(this, arguments);
    try {
      const iso = getTodayISO(), rows = readRows('appt').filter(x => x[4] === iso && String(x[0] || '').trim());
      const key = 'tibyan_snd_dayDone_' + iso;
      if (rows.length >= 2 && !safeStorageGet(key) && rows.every(x => x[7] === 'تم' || isAbsentStatus(x[7])) && rows.some(x => x[7] === 'تم')) {
        safeStorageSet(key, '1'); setTimeout(() => tbSnd('dayDone'), 650);
      }
    } catch (e) {}
    return r;
  };
})();

(function () {
  const tabs = document.getElementById('popTabs'); if (!tabs) return;
  tabs.addEventListener('click', e => {
    const b = e.target.closest('button[data-pt]'); if (!b) return;
    tabs.querySelectorAll('button').forEach(x => { const on = x === b; x.classList.toggle('sel', on); x.setAttribute('aria-selected', on ? 'true' : 'false'); });
    document.querySelectorAll('#palPop [data-pane]').forEach(p => { p.hidden = p.dataset.pane !== b.dataset.pt; });
  });
})();

/* ===== v107: الزر السريع في الشريط السفلي ===== */
(function () {
  const btn = document.getElementById('bnQuick'), menu = document.getElementById('qaMenu'), back = document.getElementById('qaBack');
  if (!btn || !menu || !back) return;
  const setQ = open => { menu.hidden = !open; back.hidden = !open; btn.setAttribute('aria-expanded', String(open)); };
  const tab = t => document.querySelector('.seg-tab[data-tab="' + t + '"]')?.click();
  const acts = {
    today: () => { tab('dailySchedule'); },
    absent: () => { tab('attendance'); setTimeout(() => { const i = document.getElementById('quickAbsentName'); if (i) { i.scrollIntoView({ block: 'center', behavior: 'smooth' }); i.focus(); } }, 220); },
    student: () => { if (typeof openAddStudentDialog === 'function') openAddStudentDialog(); },
    recite: () => { tab('recitationPlan'); setTimeout(() => document.getElementById('btnAddPlan')?.click(), 220); }
  };
  btn.addEventListener('click', () => { const o = menu.hidden; setQ(o); try { tbSnd('tab'); } catch (e) {} });
  back.addEventListener('click', () => setQ(false));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') setQ(false); });
  menu.addEventListener('click', e => {
    const b = e.target.closest('button[data-qa]'); if (!b) return;
    setQ(false); try { tbSnd('tab'); } catch (er) {}
    window.scrollTo({ top: 0, behavior: window.innerWidth >= 900 ? 'auto' : 'smooth' }); acts[b.dataset.qa] && acts[b.dataset.qa]();
  });
  document.querySelectorAll('.seg-tab,.bn-item').forEach(t => t.addEventListener('click', () => setQ(false)));
  /* «الماء» في المزيد يفتح نافذة الماء */
  document.querySelector('#bnSheet [data-go="waterModal"]')?.addEventListener('click', () => document.getElementById('btnOpenWaterModal')?.click());
})();

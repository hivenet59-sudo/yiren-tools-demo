const APP = 'ELDER';
const FREE_MEDS = 2;
const FREE_CONTACTS = 1;
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

const SLOT_TIMES = { 早上: '08:00', 中午: '12:00', 晚上: '18:00', 睡前: '21:30' };
const SLOT_ORDER = ['早上', '中午', '晚上', '睡前'];

const state = {
  meds: JSON.parse(localStorage.getItem('elder.meds') || '[]'),
  contacts: JSON.parse(localStorage.getItem('elder.contacts') || '[]'),
  checkins: JSON.parse(localStorage.getItem('elder.checkins') || '[]'),
  notifyTimer: null,
};

function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('show'), 2600);
}

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function nowTime() {
  return new Date().toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' });
}

function save() {
  localStorage.setItem('elder.meds', JSON.stringify(state.meds));
  localStorage.setItem('elder.contacts', JSON.stringify(state.contacts));
  localStorage.setItem('elder.checkins', JSON.stringify(state.checkins.slice(-365)));
}

function renderCheckin() {
  const today = todayKey();
  const last = state.checkins[state.checkins.length - 1];
  const done = last && last.date === today;
  $('#checkinStatus').textContent = done ? '今天已经报过平安了' : '今天还没报平安';
  $('#checkinBtn').disabled = done;
  $('#checkinBtn').textContent = done ? '今天已报平安' : '我今天很好';
  $('#checkinNote').textContent = last ? `上次：${last.date} ${last.time}` : '点一下按钮，家人就知道你今天很好。';
}

function checkin() {
  const today = todayKey();
  if (state.checkins.some((item) => item.date === today)) return;
  state.checkins.push({ date: today, time: nowTime() });
  save();
  renderCheckin();
  renderHistory();
  toast('已记下：今天很好');
  speak('已记下，今天很好。');
}

function renderMeds() {
  const today = todayKey();
  const sorted = state.meds.slice().sort((a, b) => SLOT_ORDER.indexOf(a.slot) - SLOT_ORDER.indexOf(b.slot));
  $('#medList').innerHTML = sorted.length
    ? sorted.map((med) => {
        const done = (med.takenDates || []).includes(today);
        return `<div class="med ${done ? 'done' : ''}">
          <span class="time-tag">${med.slot}<br>${SLOT_TIMES[med.slot]}</span>
          <span class="info"><span class="name">${escapeHtml(med.name)}</span><span class="dose">${escapeHtml(med.dose || '按医嘱')}</span></span>
          <button data-take="${med.id}">${done ? '已吃' : '吃过了'}</button>
          <button data-del-med="${med.id}" style="padding:8px 10px;font-size:13px">删</button>
        </div>`;
      }).join('')
    : '';
  $('#medEmpty').classList.toggle('hide', sorted.length > 0);

  $$('[data-take]').forEach((btn) => {
    btn.onclick = () => {
      const med = state.meds.find((item) => item.id === btn.dataset.take);
      if (!med) return;
      const dates = new Set(med.takenDates || []);
      if (dates.has(today)) dates.delete(today); else dates.add(today);
      med.takenDates = Array.from(dates);
      save();
      renderMeds();
    };
  });
  $$('[data-del-med]').forEach((btn) => {
    btn.onclick = () => {
      state.meds = state.meds.filter((item) => item.id !== btn.dataset.delMed);
      save();
      renderMeds();
    };
  });

  $('#medLocked').classList.toggle('hide', LICENSE.isPro(APP) || state.meds.length < FREE_MEDS);
}

function addMed() {
  const name = $('#medName').value.trim();
  if (!name) { toast('先写药名'); return; }
  if (!LICENSE.isPro(APP) && state.meds.length >= FREE_MEDS) {
    toast('免费版最多 2 种药');
    openPro();
    return;
  }
  state.meds.push({
    id: String(Date.now()),
    name,
    dose: $('#medDose').value.trim(),
    slot: $('#medSlot').value,
    takenDates: [],
  });
  $('#medName').value = '';
  $('#medDose').value = '';
  save();
  renderMeds();
  toast('已添加');
}

function renderContacts() {
  $('#contactList').innerHTML = state.contacts.length
    ? state.contacts.map((contact, index) => `
        <div class="contact">
          <span>${escapeHtml(contact.name || '家人')}</span>
          <span class="row">
            <a href="tel:${escapeHtml(contact.phone)}">${escapeHtml(contact.phone)}</a>
            <button class="btn small ghost" data-del-contact="${index}">删</button>
          </span>
        </div>`).join('')
    : '<p class="empty">还没有家人电话。</p>';

  $$('[data-del-contact]').forEach((btn) => {
    btn.onclick = () => {
      state.contacts.splice(Number(btn.dataset.delContact), 1);
      save();
      renderContacts();
    };
  });

  $('#contactLocked').classList.toggle('hide', LICENSE.isPro(APP) || state.contacts.length < FREE_CONTACTS);
}

function addContact() {
  const name = $('#contactName').value.trim() || '家人';
  const phone = $('#contactPhone').value.trim();
  if (!phone) { toast('先写电话号码'); return; }
  if (!LICENSE.isPro(APP) && state.contacts.length >= FREE_CONTACTS) {
    toast('免费版 1 位家人');
    openPro();
    return;
  }
  state.contacts.push({ name, phone });
  $('#contactName').value = '';
  $('#contactPhone').value = '';
  save();
  renderContacts();
}

function renderHistory() {
  const list = state.checkins.slice().reverse();
  const pro = LICENSE.isPro(APP);
  const visible = pro ? list : list.slice(0, 1);
  $('#history').innerHTML = visible.length
    ? visible.map((item) => `<div class="row-item"><span>${item.date}</span><strong>${item.time}</strong></div>`).join('')
    : '<p class="empty">还没有记录。</p>';
  $('#historyLocked').classList.toggle('hide', pro);
}

function speak(text) {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = 'zh-CN';
  utter.rate = 0.9;
  window.speechSynthesis.speak(utter);
}

function speakMeds() {
  const today = todayKey();
  if (!state.meds.length) { speak('还没有添加药品。'); return; }
  const parts = SLOT_ORDER
    .map((slot) => {
      const meds = state.meds.filter((med) => med.slot === slot);
      if (!meds.length) return '';
      return `${slot} ${meds.map((med) => `${med.name}${med.dose ? '，' + med.dose : ''}${(med.takenDates || []).includes(today) ? '，已吃' : ''}`).join('；')}`;
    })
    .filter(Boolean);
  speak(`今天的药：${parts.join('。')}。`);
}

function speakStatus() {
  const last = state.checkins[state.checkins.length - 1];
  if (!last) { speak('还没有报平安。'); return; }
  speak(`我最近一次报平安是 ${last.date} ${last.time}。今天${last.date === todayKey() ? '已经报过了' : '还没报'}。`);
}

async function enableNotify() {
  if (!('Notification' in window)) { toast('这个浏览器不支持通知'); return; }
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') { toast('没有获得通知权限'); return; }
  $('#notifyNote').textContent = '到点会弹出提醒。网页需要保持打开，锁屏后可能收不到。';
  startNotifyLoop();
  new Notification('安心本', { body: '提醒已开启。到点会通知你吃药。' });
}

function startNotifyLoop() {
  clearInterval(state.notifyTimer);
  state.notifyTimer = setInterval(() => {
    if (!('Notification' in window) || Notification.permission !== 'granted') return;
    const now = nowTime();
    const today = todayKey();
    state.meds.forEach((med) => {
      if (SLOT_TIMES[med.slot] !== now) return;
      if ((med.takenDates || []).includes(today)) return;
      new Notification(`该吃药了：${med.name}`, { body: med.dose || '按医嘱服用', tag: `med-${med.id}-${today}` });
    });
  }, 30000);
}

function escapeHtml(text) {
  return String(text || '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]));
}

const pro = LICENSE.wire(APP, {
  modal: $('#proModal'),
  input: $('#licenseInput'),
  activate: $('#activateBtn'),
  close: $('#closeProBtn'),
  openers: [$('#proBtn')],
  onChange: (isPro) => {
    if (isPro) toast('已解锁 Pro');
    renderMeds();
    renderContacts();
    renderHistory();
  },
});

function openPro() { pro.open(); }

$('#checkinBtn').onclick = checkin;
$('#addMedBtn').onclick = addMed;
$('#addContactBtn').onclick = addContact;
$('#speakBtn').onclick = speakMeds;
$('#speakStatusBtn').onclick = speakStatus;
$('#notifyBtn').onclick = enableNotify;

if ('Notification' in window && Notification.permission === 'granted') startNotifyLoop();

renderCheckin();
renderMeds();
renderContacts();
renderHistory();

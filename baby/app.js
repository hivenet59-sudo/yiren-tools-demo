const APP = 'BABY';
const FREE_DAYS_KEEP = 7;
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

const TYPE_META = {
  nurse: { icon: '🤱', label: '亲喂' },
  bottle: { icon: '🍼', label: '瓶喂' },
  sleep: { icon: '🌙', label: '睡眠' },
  diaper: { icon: '💧', label: '尿布' },
  growth: { icon: '📏', label: '身高体重' },
};

const state = {
  events: JSON.parse(localStorage.getItem('baby.events') || '[]'),
  timer: JSON.parse(localStorage.getItem('baby.timer') || 'null'),
  interval: null,
};

function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('show'), 2400);
}

function save() {
  if (!LICENSE.isPro(APP)) {
    const cutoff = Date.now() - FREE_DAYS_KEEP * 86400000;
    state.events = state.events.filter((event) => event.at >= cutoff);
  }
  localStorage.setItem('baby.events', JSON.stringify(state.events));
}

function escapeHtml(text) {
  return String(text || '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]));
}

function pad(value) { return String(value).padStart(2, '0'); }

function fmtDuration(minutes) {
  const total = Math.max(0, Math.round(minutes));
  if (total >= 60) return `${Math.floor(total / 60)} 小时 ${total % 60} 分`;
  return `${total} 分钟`;
}

function fmtClock(ms) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  return hours ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`;
}

function dateKey(ts) {
  const date = new Date(ts);
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function dayLabel(key) {
  const today = dateKey(Date.now());
  const yesterday = dateKey(Date.now() - 86400000);
  if (key === today) return '今天';
  if (key === yesterday) return '昨天';
  const [, month, day] = key.split('-');
  return `${Number(month)} 月 ${Number(day)} 日`;
}

function detail(event) {
  switch (event.type) {
    case 'nurse': return `亲喂 ${event.side === '左' ? '左侧' : '右侧'} · ${fmtDuration(event.minutes)}`;
    case 'bottle': return `瓶喂 ${event.ml} ml`;
    case 'sleep': return `睡眠 ${fmtDuration(event.minutes)}`;
    case 'diaper': return `尿布 · ${event.kind}`;
    case 'growth': {
      const parts = [];
      if (event.weight) parts.push(`${event.weight} kg`);
      if (event.height) parts.push(`${event.height} cm`);
      return `身高体重 · ${parts.join(' / ')}`;
    }
    default: return '';
  }
}

function addEvent(event) {
  state.events.unshift({ id: `${Date.now()}-${Math.random().toString(16).slice(2, 6)}`, ...event });
  save();
  render();
}

function startTimer(type, side) {
  if (state.timer) { toast('已经有一个计时在进行'); return; }
  state.timer = { type, side: side || '', start: Date.now() };
  localStorage.setItem('baby.timer', JSON.stringify(state.timer));
  renderTimer();
  toast(type === 'sleep' ? '开始记录睡眠' : `开始亲喂（${side}）`);
}

function stopTimer() {
  if (!state.timer) return;
  const minutes = Math.max(1, Math.round((Date.now() - state.timer.start) / 60000));
  if (state.timer.type === 'nurse') {
    addEvent({ type: 'nurse', side: state.timer.side || '左', minutes, at: Date.now() });
  } else {
    addEvent({ type: 'sleep', minutes, at: Date.now() });
  }
  cancelTimer();
  toast('已保存');
}

function cancelTimer() {
  state.timer = null;
  localStorage.removeItem('baby.timer');
  clearInterval(state.interval);
  state.interval = null;
  renderTimer();
}

function renderTimer() {
  const running = Boolean(state.timer);
  $('#timerRunning').classList.toggle('hide', !running);
  $('#timerIdle').classList.toggle('hide', running);
  $('#timerDisplay').classList.toggle('running', running);
  $('#timerLabel').textContent = running
    ? (state.timer.type === 'sleep' ? '睡眠计时中' : '亲喂计时中')
    : '点一下开始计时';
  $('#timerSide').classList.toggle('hide', !running);
  $('#timerSide').textContent = running && state.timer.side ? `${state.timer.side}侧` : '';
  clearInterval(state.interval);
  state.interval = null;
  const tick = () => {
    if (!state.timer) return;
    $('#timerDisplay').textContent = fmtClock(Date.now() - state.timer.start);
  };
  if (running) {
    tick();
    state.interval = setInterval(tick, 1000);
  } else {
    $('#timerDisplay').textContent = '00:00';
  }
}

function totalsForToday() {
  const today = dateKey(Date.now());
  const totals = { nurse: 0, bottle: 0, sleep: 0, diaper: 0 };
  state.events.forEach((event) => {
    if (dateKey(event.at) !== today) return;
    if (event.type === 'nurse') totals.nurse += event.minutes;
    if (event.type === 'bottle') totals.bottle += event.ml;
    if (event.type === 'sleep') totals.sleep += event.minutes;
    if (event.type === 'diaper') totals.diaper += 1;
  });
  return totals;
}

function renderSummary() {
  const totals = totalsForToday();
  $('#sumNurse').innerHTML = `${totals.nurse}<small>分</small>`;
  $('#sumBottle').innerHTML = `${totals.bottle}<small>ml</small>`;
  $('#sumSleep').innerHTML = `${totals.sleep}<small>分</small>`;
  $('#sumDiaper').innerHTML = `${totals.diaper}<small>次</small>`;
  $('#todayHint').textContent = state.events.length ? `共 ${state.events.length} 条记录` : '还没有记录';
}

function renderEvents() {
  const groups = {};
  state.events.forEach((event) => {
    const key = dateKey(event.at);
    (groups[key] = groups[key] || []).push(event);
  });
  const keys = Object.keys(groups).sort().reverse();
  $('#events').innerHTML = keys.length
    ? keys.map((key) => `
        <div class="day-label">${dayLabel(key)}</div>
        ${groups[key].map((event) => {
          const meta = TYPE_META[event.type] || { icon: '·', label: '' };
          const time = new Date(event.at).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false });
          return `
            <div class="event">
              <span class="icon">${meta.icon}</span>
              <div class="body">${escapeHtml(detail(event))}<div class="time">${time}</div></div>
              <button class="del" data-del="${event.id}">删除</button>
            </div>`;
        }).join('')}`).join('')
    : '<div class="card"><p class="tiny" style="margin:0">今天还没有记录。点上面的按钮开始。</p></div>';

  $$('[data-del]').forEach((btn) => {
    btn.onclick = () => {
      state.events = state.events.filter((event) => event.id !== btn.dataset.del);
      save();
      render();
    };
  });

  $('#historyLocked').classList.toggle('hide', LICENSE.isPro(APP));
  $('#historyHint').textContent = LICENSE.isPro(APP) ? `${state.events.length} 条` : `保留 ${FREE_DAYS_KEEP} 天 · ${state.events.length} 条`;
}

function render() {
  renderSummary();
  renderEvents();
}

function addBottle() {
  const ml = Number($('#bottleMl').value);
  if (!ml || ml <= 0) { toast('先填奶量'); return; }
  addEvent({ type: 'bottle', ml: Math.round(ml), at: Date.now() });
  $('#bottleMl').value = '';
  toast('已记瓶喂');
}

function addGrowth() {
  const weight = Number($('#weight').value) || 0;
  const height = Number($('#height').value) || 0;
  if (!weight && !height) { toast('体重或身高填一个'); return; }
  addEvent({ type: 'growth', weight, height, at: Date.now() });
  $('#weight').value = '';
  $('#height').value = '';
  toast('已记录');
}

function exportCsv() {
  if (!LICENSE.isPro(APP)) { openPro(); return; }
  const rows = [['日期时间', '类型', '详情']];
  state.events.slice().sort((a, b) => b.at - a.at).forEach((event) => {
    const date = new Date(event.at);
    const stamp = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
    rows.push([stamp, TYPE_META[event.type].label, detail(event)]);
  });
  const csv = '﻿' + rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\r\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${$('#babyName').value.trim() || '宝宝'}喂养记录.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}

const pro = LICENSE.wire(APP, {
  modal: $('#proModal'),
  input: $('#licenseInput'),
  activate: $('#activateBtn'),
  close: $('#closeProBtn'),
  openers: [$('#proBtn')],
  onChange: (isPro) => {
    if (isPro) { toast('已解锁 Pro'); save(); }
    render();
  },
});

function openPro() { pro.open(); }

$('#babyName').value = localStorage.getItem('baby.name') || '';
$('#babyName').addEventListener('input', () => localStorage.setItem('baby.name', $('#babyName').value));
$('#stopTimerBtn').onclick = stopTimer;
$('#cancelTimerBtn').onclick = cancelTimer;
$('#bottleBtn').onclick = addBottle;
$('#growthBtn').onclick = addGrowth;
$('#exportBtn').onclick = exportCsv;
$$('[data-start]').forEach((btn) => {
  btn.onclick = () => startTimer(btn.dataset.start, btn.dataset.side);
});
$$('[data-diaper]').forEach((btn) => {
  btn.onclick = () => {
    addEvent({ type: 'diaper', kind: btn.dataset.diaper, at: Date.now() });
    toast('已记录尿布');
  };
});

save();
renderTimer();
render();

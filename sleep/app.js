const APP = 'SLEEP';
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

const LAYERS = [
  { id: 'rain', name: '雨声', base: 0.55, pro: false },
  { id: 'brown', name: '棕噪音', base: 0.6, pro: false },
  { id: 'fan', name: '风扇', base: 0.4, pro: false },
  { id: 'waves', name: '海浪', base: 0.55, pro: true },
  { id: 'pad', name: '暖 pad', base: 0.3, pro: true },
];

const state = {
  volumes: JSON.parse(localStorage.getItem('sleep.volumes') || 'null') || { rain: 45, brown: 0, fan: 35, waves: 0, pad: 0 },
  timerMinutes: 0,
  timerEnd: 0,
  startedAt: 0,
  playing: false,
  ctx: null,
  master: null,
  nodes: {},
  sources: [],
  tick: null,
};

function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('show'), 2400);
}

function saveVolumes() {
  localStorage.setItem('sleep.volumes', JSON.stringify(state.volumes));
}

function makeNoiseBuffer(ctx, brown = false) {
  const length = ctx.sampleRate * 3;
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < length; i += 1) {
    const white = Math.random() * 2 - 1;
    if (brown) {
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.5;
    } else {
      data[i] = white;
    }
  }
  return buffer;
}

function ensureAudio() {
  if (state.ctx) return;
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  state.ctx = ctx;
  state.master = ctx.createGain();
  state.master.gain.value = 0;
  state.master.connect(ctx.destination);

  const white = makeNoiseBuffer(ctx, false);
  const brown = makeNoiseBuffer(ctx, true);

  const addNoise = (id, buffer, filterType, frequency, q) => {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = frequency;
    if (q) filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.value = 0;
    source.connect(filter).connect(gain).connect(state.master);
    source.start();
    state.nodes[id] = { gain, source };
    state.sources.push(source);
  };

  addNoise('rain', white, 'bandpass', 1300, 0.55);
  addNoise('brown', brown, 'lowpass', 520, 0);
  addNoise('fan', white, 'lowpass', 460, 0);
  addNoise('waves', brown, 'lowpass', 700, 0);

  const padGain = ctx.createGain();
  padGain.gain.value = 0.9;
  const padFilter = ctx.createBiquadFilter();
  padFilter.type = 'lowpass';
  padFilter.frequency.value = 900;
  padGain.connect(padFilter).connect(state.master);
  const padLayer = ctx.createGain();
  padLayer.gain.value = 0;
  padFilter.connect(padLayer);
  [130.81, 164.81, 196.0].forEach((freq) => {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const oscGain = ctx.createGain();
    oscGain.gain.value = 0.12;
    osc.connect(oscGain).connect(padGain);
    osc.start();
    state.sources.push(osc);
  });
  state.nodes.pad = { gain: padLayer };
}

function applyVolumes() {
  if (!state.ctx) return;
  LAYERS.forEach((layer) => {
    const node = state.nodes[layer.id];
    if (!node) return;
    const value = Number(state.volumes[layer.id]) || 0;
    const target = (value / 100) * layer.base;
    node.gain.gain.setTargetAtTime(target, state.ctx.currentTime, 0.08);
  });
}

async function togglePlay() {
  ensureAudio();
  const ctx = state.ctx;
  if (ctx.state === 'suspended') await ctx.resume();

  if (!state.playing) {
    applyVolumes();
    state.master.gain.cancelScheduledValues(ctx.currentTime);
    state.master.gain.setTargetAtTime(1, ctx.currentTime, 0.4);
    state.startedAt = Date.now();
    state.playing = true;
    if (state.timerMinutes) {
      state.timerEnd = Date.now() + state.timerMinutes * 60000;
    }
    $('#playBtn').textContent = '❚❚';
    $('#playBtn').classList.add('playing');
    $('#statusText').textContent = state.timerMinutes ? `${state.timerMinutes} 分钟后自动停止` : '正在播放';
    startTick();
  } else {
    stopPlayback(false);
  }
}

function stopPlayback(auto) {
  if (!state.playing) return;
  const ctx = state.ctx;
  state.playing = false;
  state.master.gain.cancelScheduledValues(ctx.currentTime);
  state.master.gain.setTargetAtTime(0, ctx.currentTime, auto ? 3 : 0.3);
  const minutes = Math.round((Date.now() - state.startedAt) / 60000);
  if (minutes >= 1) recordSession(minutes);
  state.startedAt = 0;
  state.timerEnd = 0;
  $('#playBtn').textContent = '▶';
  $('#playBtn').classList.remove('playing');
  $('#statusText').textContent = auto ? '定时结束，晚安' : '已暂停';
  clearInterval(state.tick);
  state.tick = null;
  renderClock();
}

function startTick() {
  clearInterval(state.tick);
  state.tick = setInterval(() => {
    if (!state.playing) return;
    if (state.timerEnd && Date.now() >= state.timerEnd) {
      stopPlayback(true);
      return;
    }
    renderClock();
  }, 1000);
  renderClock();
}

function renderClock() {
  const el = $('#clock');
  if (state.playing && state.timerEnd) {
    const left = Math.max(0, state.timerEnd - Date.now());
    const minutes = Math.floor(left / 60000);
    const seconds = Math.floor((left % 60000) / 1000);
    el.textContent = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  } else if (state.playing) {
    const seconds = Math.floor((Date.now() - state.startedAt) / 1000);
    el.textContent = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
  } else {
    el.textContent = '00:00';
  }
}

function renderLayers() {
  const pro = LICENSE.isPro(APP);
  $('#layers').innerHTML = LAYERS.map((layer) => {
    const locked = layer.pro && !pro;
    const value = Number(state.volumes[layer.id]) || 0;
    return `<div class="layer ${locked ? 'pro-locked' : ''}">
      <div class="layer-top">
        <span class="layer-name">${layer.name}${layer.pro ? '<span class="pro-tag">Pro</span>' : ''}</span>
        <span class="layer-value" data-value="${layer.id}">${value}%</span>
      </div>
      <input type="range" min="0" max="100" value="${value}" data-layer="${layer.id}" ${locked ? 'disabled' : ''}>
    </div>`;
  }).join('');

  $$('[data-layer]').forEach((input) => {
    input.oninput = () => {
      const id = input.dataset.layer;
      state.volumes[id] = Number(input.value);
      $(`[data-value="${id}"]`).textContent = `${input.value}%`;
      saveVolumes();
      if (state.ctx) applyVolumes();
    };
  });

  $('#layerLocked').classList.toggle('hide', pro);
}

function renderTimerChips() {
  const pro = LICENSE.isPro(APP);
  $$('[data-timer]').forEach((chip) => {
    const minutes = Number(chip.dataset.timer);
    chip.classList.toggle('active', minutes === state.timerMinutes);
    chip.onclick = () => {
      if (chip.dataset.pro && !pro) { openPro(); return; }
      state.timerMinutes = state.timerMinutes === minutes ? 0 : minutes;
      if (state.playing) {
        state.timerEnd = state.timerMinutes ? Date.now() + state.timerMinutes * 60000 : 0;
      }
      renderTimerChips();
      $('#statusText').textContent = state.playing
        ? (state.timerMinutes ? `${state.timerMinutes} 分钟后自动停止` : '正在播放')
        : '还没开始';
      renderClock();
    };
  });
}

function recordSession(minutes) {
  const sessions = JSON.parse(localStorage.getItem('sleep.sessions') || '[]');
  sessions.push({ end: Date.now(), minutes });
  localStorage.setItem('sleep.sessions', JSON.stringify(sessions.slice(-200)));
  renderSleep();
}

function renderSleep() {
  const sessions = JSON.parse(localStorage.getItem('sleep.sessions') || '[]');
  const days = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const day = new Date();
    day.setHours(0, 0, 0, 0);
    day.setDate(day.getDate() - offset);
    const next = new Date(day);
    next.setDate(next.getDate() + 1);
    const minutes = sessions
      .filter((item) => item.end >= day.getTime() && item.end < next.getTime())
      .reduce((sum, item) => sum + item.minutes, 0);
    days.push({ minutes, label: '日一二三四五六'[day.getDay()], today: offset === 0 });
  }
  const max = Math.max(30, ...days.map((day) => day.minutes));
  $('#sleepBars').innerHTML = days.map((day) => `
    <div class="sleep-bar-wrap">
      <div class="sleep-bar ${day.today ? 'today' : ''}" style="height:${Math.max(3, Math.round((day.minutes / max) * 72))}px" title="${day.minutes} 分钟"></div>
      <div class="sleep-label">${day.label}</div>
    </div>`).join('');
  const total = days.reduce((sum, day) => sum + day.minutes, 0);
  $('#sleepSummary').textContent = sessions.length
    ? `最近 7 晚共播放 ${Math.floor(total / 60)} 小时 ${total % 60} 分，按停止时记录。`
    : '还没有记录。点播放开始，停止后自动记一次。';
}

function renderMixes() {
  const mixes = JSON.parse(localStorage.getItem('sleep.mixes') || '[]');
  const pro = LICENSE.isPro(APP);
  $('#mixLocked').classList.toggle('hide', pro);
  $('#mixList').innerHTML = mixes.length
    ? mixes.map((mix, index) => `
        <div class="mix-item">
          <span>${escapeHtml(mix.name)}</span>
          <span class="row">
            <button class="btn small ghost" data-apply="${index}">使用</button>
            <button class="btn small ghost" data-del="${index}">删</button>
          </span>
        </div>`).join('')
    : '<p class="tiny">还没有保存的混音。</p>';

  $$('[data-apply]').forEach((btn) => {
    btn.onclick = () => {
      const mix = mixes[Number(btn.dataset.apply)];
      state.volumes = { ...mix.volumes };
      state.timerMinutes = mix.timer || 0;
      saveVolumes();
      renderLayers();
      renderTimerChips();
      if (state.ctx) applyVolumes();
      toast(`已切换到「${mix.name}」`);
    };
  });
  $$('[data-del]').forEach((btn) => {
    btn.onclick = () => {
      mixes.splice(Number(btn.dataset.del), 1);
      localStorage.setItem('sleep.mixes', JSON.stringify(mixes));
      renderMixes();
    };
  });
}

function saveMix() {
  if (!LICENSE.isPro(APP)) { openPro(); return; }
  const name = $('#mixName').value.trim() || '我的混音';
  const mixes = JSON.parse(localStorage.getItem('sleep.mixes') || '[]');
  mixes.push({ name, volumes: { ...state.volumes }, timer: state.timerMinutes });
  localStorage.setItem('sleep.mixes', JSON.stringify(mixes.slice(-12)));
  $('#mixName').value = '';
  renderMixes();
  toast('已保存');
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
    renderLayers();
    renderTimerChips();
    renderMixes();
  },
});

function openPro() { pro.open(); }

$('#playBtn').onclick = togglePlay;
$('#saveMixBtn').onclick = saveMix;

renderLayers();
renderTimerChips();
renderSleep();
renderMixes();

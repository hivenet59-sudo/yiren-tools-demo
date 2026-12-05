const APP = 'RITUAL';
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

const state = {
  merit: Number(localStorage.getItem('ritual.merit') || 0),
  auto: null,
  ctx: null,
  breathTimer: [],
  breathing: false,
  cycles: 0,
  pattern: '478',
};

const PATTERNS = {
  478: [['吸气', 4, 'inhale'], ['屏息', 7, 'hold'], ['呼气', 8, 'exhale']],
  box: [['吸气', 4, 'inhale'], ['屏息', 4, 'hold'], ['呼气', 4, 'exhale'], ['屏息', 4, 'hold']],
  426: [['吸气', 4, 'inhale'], ['屏息', 2, 'hold'], ['呼气', 6, 'exhale']],
};

function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('show'), 2400);
}

function audio() {
  if (!state.ctx) state.ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (state.ctx.state === 'suspended') state.ctx.resume();
  return state.ctx;
}

function tok() {
  const ctx = audio();
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(190, now);
  osc.frequency.exponentialRampToValueAtTime(70, now + 0.12);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.5, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.18);

  const buffer = ctx.createBuffer(1, ctx.sampleRate * 0.03, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const noise = ctx.createBufferSource();
  noise.buffer = buffer;
  const noiseGain = ctx.createGain();
  noiseGain.gain.value = 0.18;
  noise.connect(noiseGain).connect(ctx.destination);
  noise.start(now);
}

function popSound() {
  const ctx = audio();
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(620, now);
  osc.frequency.exponentialRampToValueAtTime(1080, now + 0.05);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.25, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.09);
}

function saveMerit() {
  localStorage.setItem('ritual.merit', String(state.merit));
}

function renderMerit() {
  $('#meritCount').textContent = state.merit;
  $('#fishHint').textContent = state.merit === 0
    ? '点一下，功德 +1。别问有什么用，问就是缓一缓。'
    : `已敲 ${state.merit} 下。慢一点，也没关系。`;
}

function knock(event) {
  state.merit += 1;
  saveMerit();
  renderMerit();
  tok();
  const plus = document.createElement('div');
  plus.className = 'float-plus';
  plus.textContent = '+1';
  const rect = $('#fishBtn').getBoundingClientRect();
  const x = (event && event.clientX) || rect.left + rect.width / 2;
  const y = (event && event.clientY) || rect.top + rect.height / 2;
  plus.style.left = `${x - 8}px`;
  plus.style.top = `${y - 20}px`;
  document.body.appendChild(plus);
  setTimeout(() => plus.remove(), 900);
  if (state.merit === 10 || state.merit === 50 || state.merit === 100) {
    toast(state.merit === 10 ? '十下，先喘口气' : state.merit === 50 ? '五十下，差不多了' : '一百下，去做点别的吧');
  }
}

function toggleAuto() {
  if (!LICENSE.isPro(APP)) { openPro(); return; }
  if (state.auto) {
    clearInterval(state.auto);
    state.auto = null;
    $('#autoBtn').textContent = '自动敲（Pro）';
    return;
  }
  state.auto = setInterval(() => knock(), 380);
  $('#autoBtn').textContent = '停止自动敲';
}

function resetFish() {
  state.merit = 0;
  saveMerit();
  renderMerit();
  toast('功德已清零');
}

function renderBubbles() {
  const grid = $('#bubbleGrid');
  grid.innerHTML = Array.from({ length: 48 }, () => '<button class="bubble" aria-label="泡泡"></button>').join('');
  let left = 48;
  $('#bubbleLeft').textContent = `还剩 ${left} 个`;
  $$('.bubble').forEach((bubble) => {
    bubble.onclick = () => {
      if (bubble.classList.contains('popped')) return;
      bubble.classList.add('popped');
      popSound();
      left -= 1;
      $('#bubbleLeft').textContent = left ? `还剩 ${left} 个` : '捏完了，舒服一点了吗';
    };
  });
}

function stopBreath() {
  state.breathing = false;
  state.breathTimer.forEach((timer) => clearTimeout(timer));
  state.breathTimer = [];
  const circle = $('#breathCircle');
  circle.className = 'breath-circle';
  $('#breathPhase').textContent = '准备';
  $('#breathStart').textContent = '开始';
}

function startBreath() {
  if (state.breathing) { stopBreath(); return; }
  state.breathing = true;
  state.cycles = 0;
  $('#breathStart').textContent = '停止';
  $('#breathCount').textContent = '已完成 0 轮';
  runCycle();
}

function runCycle() {
  if (!state.breathing) return;
  const steps = PATTERNS[state.pattern];
  const circle = $('#breathCircle');
  let elapsed = 0;
  steps.forEach(([label, seconds, mode]) => {
    state.breathTimer.push(setTimeout(() => {
      if (!state.breathing) return;
      $('#breathPhase').textContent = label;
      circle.className = `breath-circle ${mode}`;
      circle.style.transitionDuration = `${seconds}s`;
    }, elapsed * 1000));
    elapsed += seconds;
  });
  state.breathTimer.push(setTimeout(() => {
    if (!state.breathing) return;
    state.cycles += 1;
    $('#breathCount').textContent = `已完成 ${state.cycles} 轮`;
    runCycle();
  }, elapsed * 1000));
}

function renderPattern() {
  const select = $('#breathPattern');
  const option = select.options[select.selectedIndex];
  if (option.dataset.pro && !LICENSE.isPro(APP)) {
    select.value = '478';
    openPro();
    return;
  }
  state.pattern = select.value;
  const steps = PATTERNS[state.pattern];
  $('#breathTitle').textContent = state.pattern === '478' ? '4-7-8 呼吸' : state.pattern === 'box' ? '方块呼吸' : '4-2-6 放松';
  $('#breathHint').textContent = steps.map(([label, seconds]) => `${label} ${seconds} 秒`).join(' · ');
}

function wishes() {
  return JSON.parse(localStorage.getItem('ritual.wishes') || '[]');
}

function renderWishes() {
  const list = wishes();
  const pro = LICENSE.isPro(APP);
  $('#wishLocked').classList.toggle('hide', pro);
  $('#wishList').innerHTML = list.length
    ? list.slice().reverse().map((wish) => `
        <div class="wish">${escapeHtml(wish.text)}<span class="date">${wish.date}</span></div>`).join('')
    : '<p class="tiny">还没有愿望。写一个，挂在这里。</p>';
}

function addWish() {
  const text = $('#wishText').value.trim();
  if (!text) { toast('先写一句愿望'); return; }
  const list = wishes();
  if (!LICENSE.isPro(APP) && list.length >= 3) {
    openPro();
    return;
  }
  list.push({ text, date: new Date().toLocaleDateString('zh-CN') });
  localStorage.setItem('ritual.wishes', JSON.stringify(list.slice(-100)));
  $('#wishText').value = '';
  renderWishes();
  toast('挂上去了');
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
    renderWishes();
    $('#autoLocked').classList.toggle('hide', isPro);
  },
});

function openPro() { pro.open(); }

$$('.tabs button').forEach((btn) => {
  btn.onclick = () => {
    $$('.tabs button').forEach((item) => item.classList.toggle('active', item === btn));
    ['fish', 'bubble', 'breath', 'wish'].forEach((name) => {
      $(`#panel-${name}`).classList.toggle('hide', name !== btn.dataset.tab);
    });
  };
});

$('#fishBtn').onclick = (event) => knock(event);
$('#autoBtn').onclick = toggleAuto;
$('#resetFishBtn').onclick = resetFish;
$('#resetBubbles').onclick = renderBubbles;
$('#breathStart').onclick = startBreath;
$('#breathPattern').onchange = renderPattern;
$('#wishBtn').onclick = addWish;

renderMerit();
renderBubbles();
renderWishes();
$('#autoLocked').classList.toggle('hide', LICENSE.isPro(APP));

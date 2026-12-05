const APP = 'LIGHT';
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

const PRESETS = [
  { name: '冷白', color: '#EAF2FF' },
  { name: '自然', color: '#FFF8EE' },
  { name: '暖白', color: '#FFE9C9' },
  { name: '粉', color: '#FFE3E9' },
  { name: '青', color: '#E3F7F4' },
  { name: '紫', color: '#EFE6FF' },
];

const state = {
  color: '#FFF8EE',
  brightness: 100,
  grid: true,
  timer: 0,
  countdown: null,
  wakeLock: null,
  stream: null,
  countTimer: null,
};

function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('show'), 2400);
}

function mix(hex, ratio) {
  const num = parseInt(hex.slice(1), 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  const factor = 1 - ratio;
  return `rgb(${Math.round(r * factor)}, ${Math.round(g * factor)}, ${Math.round(b * factor)})`;
}

function apply() {
  const light = $('#light');
  const dim = ((100 - state.brightness) / 100) * 0.42;
  light.style.background = mix(state.color, dim);
  $('#grid').classList.toggle('hide', !state.grid);
  $('#brightnessValue').textContent = `${state.brightness}%`;
}

function renderSwatches() {
  $('#swatches').innerHTML = PRESETS.map((preset) => (
    `<button class="swatch ${state.color === preset.color ? 'active' : ''}" data-color="${preset.color}" title="${preset.name}" style="background:${preset.color}"></button>`
  )).join('') + `<button class="swatch" id="customSwatch" title="自定义（Pro）" style="background:conic-gradient(#f87171,#fbbf24,#34d399,#60a5fa,#a78bfa,#f87171)"></button>`;

  $$('[data-color]').forEach((btn) => {
    btn.onclick = () => {
      state.color = btn.dataset.color;
      renderSwatches();
      apply();
    };
  });
  $('#customSwatch').onclick = () => {
    if (!LICENSE.isPro(APP)) { openPro(); return; }
    const input = document.createElement('input');
    input.type = 'color';
    input.value = state.color;
    input.oninput = () => { state.color = input.value.toUpperCase(); apply(); };
    input.onchange = () => renderSwatches();
    input.click();
  };
}

async function start() {
  $('#stage').classList.remove('hide');
  apply();
  if (state.grid) $('#grid').classList.remove('hide');
  try {
    state.wakeLock = await navigator.wakeLock?.request('screen');
  } catch (_) { /* ignore */ }

  if (state.timer > 0) {
    let left = state.timer;
    $('#countdown').textContent = left;
    $('#countdown').classList.remove('hide');
    clearInterval(state.countTimer);
    state.countTimer = setInterval(() => {
      left -= 1;
      $('#countdown').textContent = left;
      if (left <= 0) {
        clearInterval(state.countTimer);
        closeStage();
      }
    }, 1000);
  }
}

function closeStage() {
  $('#stage').classList.add('hide');
  $('#countdown').classList.add('hide');
  clearInterval(state.countTimer);
  if (state.wakeLock) { state.wakeLock.release().catch(() => {}); state.wakeLock = null; }
  stopCamera();
}

async function toggleCamera() {
  if (!LICENSE.isPro(APP)) { openPro(); return; }
  if (state.stream) { stopCamera(); return; }
  try {
    state.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
    const video = $('#camera');
    video.srcObject = state.stream;
    video.classList.remove('hide');
    await video.play().catch(() => {});
    toast('前置预览已开启');
  } catch (error) {
    toast('无法打开摄像头，检查浏览器权限');
  }
}

function stopCamera() {
  if (state.stream) {
    state.stream.getTracks().forEach((track) => track.stop());
    state.stream = null;
  }
  $('#camera').classList.add('hide');
  $('#camera').srcObject = null;
}

function toggleControls(event) {
  if (event.target.closest('.stage-controls')) return;
  $('#stageControls').classList.toggle('hide');
}

function customTimer() {
  const minutes = Number(prompt('自定义定时（分钟，0 表示不关闭）', '5'));
  if (Number.isFinite(minutes) && minutes >= 0 && minutes <= 60) {
    state.timer = Math.round(minutes * 60);
    toast(`已设置 ${minutes} 分钟`);
  }
}

const pro = LICENSE.wire(APP, {
  modal: $('#proModal'),
  input: $('#licenseInput'),
  activate: $('#activateBtn'),
  close: $('#closeProBtn'),
  openers: [$('#proBtn')],
  onChange: (isPro) => {
    if (isPro) toast('已解锁 Pro');
  },
});

function openPro() { pro.open(); }

$('#brightness').oninput = (event) => {
  state.brightness = Number(event.target.value);
  apply();
};
$('#timer').onchange = (event) => {
  const select = event.target;
  const option = select.options[select.selectedIndex];
  const value = Number(select.value);
  if (option.dataset.pro && !LICENSE.isPro(APP)) {
    select.value = '0';
    state.timer = 0;
    openPro();
    return;
  }
  state.timer = value;
};
$('#gridBtn').onclick = () => {
  state.grid = !state.grid;
  $('#gridBtn').classList.toggle('active', state.grid);
  apply();
};
$('#cameraBtn').onclick = toggleCamera;
$('#startBtn').onclick = start;
$('#closeStage').onclick = closeStage;
$('#stage').addEventListener('click', toggleControls);

renderSwatches();
apply();

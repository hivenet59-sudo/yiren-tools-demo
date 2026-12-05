const APP = 'BOSS';
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

const SCREENS = [
  { id: 'excel', name: 'Excel 表格', pro: false },
  { id: 'word', name: 'Word 文档', pro: true },
  { id: 'code', name: '代码编辑器', pro: true },
  { id: 'mail', name: '邮件', pro: true },
];

const state = {
  screen: 'excel',
  shortcut: localStorage.getItem('boss.key') || 'Escape',
  fake: false,
  wasPlaying: false,
  videoTime: 0,
  url: '',
};

function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('show'), 2400);
}

function escapeHtml(text) {
  return String(text || '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]));
}

function renderScreens() {
  const pro = LICENSE.isPro(APP);
  $('#screens').innerHTML = SCREENS.map((screen) => {
    const locked = screen.pro && !pro;
    return `<button data-screen="${screen.id}" class="${state.screen === screen.id ? 'active' : ''}" ${locked ? 'disabled' : ''}>${screen.name}${screen.pro ? ' · Pro' : ''}</button>`;
  }).join('');
  $$('[data-screen]').forEach((btn) => {
    btn.onclick = () => {
      const screen = SCREENS.find((item) => item.id === btn.dataset.screen);
      if (screen.pro && !LICENSE.isPro(APP)) { openPro(); return; }
      state.screen = screen.id;
      renderScreens();
    };
  });
  $('#screenLocked').classList.toggle('hide', pro);
}

function renderKey() {
  $('#keyHint').textContent = state.shortcut === 'Escape' ? 'Esc' : state.shortcut;
}

function fakeExcel() {
  const rows = [
    ['华东', '林然', '1,240,000', '1,186,400', '-4.3%', '渠道调整中'],
    ['华南', '周敏', '980,000', '1,032,600', '+5.4%', '超额完成'],
    ['华北', '陈一', '860,000', '742,800', '-13.6%', '待补货'],
    ['西南', '赵可', '620,000', '655,200', '+5.7%', '新品拉动'],
    ['东北', '孙禾', '410,000', '398,100', '-2.9%', '物流延迟'],
    ['华中', '李想', '735,000', '801,500', '+9.0%', '直播增量'],
    ['西北', '吴桐', '280,000', '261,300', '-6.7%', '人员调整'],
    ['海外', 'Tina', '1,560,000', '1,498,200', '-4.0%', '汇率影响'],
    ['直营', 'Eric', '890,000', '916,700', '+3.0%', '门店活动'],
    ['合计', '—', '7,575,000', '7,492,800', '-1.1%', '—'],
  ];
  return `
    <div class="ribbon"><span>文件</span><span>开始</span><span>插入</span><span>页面布局</span><span>公式</span><span>数据</span><span>审阅</span><span>视图</span></div>
    <div class="titlebar">2026Q4销售预测.xlsx — Excel</div>
    <table>
      <tr><th>区域</th><th>负责人</th><th>目标</th><th>完成</th><th>差异</th><th>备注</th></tr>
      ${rows.map((row) => `<tr>${row.map((cell, index) => `<td class="${index >= 2 && index <= 4 ? 'num' : ''}">${cell}</td>`).join('')}</tr>`).join('')}
    </table>`;
}

function fakeWord() {
  return `
    <div class="word-page">
      <h1>关于 Q4 渠道优化方案的汇报</h1>
      <p>本季度渠道结构调整已进入第二阶段。重点在于控制获客成本，同时提升老客复购率，避免单纯依靠投放拉新带来的毛利压力。</p>
      <p>从目前数据看，华东与华南的直营渠道表现稳定，西南地区受新品带动出现明显增长。华北与西北的缺口主要来自补货节奏和人员调整，已安排专项跟进。</p>
      <p>下一步计划：一是压缩低效投放预算，把资源向复购率高的品类倾斜；二是补充内容素材，提升自然流量占比；三是建立周度复盘机制，及时修正目标。</p>
      <p>以上方案请审阅。如无异议，将于下周一开始执行，并在月度例会上同步第一阶段结果。</p>
    </div>`;
}

function fakeCode() {
  const lines = [
    ['1', '<span class="kw">async function</span> fetchOrders(params) {'],
    ['2', '  <span class="kw">const</span> res = <span class="kw">await</span> client.query({'],
    ['3', '    table: <span class="str">"orders"</span>,'],
    ['4', '    dateFrom: params.from,'],
    ['5', '    dateTo: params.to,'],
    ['6', '    status: <span class="str">"paid"</span>'],
    ['7', '  });'],
    ['8', '  <span class="kw">return</span> res.rows.map(normalizeOrder);'],
    ['9', '}'],
    ['10', ''],
    ['11', '<span class="kw">function</span> normalizeOrder(row) {'],
    ['12', '  <span class="kw">return</span> {'],
    ['13', '    id: row.id,'],
    ['14', '    amount: Number(row.amount || 0),'],
    ['15', '    paidAt: <span class="kw">new</span> Date(row.paid_at)'],
    ['16', '  };'],
    ['17', '}'],
  ];
  return `<div class="fake code" style="position:static;background:#1e1e1e">${lines.map(([num, code]) => `<div><span class="ln">${num}</span>${code}</div>`).join('')}</div>`;
}

function fakeMail() {
  return `
    <div class="mail-head">
      <h2>Re: 关于下周评审会的时间</h2>
      <div>发件人：王经理 &lt;wang@company.com&gt;</div>
      <div>收件人：我</div>
      <div>时间：今天 09:42</div>
    </div>
    <div class="mail-body">
      <p>收到，时间改到周三下午三点可以。</p>
      <p>麻烦把 Q4 的渠道数据和预算调整方案提前发我一份，会上一起过。重点看一下华北和西北的缺口，以及明年一季度的补货计划。</p>
      <p>另外，周报里提到的内容素材排期也带上，运营那边会一起参加。</p>
      <p>谢谢。</p>
    </div>`;
}

function renderFake() {
  const map = { excel: fakeExcel, word: fakeWord, code: fakeCode, mail: fakeMail };
  $('#fake').innerHTML = map[state.screen]();
}

function showFake() {
  if (state.fake) return;
  const video = $('#video');
  state.wasPlaying = !video.paused;
  state.videoTime = video.currentTime || 0;
  video.pause();
  video.muted = true;
  renderFake();
  $('#fake').classList.remove('hide');
  $('#restoreBtn').classList.remove('hide');
  $('#stageTip').textContent = '按同一个键切回视频';
  state.fake = true;
}

function hideFake() {
  if (!state.fake) return;
  $('#fake').classList.add('hide');
  $('#restoreBtn').classList.add('hide');
  const video = $('#video');
  video.currentTime = state.videoTime;
  video.muted = false;
  if (state.wasPlaying) video.play().catch(() => {});
  state.fake = false;
}

function toggleFake() {
  if (state.fake) hideFake(); else showFake();
}

function keyMatches(event) {
  if (state.shortcut === 'Escape') return event.key === 'Escape';
  if (/^F\d{1,2}$/.test(state.shortcut)) return event.key === state.shortcut;
  return event.key.toLowerCase() === state.shortcut.toLowerCase();
}

function onKey(event) {
  if (!state.url) return;
  if (keyMatches(event)) {
    event.preventDefault();
    toggleFake();
  }
}

function chooseFile(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  if (state.url) URL.revokeObjectURL(state.url);
  state.url = URL.createObjectURL(file);
  $('#fileHint').textContent = `已选择：${file.name}`;
  toast('视频已就绪');
}

function start() {
  if (!state.url) { toast('先选一个本地视频'); return; }
  $('#setup').classList.add('hide');
  $('#stage').classList.remove('hide');
  const video = $('#video');
  video.src = state.url;
  video.controls = true;
  video.play().catch(() => {});
  $('#stageTip').textContent = '按 Esc 切回工作界面';
  setTimeout(() => { $('#stageTip').style.opacity = '0'; }, 4000);
  if (document.documentElement.requestFullscreen) {
    document.documentElement.requestFullscreen().catch(() => {});
  }
}

function exitStage() {
  const video = $('#video');
  video.pause();
  video.removeAttribute('src');
  video.load();
  $('#stage').classList.add('hide');
  $('#setup').classList.remove('hide');
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
}

function customKey() {
  if (!LICENSE.isPro(APP)) { openPro(); return; }
  const value = prompt('输入一个按键：单个字母（如 h）或 F1–F12', state.shortcut === 'Escape' ? 'h' : state.shortcut);
  if (!value) return;
  const key = value.trim();
  if (!/^[a-zA-Z]$|^F([1-9]|1[0-2])$/.test(key)) {
    toast('只支持单个字母或 F1–F12');
    return;
  }
  state.shortcut = key;
  localStorage.setItem('boss.key', key);
  renderKey();
  toast(`快捷键已改为 ${key}`);
}

const pro = LICENSE.wire(APP, {
  modal: $('#proModal'),
  input: $('#licenseInput'),
  activate: $('#activateBtn'),
  close: $('#closeProBtn'),
  openers: [$('#proBtn')],
  onChange: (isPro) => {
    if (isPro) toast('已解锁 Pro');
    renderScreens();
  },
});

function openPro() { pro.open(); }

$('#videoFile').onchange = chooseFile;
$('#startBtn').onclick = start;
$('#restoreBtn').onclick = hideFake;
$('#exitBtn').onclick = exitStage;
$('#customKeyBtn').onclick = customKey;
document.addEventListener('keydown', onKey);
document.addEventListener('mouseleave', () => {
  if (state.url && !$('#stage').classList.contains('hide')) showFake();
});
document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement && !$('#stage').classList.contains('hide')) {
    // 保持页面内模式，不自动退出
  }
});
$('#stage').addEventListener('dblclick', (event) => {
  if (event.target === $('#stage')) exitStage();
});

renderScreens();
renderKey();

const APP = 'ICE';
const FREE_PER_DAY = 5;
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

const SCENARIOS = [
  { id: 'colleague', name: '新同事' },
  { id: 'classmate', name: '同学 / 自习' },
  { id: 'cafe', name: '咖啡店 / 店员' },
  { id: 'interest', name: '兴趣群 / 活动' },
  { id: 'date', name: '约会 / 相亲' },
  { id: 'friend', name: '久未联系' },
  { id: 'workchat', name: '同事闲聊' },
  { id: 'praise', name: '道谢 / 夸人' },
];

const TEMPLATES = {
  colleague: [
    (c) => `${c.name || ''}你好，我是今天一起开会的${c.name ? '同事' : '新同事'}，先认个脸，之后有需要随时叫我。`,
    (c) => `你平时午饭一般去哪吃？我还在摸索附近，想跟着你避雷。`,
    (c) => `刚才听你提到${c.interest}，我也挺感兴趣，之后可以向你请教吗？`,
    (c) => `${c.name || ''}，这个流程我还不太熟，你方便的时候能帮我看一眼吗？不着急。`,
  ],
  classmate: [
    (c) => `你也在准备${c.interest || '这门考试'}吗？我刚开始，想找个人互相打卡，不聊天也行。`,
    (c) => `刚才老师讲的那部分我没太跟上，你听懂了吗？想对一下笔记。`,
    (c) => `你的笔记记得好清楚，可以借我拍一页吗？我请你喝东西。`,
    (c) => `${c.name || ''}，你一般在这个教室自习到几点？我想找个固定座位。`,
  ],
  cafe: [
    () => `第一次来，你推荐哪款不太甜的？我选择困难。`,
    () => `这个豆子偏酸还是偏苦？我想找一杯能坐一下午的。`,
    () => `你们平时几点人少一点？我想带电脑来坐会儿。`,
    () => `这杯拉花好漂亮，可以拍一张吗？我会标注是你做的。`,
  ],
  interest: [
    (c) => `看到你也喜欢${c.interest || '这个'}，最近有什么入门推荐吗？我刚开始。`,
    (c) => `你刚才发的那个是在哪买的/哪找的？看起来很合适。`,
    (c) => `下次有活动的话可以叫上我吗？我先围观也行，不用照顾我。`,
    (c) => `你玩这个多久了？我还在纠结要不要入坑。`,
  ],
  date: [
    (c) => `你资料里写喜欢${c.interest || '这个'}，最近有在玩什么吗？`,
    () => `今天见面有点紧张，不过见到你之后好多了。`,
    () => `你平时周末更想出门，还是更想在家躺着？`,
    (c) => `${c.name || ''}，今天和你聊天挺舒服的。下次如果还想见面，我们可以去个不用一直说话的地方。`,
  ],
  friend: [
    (c) => `突然想起你，看到${c.interest || '一个东西'}就想到你。最近怎么样？不着急回。`,
    () => `好久没聊了，不用有压力，看到再说。`,
    () => `最近路过我们以前常去的地方，有点想你。你还好吗？`,
    (c) => `${c.name || ''}，没什么事，就是来冒个泡。希望你最近吃得下、睡得着。`,
  ],
  workchat: [
    () => `你今天看起来挺忙的，中午有空一起吃吗？没空也没关系。`,
    () => `刚才那个会你怎么看？我有点没跟上，想听听你的理解。`,
    () => `周末有什么安排吗？我在找点事做，不想又躺两天。`,
    () => `你这个杯子挺好看，在哪买的？`,
  ],
  praise: [
    (c) => `刚才谢谢你帮我${c.interest || '那个忙'}，真的省了我不少时间。`,
    () => `你刚才那个想法挺好，我没想到这个角度。`,
    () => `今天和你聊天挺舒服的，下次再聊。`,
    (c) => `${c.name || ''}，你刚才处理那件事的方式很稳，我想学一下。`,
  ],
};

const REPLY_TYPES = [
  { id: 'short', name: '回得很短', advice: '对方只回了「嗯 / 哈哈 / 还好」，先别追问。\n可以给一个不用回复的收尾：\n「哈哈好，那你先忙，改天再聊。」\n如果还想继续，换一个轻话题：「对了，你最近在追什么剧？」' },
  { id: 'ask', name: '反问你', advice: '对方愿意接话，回答要具体一点，再抛回一个轻问题。\n公式：正面回答 + 一个小细节 + 「你呢？」\n例如：「我最近在学做饭，昨天把蛋炒糊了。你平时做饭吗？」' },
  { id: 'silent', name: '还没回', advice: '没回不等于讨厌你，可能只是忙/不知道怎么接。\n先放着，不要连发。\n三天后可以补一句轻松的：「突然看到这个，想到你。」\n还是不回，就尊重这个信号。' },
  { id: 'busy', name: '说最近忙', advice: '把选择权给对方，不制造压力：\n「好，那你先忙。等你有空再说，不用特意回我。」\n如果对方补了一句具体时间，再接：「那等你忙完这阵，我请你喝咖啡。」' },
];

const state = {
  scenario: 'colleague',
  lines: [],
  replyType: '',
  quotaDate: '',
  quotaCount: 0,
  favs: JSON.parse(localStorage.getItem('ice.favs') || '[]'),
};

function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('show'), 2400);
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function quota() {
  const data = JSON.parse(localStorage.getItem('ice.quota') || '{}');
  if (data.date !== todayKey()) return { date: todayKey(), count: 0 };
  return data;
}

function bumpQuota() {
  const data = quota();
  data.count += 1;
  localStorage.setItem('ice.quota', JSON.stringify(data));
  renderQuota();
}

function renderQuota() {
  const pro = LICENSE.isPro(APP);
  const used = quota().count;
  $('#quotaHint').textContent = pro
    ? 'Pro：不限次数生成，收藏不限。'
    : `免费版今天还能生成 ${Math.max(0, FREE_PER_DAY - used)} 次。`;
}

function renderScenarios() {
  $('#scenarios').innerHTML = SCENARIOS.map((item) => (
    `<button data-scenario="${item.id}" class="${state.scenario === item.id ? 'active' : ''}">${item.name}</button>`
  )).join('');
  $$('[data-scenario]').forEach((btn) => {
    btn.onclick = () => { state.scenario = btn.dataset.scenario; renderScenarios(); };
  });
}

function renderReplyTypes() {
  $('#replyTypes').innerHTML = REPLY_TYPES.map((item) => (
    `<button data-reply="${item.id}" class="${state.replyType === item.id ? 'active' : ''}">${item.name}</button>`
  )).join('');
  $$('[data-reply]').forEach((btn) => {
    btn.onclick = () => {
      state.replyType = btn.dataset.reply;
      const advice = REPLY_TYPES.find((item) => item.id === btn.dataset.reply);
      $('#replyAdvice').innerHTML = `<span class="label">${advice.name}</span>${escapeHtml(advice.advice)}`;
      renderReplyTypes();
    };
  });
}

function context() {
  return {
    name: $('#nameInput').value.trim(),
    interest: $('#interestInput').value.trim(),
  };
}

function generate() {
  const pro = LICENSE.isPro(APP);
  if (!pro && quota().count >= FREE_PER_DAY) {
    toast('今天的免费次数用完了');
    openPro();
    return;
  }
  const pool = [...TEMPLATES[state.scenario]];
  const ctx = context();
  const picked = [];
  while (picked.length < 3 && pool.length) {
    const index = Math.floor(Math.random() * pool.length);
    const line = pool.splice(index, 1)[0](ctx).replace(/\s+/g, ' ').trim();
    if (!picked.includes(line)) picked.push(line);
  }
  state.lines = picked;
  renderLines();
  bumpQuota();
  $('#linesCard').classList.remove('hide');
  $('#linesCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function renderLines() {
  $('#lines').innerHTML = state.lines.map((line, index) => `
    <div class="line">
      <p>${escapeHtml(line)}</p>
      <div class="row">
        <button class="btn small ghost" data-copy="${index}">复制</button>
        <button class="btn small ghost" data-fav="${index}">收藏</button>
      </div>
    </div>`).join('');

  $$('[data-copy]').forEach((btn) => {
    btn.onclick = () => copyLine(state.lines[Number(btn.dataset.copy)]);
  });
  $$('[data-fav]').forEach((btn) => {
    btn.onclick = () => favorite(state.lines[Number(btn.dataset.fav)]);
  });
}

async function copyLine(line) {
  try {
    await navigator.clipboard.writeText(line);
    toast('已复制');
  } catch (_) { toast('复制失败，请手动选择'); }
}

function favorite(line) {
  if (!LICENSE.isPro(APP)) { openPro(); return; }
  if (!state.favs.includes(line)) {
    state.favs.push(line);
    localStorage.setItem('ice.favs', JSON.stringify(state.favs.slice(-100)));
    renderFavorites();
    toast('已收藏');
  } else {
    toast('已经收藏过了');
  }
}

function renderFavorites() {
  const pro = LICENSE.isPro(APP);
  $('#favLocked').classList.toggle('hide', pro);
  $('#favCount').textContent = `${state.favs.length} 条`;
  $('#favorites').innerHTML = state.favs.length
    ? state.favs.slice().reverse().map((line, index) => `
        <div class="fav-item">
          <span>${escapeHtml(line)}</span>
          <span class="row">
            <button class="btn small ghost" data-fav-copy="${state.favs.length - 1 - index}">复制</button>
            <button class="btn small ghost" data-fav-del="${state.favs.length - 1 - index}">删</button>
          </span>
        </div>`).join('')
    : '<p class="tiny">还没有收藏。觉得哪句顺口，就留下来。</p>';

  $$('[data-fav-copy]').forEach((btn) => {
    btn.onclick = () => copyLine(state.favs[Number(btn.dataset.favCopy)]);
  });
  $$('[data-fav-del]').forEach((btn) => {
    btn.onclick = () => {
      state.favs.splice(Number(btn.dataset.favDel), 1);
      localStorage.setItem('ice.favs', JSON.stringify(state.favs));
      renderFavorites();
    };
  });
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
    renderQuota();
    renderFavorites();
  },
});

function openPro() { pro.open(); }

$('#generateBtn').onclick = generate;
$('#againBtn').onclick = generate;

renderScenarios();
renderReplyTypes();
renderFavorites();
renderQuota();

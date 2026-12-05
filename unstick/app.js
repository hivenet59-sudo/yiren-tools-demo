const APP = 'UNSTICK';
const FREE_PER_DAY = 3;
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

const TEMPLATES = {
  writing: [
    { text: '打开文档，写下标题和 3 个要点。句子可以很烂，先让空白消失。', minutes: 2 },
    { text: '只写你最熟悉的那一段，不看顺序、不回头改。', minutes: 15 },
    { text: '补另外两段，最后花 5 分钟通读一遍，标出明天要改的地方。', minutes: 25 },
  ],
  study: [
    { text: '把资料翻到今天要学的那一页，合上手机，只留这一页。', minutes: 2 },
    { text: '先看标题、例题和结论，用笔圈出 3 个不懂的点。', minutes: 10 },
    { text: '只做第一组题，做完就对答案，不要求全对。', minutes: 25 },
  ],
  chores: [
    { text: '拿一个垃圾袋或收纳筐，只清空桌面这一块。', minutes: 2 },
    { text: '处理一个最小的区域：床头、洗手台或门口。', minutes: 10 },
    { text: '把剩下的东西归位，不做深度清洁。', minutes: 20 },
  ],
  exercise: [
    { text: '换衣服、穿鞋。只做这个，不算运动。', minutes: 2 },
    { text: '热身 3 分钟，然后做第一组。', minutes: 10 },
    { text: '完成今天的计划；如果很累，做完一半也算。', minutes: 20 },
  ],
  work: [
    { text: '打开任务，写下一句「下一步具体做什么」。', minutes: 2 },
    { text: '只做一个最小可交付版本，不求完整。', minutes: 15 },
    { text: '补细节，发给该看的人，然后关掉它。', minutes: 25 },
  ],
  call: [
    { text: '找到号码，在纸上写下要问的 3 个问题。', minutes: 2 },
    { text: '拨过去，只问第一个问题；紧张就照着纸念。', minutes: 5 },
    { text: '记下结果和下一步，挂电话。', minutes: 10 },
  ],
  admin: [
    { text: '搜一下需要哪些材料，列成清单。', minutes: 2 },
    { text: '准备第一份材料，拍照或复印。', minutes: 10 },
    { text: '提交或预约；不确定的地方先提交，再补。', minutes: 20 },
  ],
  default: [
    { text: '把这件事改写成一句「下一步具体做什么」，写下来。', minutes: 2 },
    { text: '只做最小的那一步，允许做得很糙。', minutes: 10 },
    { text: '继续推进 20 分钟，不要求今天完成。', minutes: 20 },
  ],
};

const TYPE_NAMES = {
  writing: '写作', study: '学习', chores: '家务', exercise: '运动',
  work: '工作', call: '沟通', admin: '办事', default: '任务',
};

const state = {
  current: null,
  plans: JSON.parse(localStorage.getItem('unstick.plans') || '[]'),
  timer: null,
  timerEnd: 0,
};

function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('show'), 2600);
}

function classify(text) {
  const rules = [
    ['writing', ['写', '论文', '报告', '方案', '简历', '文案', '总结', '开题']],
    ['study', ['复习', '背', '考试', '学习', '看书', '刷题', '考研', '考公', '教资']],
    ['chores', ['打扫', '收拾', '洗', '整理', '清理', '房间', '衣服', '厨房']],
    ['exercise', ['运动', '跑步', '健身', '锻炼', '散步', '瑜伽']],
    ['work', ['工作', '项目', '汇报', '邮件', '回复', '需求', '方案', '开会']],
    ['call', ['打电话', '电话', '预约', '联系', '问一下', '沟通', '房东']],
    ['admin', ['申请', '报名', '办', '签证', '材料', '缴费', '手续']],
  ];
  for (const [type, words] of rules) {
    if (words.some((word) => text.includes(word))) return type;
  }
  return 'default';
}

function savePlans() {
  localStorage.setItem('unstick.plans', JSON.stringify(state.plans.slice(-60)));
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

function quota() {
  const data = JSON.parse(localStorage.getItem('unstick.quota') || '{}');
  if (data.date !== todayKey()) return { date: todayKey(), count: 0 };
  return data;
}

function bumpQuota() {
  const data = quota();
  data.count += 1;
  localStorage.setItem('unstick.quota', JSON.stringify(data));
  renderQuota();
}

function renderQuota() {
  const pro = LICENSE.isPro(APP);
  const used = quota().count;
  $('#quotaHint').textContent = pro
    ? 'Pro：不限次数拆解，计划会一直保存。'
    : `免费版今天还能拆 ${Math.max(0, FREE_PER_DAY - used)} 次。`;
}

function split() {
  const task = $('#taskInput').value.trim();
  if (!task) { toast('先写一句卡住你的事'); return; }
  const pro = LICENSE.isPro(APP);
  if (!pro && quota().count >= FREE_PER_DAY) {
    toast('今天的免费次数用完了');
    openPro();
    return;
  }

  const type = classify(task);
  const steps = TEMPLATES[type].map((step) => ({ ...step, done: false }));
  const plan = {
    id: String(Date.now()),
    task,
    type,
    steps,
    created: Date.now(),
  };
  state.plans.push(plan);
  savePlans();
  state.current = plan;
  bumpQuota();
  renderPlan();
  renderPlans();
  $('#planCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
  toast(`拆好了：先做 ${steps[0].minutes} 分钟`);
}

function renderPlan() {
  const plan = state.current;
  if (!plan) return;
  $('#planCard').classList.remove('hide');
  $('#planTitle').textContent = plan.task;
  $('#planType').textContent = TYPE_NAMES[plan.type] || '任务';
  $('#steps').innerHTML = plan.steps.map((step, index) => `
    <label class="step ${index === 0 ? 'first' : ''} ${step.done ? 'done' : ''}">
      <span class="num">${index + 1}</span>
      <span class="body">
        <span class="text">${escapeHtml(step.text)}</span>
        <span class="time">约 ${step.minutes} 分钟</span>
      </span>
      <input type="checkbox" data-step="${index}" ${step.done ? 'checked' : ''}>
    </label>`).join('');

  $$('[data-step]').forEach((box) => {
    box.onchange = () => {
      const index = Number(box.dataset.step);
      plan.steps[index].done = box.checked;
      persistCurrent();
      renderPlan();
      renderPlans();
    };
  });

  const allDone = plan.steps.every((step) => step.done);
  $('#stepHint').textContent = allDone
    ? '三步都完成了。今天不用再逼自己。'
    : '两分钟只要求「开始」，不要求「做完」。';
}

function persistCurrent() {
  const index = state.plans.findIndex((plan) => plan.id === state.current.id);
  if (index >= 0) state.plans[index] = state.current;
  savePlans();
}

function renderPlans() {
  const active = state.plans.filter((plan) => !plan.steps.every((step) => step.done)).slice().reverse();
  const done = state.plans.filter((plan) => plan.steps.every((step) => step.done));
  $('#planCount').textContent = `${active.length} 个进行中`;
  $('#planList').innerHTML = (active.length || done.length)
    ? [...active, ...done.slice(0, 5)].map((plan) => {
        const completed = plan.steps.filter((step) => step.done).length;
        const allDone = completed === plan.steps.length;
        return `<div class="plan-item ${allDone ? 'complete' : ''}">
          <div>
            <div class="name">${escapeHtml(plan.task)}</div>
            <div class="progress">${completed}/${plan.steps.length} 步 · ${TYPE_NAMES[plan.type] || '任务'}</div>
          </div>
          <div class="row">
            <button class="btn small ghost" data-open="${plan.id}">打开</button>
            <button class="btn small ghost" data-remove="${plan.id}">删</button>
          </div>
        </div>`;
      }).join('')
    : '<p class="muted">还没有计划。上面写一句，先拆一个。</p>';

  $$('[data-open]').forEach((btn) => {
    btn.onclick = () => {
      const plan = state.plans.find((item) => item.id === btn.dataset.open);
      if (!plan) return;
      state.current = plan;
      renderPlan();
      $('#planCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
  });
  $$('[data-remove]').forEach((btn) => {
    btn.onclick = () => {
      state.plans = state.plans.filter((item) => item.id !== btn.dataset.remove);
      if (state.current && state.current.id === btn.dataset.remove) {
        state.current = null;
        $('#planCard').classList.add('hide');
      }
      savePlans();
      renderPlans();
    };
  });
}

function startStepTimer() {
  if (state.timer) { stopStepTimer(); return; }
  state.timerEnd = Date.now() + 120000;
  $('#timerBox').classList.remove('hide');
  $('#startStepBtn').textContent = '计时中…';
  tickTimer();
  state.timer = setInterval(tickTimer, 1000);
}

function tickTimer() {
  const left = Math.max(0, state.timerEnd - Date.now());
  const total = Math.ceil(left / 1000);
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  $('#timerNum').textContent = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  if (left <= 0) {
    clearInterval(state.timer);
    state.timer = null;
    $('#timerBox').classList.add('hide');
    $('#startStepBtn').textContent = '再开始 2 分钟';
    toast('两分钟到了。想继续就继续，想停也完全可以。');
  }
}

function stopStepTimer() {
  if (state.timer) clearInterval(state.timer);
  state.timer = null;
  $('#timerBox').classList.add('hide');
  $('#startStepBtn').textContent = '开始第一步（2 分钟）';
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
  },
});

function openPro() { pro.open(); }

$('#splitBtn').onclick = split;
$('#startStepBtn').onclick = startStepTimer;
$('#timerStopBtn').onclick = stopStepTimer;

renderQuota();
renderPlans();

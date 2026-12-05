const APP = 'COOL';
const FREE_ACTIVE = 3;
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

let items = JSON.parse(localStorage.getItem('cool.items') || '[]');

function save() {
  localStorage.setItem('cool.items', JSON.stringify(items));
}

function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('show'), 2400);
}

function money(value) {
  const num = Number(value) || 0;
  return num % 1 === 0 ? String(num) : num.toFixed(2);
}

function leftText(until) {
  const left = until - Date.now();
  if (left <= 0) return '冷静期结束了，现在还想买吗？';
  const hours = Math.floor(left / 3600000);
  const minutes = Math.floor((left % 3600000) / 60000);
  if (hours >= 24) return `还剩 ${Math.floor(hours / 24)} 天 ${hours % 24} 小时`;
  return `还剩 ${hours} 小时 ${minutes} 分`;
}

function render() {
  const active = items.filter((item) => !item.decision).sort((a, b) => a.until - b.until);
  const archive = items.filter((item) => item.decision).sort((a, b) => b.decidedAt - a.decidedAt);
  const skipped = archive.filter((item) => item.decision === 'skip');
  const bought = archive.filter((item) => item.decision === 'buy');

  $('#savedTotal').textContent = money(skipped.reduce((sum, item) => sum + item.price, 0));
  $('#boughtTotal').textContent = money(bought.reduce((sum, item) => sum + item.price, 0));
  $('#activeCount').textContent = active.length;
  $('#activeHint').textContent = active.length ? `${active.length} 件正在冷静` : '还没有';

  $('#activeLocked').classList.toggle('hide', LICENSE.isPro(APP) || active.length < FREE_ACTIVE);

  $('#activeList').innerHTML = active.length
    ? active.map((item) => {
        const ready = Date.now() >= item.until;
        return `<div class="item ${ready ? 'ready' : ''}">
          <div class="item-top">
            <div><p class="item-name">${escapeHtml(item.name)}</p>
              <span class="tiny">${item.hours} 小时冷静期 · ${new Date(item.created).toLocaleString('zh-CN', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })}</span>
            </div>
            <div class="item-price">¥${money(item.price)}</div>
          </div>
          <p class="item-why">${escapeHtml(item.reason || '（没有写理由）')}</p>
          <div class="countdown ${ready ? 'ready' : ''}" data-countdown="${item.id}">${leftText(item.until)}</div>
          <div class="item-actions">
            <button class="btn small sage" data-skip="${item.id}">不买了，省下</button>
            <button class="btn small ghost" data-buy="${item.id}">还是想买</button>
            <button class="btn small ghost" data-share="${item.id}">发给朋友审批</button>
          </div>
        </div>`;
      }).join('')
    : '<div class="card"><p class="muted" style="margin:0">购物车先放一放。想买的东西写上价格和理由，过一天再看。</p></div>';

  $('#archiveList').innerHTML = archive.length
    ? archive.slice(0, 50).map((item) => `
        <div class="archive">
          <div>
            <div>${escapeHtml(item.name)} · ¥${money(item.price)}</div>
            <span class="tiny">${new Date(item.decidedAt).toLocaleDateString('zh-CN')}</span>
          </div>
          <span class="tag ${item.decision === 'buy' ? 'bought' : ''}">${item.decision === 'buy' ? '想清楚后买下' : '省下'}</span>
        </div>`).join('')
    : '<p class="muted">还没有做出的决定。</p>';

  $$('[data-skip]').forEach((btn) => { btn.onclick = () => decide(btn.dataset.skip, 'skip'); });
  $$('[data-buy]').forEach((btn) => { btn.onclick = () => decide(btn.dataset.buy, 'buy'); });
  $$('[data-share]').forEach((btn) => { btn.onclick = () => share(btn.dataset.share); });
}

function escapeHtml(text) {
  return String(text || '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]));
}

function addItem() {
  const name = $('#itemName').value.trim();
  const price = Number($('#itemPrice').value);
  const reason = $('#itemReason').value.trim();
  const hours = Number($('#itemPeriod').value);
  if (!name) { toast('先写想买什么'); return; }
  if (!(price >= 0)) { toast('填一个价格'); return; }

  const active = items.filter((item) => !item.decision);
  if (!LICENSE.isPro(APP) && active.length >= FREE_ACTIVE) {
    toast('免费版同时只能冷静 3 件');
    openPro();
    return;
  }
  if (!LICENSE.isPro(APP) && hours > 72) {
    toast('7 天冷静期是 Pro 功能');
    openPro();
    return;
  }

  const now = Date.now();
  items.push({
    id: String(now),
    name,
    price,
    reason,
    hours,
    created: now,
    until: now + hours * 3600000,
    decision: '',
    decidedAt: 0,
  });
  save();
  $('#itemName').value = '';
  $('#itemPrice').value = '';
  $('#itemReason').value = '';
  render();
  toast(`已放进冷静期，${hours} 小时后再看`);
}

function decide(id, decision) {
  const item = items.find((row) => row.id === id);
  if (!item) return;
  item.decision = decision;
  item.decidedAt = Date.now();
  save();
  render();
  toast(decision === 'skip' ? `省下 ¥${money(item.price)}` : '那就买吧，这是想清楚后的决定');
}

async function share(id) {
  const item = items.find((row) => row.id === id);
  if (!item) return;
  const text = `帮我审批一下：我想买「${item.name}」，¥${money(item.price)}。\n理由：${item.reason || '没写'}\n冷静期：${item.hours} 小时。\n回复「买」或「不买」，我听劝。`;
  try {
    await navigator.clipboard.writeText(text);
    toast('审批文案已复制，发给朋友吧');
  } catch (_) { toast('复制失败，请手动选择'); }
}

function report() {
  if (!LICENSE.isPro(APP)) { openPro(); return; }
  const archive = items.filter((item) => item.decision);
  const skipped = archive.filter((item) => item.decision === 'skip');
  const bought = archive.filter((item) => item.decision === 'buy');
  const saved = skipped.reduce((sum, item) => sum + item.price, 0);
  const boughtSum = bought.reduce((sum, item) => sum + item.price, 0);
  const rate = archive.length ? Math.round((skipped.length / archive.length) * 100) : 0;
  const avg = archive.length ? (saved + boughtSum) / archive.length : 0;
  $('#reportBox').classList.remove('hide');
  $('#reportBox').innerHTML = `
    <h2>省钱报告</h2>
    <div class="report-line"><span>处理过的审批单</span><strong>${archive.length} 张</strong></div>
    <div class="report-line"><span>冷静后放弃</span><strong>${skipped.length} 张 · ¥${money(saved)}</strong></div>
    <div class="report-line"><span>冷静后仍购买</span><strong>${bought.length} 张 · ¥${money(boughtSum)}</strong></div>
    <div class="report-line"><span>放弃率</span><strong>${rate}%</strong></div>
    <div class="report-line"><span>平均单笔金额</span><strong>¥${money(avg)}</strong></div>
    <p class="muted" style="margin-top:10px">放弃率越高，说明越多钱是「当时想买」，不是「真的需要」。</p>`;
}

const pro = LICENSE.wire(APP, {
  modal: $('#proModal'),
  input: $('#licenseInput'),
  activate: $('#activateBtn'),
  close: $('#closeProBtn'),
  openers: [$('#proBtn')],
  onChange: (isPro) => {
    if (isPro) toast('已解锁 Pro');
    render();
  },
});

function openPro() { pro.open(); }

$('#addBtn').onclick = addItem;
$('#reportBtn').onclick = report;

setInterval(() => {
  $$('[data-countdown]').forEach((el) => {
    const item = items.find((row) => row.id === el.dataset.countdown);
    if (item) el.textContent = leftText(item.until);
  });
}, 30000);

render();

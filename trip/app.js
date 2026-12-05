const APP = 'TRIP';
const FREE_SPOTS = 8;
const FREE_DAYS = 3;
const MAX_DAYS = 7;
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

const PLACE_WORDS = [
  '公园', '街', '路', '巷', '寺', '庙', '馆', '山', '湖', '岛', '海', '滩', '湾',
  '市场', '夜市', '咖啡', '餐厅', '饭店', '书店', '展', '园', '桥', '塔', '广场',
  '古城', '古镇', '码头', '车站', '机场', '景区', '小镇', '村', '温泉', '博物院',
  '美术馆', '步行街', '教堂', '城墙', '湿地', '植物园', '动物园', '水族馆',
];

const SKIP_WORDS = [
  '注意', '推荐', '交通', '地铁', '公交', '打车', '门票', '预约', '营业时间', '周一闭馆',
  '人均', '住宿', '酒店推荐', '穿搭', '拍照技巧', '排队', '避免', '记得', '建议',
  '小时', '分钟', '公里', '元', '必吃', '必买', '攻略', '收藏', '点赞',
];

const state = {
  spots: JSON.parse(localStorage.getItem('trip.spots') || '[]'),
  city: localStorage.getItem('trip.city') || '',
  days: Number(localStorage.getItem('trip.days') || 2),
  itinerary: null,
};

function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('show'), 2400);
}

function save() {
  localStorage.setItem('trip.spots', JSON.stringify(state.spots));
  localStorage.setItem('trip.city', state.city);
  localStorage.setItem('trip.days', String(state.days));
}

function escapeHtml(text) {
  return String(text || '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]));
}

function maxDay() {
  return LICENSE.isPro(APP) ? MAX_DAYS : FREE_DAYS;
}

function dayOptions(selected) {
  const limit = maxDay();
  return Array.from({ length: limit }, (_, i) => i + 1)
    .map((day) => `<option value="${day}" ${day === selected ? 'selected' : ''}>第 ${day} 天</option>`)
    .join('');
}

function renderDaysSelect() {
  $$('#days option').forEach((option) => {
    const pro = option.dataset.pro === '1';
    option.disabled = pro && !LICENSE.isPro(APP);
    option.textContent = pro && !LICENSE.isPro(APP) ? option.textContent.replace('（Pro）', '（Pro）') : option.textContent;
  });
  $('#days').value = String(state.days);
}

function renderSpots() {
  const list = $('#spots');
  const max = maxDay();
  list.innerHTML = state.spots.length
    ? state.spots.map((spot) => `
        <div class="spot">
          <span class="name">${escapeHtml(spot.name)}</span>
          <select data-day="${spot.id}">${dayOptions(Math.min(spot.day, max))}</select>
          <button class="del" data-del="${spot.id}">删除</button>
        </div>`).join('')
    : '<p class="tiny" style="margin:0">还没有地点。先粘贴攻略，或者手动添加。</p>';

  $$('[data-day]').forEach((select) => {
    select.onchange = () => {
      const spot = state.spots.find((item) => item.id === select.dataset.day);
      if (!spot) return;
      spot.day = Number(select.value);
      save();
    };
  });
  $$('[data-del]').forEach((btn) => {
    btn.onclick = () => {
      state.spots = state.spots.filter((item) => item.id !== btn.dataset.del);
      save();
      renderSpots();
    };
  });

  $('#spotsCard').classList.toggle('hide', !state.spots.length && !$('#notes').value.trim());
  $('#spotCount').textContent = `${state.spots.length} 个地点`;
  $('#spotLocked').classList.toggle('hide', LICENSE.isPro(APP) || state.spots.length < FREE_SPOTS);
  $('#manualDay').innerHTML = dayOptions(1);
}

function cleanSegment(segment) {
  return segment
    .replace(/^[\s\-–—•·*]+/, '')
    .replace(/^\d{1,2}[.、)）]\s*/, '')
    .replace(/（[^）]*）|\([^)]*\)/g, '')
    .replace(/^(?:先|再|然后|接着|顺路|最后)?(?:上午|中午|下午|晚上|早上|傍晚)?\s*(?:去|逛|到|打卡|吃|看)?\s*/, '')
    .trim();
}

function looksLikePlace(segment, fromBullet) {
  if (!segment || segment.length < 2 || segment.length > 24) return false;
  if (SKIP_WORDS.some((word) => segment.includes(word))) return false;
  if (PLACE_WORDS.some((word) => segment.includes(word))) return true;
  return fromBullet && segment.length <= 16;
}

function parseNotes() {
  const raw = $('#notes').value || '';
  if (!raw.trim()) { toast('先粘贴一段攻略'); return; }

  const found = [];
  const seen = new Set(state.spots.map((spot) => spot.name));

  raw.split(/\r?\n/).forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    const dayMatch = trimmed.match(/(?:day|d)\s*([1-7])|第\s*([一二三四五六七1-7])\s*天/i);
    let hintedDay = 1;
    if (dayMatch) {
      const digit = dayMatch[1] || dayMatch[2];
      const cn = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7 };
      hintedDay = cn[digit] || Number(digit) || 1;
    }
    const fromBullet = /^[\s\-–—•·*\d]/.test(trimmed);
    const body = trimmed
      .replace(/^(?:day|d)\s*[1-7]\s*[:：、.\-]?\s*/i, '')
      .replace(/^第\s*[一二三四五六七1-7]\s*天\s*[:：、.\-]?\s*/, '');

    body.split(/[，,、；;。|/→]+/).forEach((part) => {
      const segment = cleanSegment(part);
      if (!looksLikePlace(segment, fromBullet)) return;
      const key = segment.replace(/\s+/g, '');
      if (seen.has(key)) return;
      seen.add(key);
      found.push({ id: `${Date.now()}-${found.length}`, name: segment, day: Math.min(hintedDay, maxDay()) });
    });
  });

  if (!found.length) {
    $('#parseHint').textContent = '没认出地点。可以每行写一个地点名，或手动添加。';
    toast('没提取到，试试手动添加');
    renderSpots();
    return;
  }

  const merged = state.spots.concat(found);
  const allowed = LICENSE.isPro(APP) ? merged : merged.slice(0, FREE_SPOTS);
  const truncated = merged.length > allowed.length;
  state.spots = allowed;
  save();
  $('#parseHint').textContent = `提取到 ${found.length} 个地点，已放进清单。`;
  renderSpots();
  if (truncated) toast(`免费版最多 ${FREE_SPOTS} 个地点，超出部分未加入`);
}

function addSpot() {
  const name = $('#manualSpot').value.trim();
  if (!name) { toast('先写地点名'); return; }
  if (!LICENSE.isPro(APP) && state.spots.length >= FREE_SPOTS) {
    toast(`免费版最多 ${FREE_SPOTS} 个地点`);
    openPro();
    return;
  }
  state.spots.push({ id: `${Date.now()}`, name, day: Number($('#manualDay').value) || 1 });
  $('#manualSpot').value = '';
  save();
  renderSpots();
  toast('已添加');
}

function build() {
  state.city = $('#city').value.trim();
  state.days = Number($('#days').value);
  if (state.days > maxDay()) {
    state.days = maxDay();
    $('#days').value = String(state.days);
    openPro();
    return;
  }
  if (!state.spots.length) { toast('先提取或添加地点'); return; }
  save();

  const days = [];
  for (let day = 1; day <= state.days; day += 1) {
    days.push({
      day,
      spots: state.spots.filter((spot) => Math.min(spot.day, state.days) === day).map((spot) => spot.name),
    });
  }

  state.itinerary = { city: state.city, days };
  $('#itinerary').innerHTML = days.map((block) => `
    <div class="day-block">
      <h3>Day ${block.day}${state.city ? ` · ${escapeHtml(state.city)}` : ''}</h3>
      ${block.spots.length
        ? `<ol>${block.spots.map((name) => `<li>${escapeHtml(name)}</li>`).join('')}</ol>`
        : '<div class="empty">留白 / 自由活动</div>'}
    </div>`).join('');
  $('#itinerary').classList.remove('hide');
  $('#exportRow').classList.remove('hide');
}

function itineraryText() {
  if (!state.itinerary) return '';
  const lines = [`${state.itinerary.city || '我的'}行程`, ''];
  state.itinerary.days.forEach((block) => {
    lines.push(`Day ${block.day}`);
    if (block.spots.length) block.spots.forEach((name, index) => lines.push(`${index + 1}. ${name}`));
    else lines.push('自由活动');
    lines.push('');
  });
  lines.push('（用「攻略变行程」整理，出发前请核对开放时间）');
  return lines.join('\n');
}

async function copyItinerary() {
  const text = itineraryText();
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    toast('已复制');
  } catch (_) { toast('复制失败，请手动选择'); }
}

function download() {
  if (!LICENSE.isPro(APP)) { openPro(); return; }
  const text = itineraryText();
  if (!text) return;
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${state.city || '我的'}行程.txt`;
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
    if (isPro) toast('已解锁 Pro');
    renderDaysSelect();
    renderSpots();
  },
});

function openPro() { pro.open(); }

$('#notes').value = localStorage.getItem('trip.notes') || '';
$('#notes').addEventListener('input', () => localStorage.setItem('trip.notes', $('#notes').value));
$('#city').value = state.city;
$('#parseBtn').onclick = parseNotes;
$('#addSpotBtn').onclick = addSpot;
$('#buildBtn').onclick = build;
$('#copyBtn').onclick = copyItinerary;
$('#downloadBtn').onclick = download;
$('#days').onchange = () => {
  const value = Number($('#days').value);
  if (value > maxDay()) {
    $('#days').value = String(maxDay());
    openPro();
    return;
  }
  state.days = value;
  save();
  renderSpots();
};

renderDaysSelect();
renderSpots();

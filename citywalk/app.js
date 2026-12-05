const APP = 'CITY';
const FREE_PLACES = 10;
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

const TAGS = ['全部', '咖啡', '书店', '公园', '展馆', '街道', '餐厅', '其他'];

const state = {
  places: JSON.parse(localStorage.getItem('city.places') || '[]'),
  filter: '全部',
  picked: null,
  timer: null,
};

function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('show'), 2400);
}

function save() {
  localStorage.setItem('city.places', JSON.stringify(state.places));
}

function escapeHtml(text) {
  return String(text || '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]));
}

function matches(place) {
  return state.filter === '全部' || place.tag === state.filter;
}

function renderTags() {
  $('#tagFilter').innerHTML = TAGS.map((tag) => (
    `<button data-tag="${tag}" class="${state.filter === tag ? 'active' : ''}">${tag}</button>`
  )).join('');
  $$('[data-tag]').forEach((btn) => {
    btn.onclick = () => {
      state.filter = btn.dataset.tag;
      renderTags();
      renderList();
    };
  });
}

function renderList() {
  const places = state.places.filter(matches);
  const visited = state.places.filter((place) => place.visited).length;
  $('#countHint').textContent = `${visited}/${state.places.length} 去过`;
  $('#placeList').innerHTML = places.length
    ? places.slice().reverse().map((place) => `
        <div class="place ${place.visited ? 'visited' : ''}">
          <div>
            <div class="name">${escapeHtml(place.name)}</div>
            <div class="meta"><span class="tag">${escapeHtml(place.tag)}</span>${escapeHtml(place.area || '')}${place.note ? ` · ${escapeHtml(place.note)}` : ''}</div>
          </div>
          <div class="actions">
            <button data-visit="${place.id}">${place.visited ? '没去过' : '去过了'}</button>
            <button data-share="${place.id}">分享</button>
            <button data-del="${place.id}">删</button>
          </div>
        </div>`).join('')
    : '<div class="card"><p class="tiny" style="margin:0">还没有地点。把收藏夹里那个「改天去」记下来。</p></div>';

  $$('[data-visit]').forEach((btn) => {
    btn.onclick = () => {
      const place = state.places.find((item) => item.id === btn.dataset.visit);
      if (!place) return;
      place.visited = !place.visited;
      save();
      renderList();
    };
  });
  $$('[data-share]').forEach((btn) => {
    btn.onclick = () => showShare(state.places.find((item) => item.id === btn.dataset.share));
  });
  $$('[data-del]').forEach((btn) => {
    btn.onclick = () => {
      state.places = state.places.filter((item) => item.id !== btn.dataset.del);
      save();
      renderList();
    };
  });

  $('#placeLocked').classList.toggle('hide', LICENSE.isPro(APP) || state.places.length < FREE_PLACES);
}

function addPlace() {
  const name = $('#placeName').value.trim();
  if (!name) { toast('先写地点名'); return; }
  if (!LICENSE.isPro(APP) && state.places.length >= FREE_PLACES) {
    toast('免费版最多 10 个地点');
    openPro();
    return;
  }
  state.places.push({
    id: String(Date.now()),
    name,
    area: $('#placeArea').value.trim(),
    tag: $('#placeTag').value,
    note: $('#placeNote').value.trim(),
    visited: false,
  });
  save();
  $('#placeName').value = '';
  $('#placeArea').value = '';
  $('#placeNote').value = '';
  renderList();
  toast('已记下');
}

function pick() {
  const pool = state.places.filter((place) => !place.visited && matches(place));
  const fallback = state.places.filter(matches);
  const candidates = pool.length ? pool : fallback;
  if (!candidates.length) { toast('先添加地点，或者换个标签'); return; }
  clearInterval(state.timer);
  let ticks = 0;
  state.timer = setInterval(() => {
    const random = candidates[Math.floor(Math.random() * candidates.length)];
    $('#pickName').textContent = random.name;
    $('#pickMeta').textContent = `${random.tag} · ${random.area || '未填区域'}`;
    ticks += 1;
    if (ticks > 9) {
      clearInterval(state.timer);
      const final = candidates[Math.floor(Math.random() * candidates.length)];
      state.picked = final;
      $('#pickName').textContent = final.name;
      $('#pickMeta').textContent = `${final.tag} · ${final.area || '未填区域'}${final.note ? ` · ${final.note}` : ''}`;
      showShare(final);
    }
  }, 80);
}

function shareText(place) {
  if (!place) return '';
  const link = `https://uri.amap.com/search?keyword=${encodeURIComponent(place.name + (place.area ? ' ' + place.area : ''))}`;
  return `今天去：${place.name}${place.area ? `（${place.area}）` : ''}\n${place.note || ''}\n${link}`.trim();
}

function showShare(place) {
  if (!place) return;
  $('#shareCard').classList.remove('hide');
  $('#sharePreview').textContent = shareText(place);
  $('#shareCard').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

async function copyShare() {
  const text = $('#sharePreview').textContent;
  if (!text) return;
  try {
    await navigator.clipboard.writeText(text);
    toast('已复制');
  } catch (_) { toast('复制失败，请手动选择'); }
}

function exportList() {
  if (!LICENSE.isPro(APP)) { openPro(); return; }
  const text = state.places.map((place) => `${place.visited ? '[x]' : '[ ]'} ${place.name} · ${place.tag} · ${place.area || ''} ${place.note || ''}`.trim()).join('\n');
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = '我的城市清单.txt';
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
    renderList();
  },
});

function openPro() { pro.open(); }

$('#addPlaceBtn').onclick = addPlace;
$('#pickBtn').onclick = pick;
$('#copyShareBtn').onclick = copyShare;
$('#exportBtn').onclick = exportList;

renderTags();
renderList();

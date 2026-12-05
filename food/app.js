const APP = 'FOOD';
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

const FOODS = [
  ['米饭', 116], ['馒头', 223], ['面条', 110], ['粥', 46], ['米粉', 109], ['燕麦', 338],
  ['面包', 265], ['包子', 227], ['饺子', 240], ['油条', 388], ['煎饼', 333], ['粽子', 195],
  ['月饼', 421], ['方便面', 472], ['鸡蛋', 144], ['鸡胸肉', 133], ['鸡腿', 181], ['牛肉', 125],
  ['猪肉', 395], ['排骨', 278], ['鱼', 110], ['三文鱼', 139], ['虾', 93], ['螃蟹', 103],
  ['豆腐', 82], ['豆浆', 31], ['牛奶', 54], ['酸奶', 72], ['奶酪', 328], ['火腿肠', 212],
  ['西兰花', 34], ['青菜', 15], ['生菜', 13], ['黄瓜', 16], ['番茄', 18], ['土豆', 77],
  ['红薯', 86], ['玉米', 112], ['南瓜', 23], ['蘑菇', 24], ['苹果', 53], ['香蕉', 93],
  ['橙子', 48], ['葡萄', 69], ['西瓜', 30], ['梨', 51], ['桃子', 42], ['奇异果', 61],
  ['蓝莓', 57], ['牛油果', 160], ['坚果', 600], ['巧克力', 546], ['蛋糕', 347], ['冰淇淋', 207],
  ['薯条', 312], ['炸鸡', 279], ['汉堡', 295], ['披萨', 266], ['沙拉', 50], ['奶茶', 60],
  ['可乐', 43], ['啤酒', 43], ['美式咖啡', 2], ['拿铁', 55],
];

const state = {
  entries: JSON.parse(localStorage.getItem('food.entries') || '[]'),
  target: Number(localStorage.getItem('food.target') || 1600),
  weights: JSON.parse(localStorage.getItem('food.weights') || '[]'),
  fastEnd: Number(localStorage.getItem('food.fast') || 0),
  fastTimer: null,
};

function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('show'), 2400);
}

function todayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function saveEntries() {
  localStorage.setItem('food.entries', JSON.stringify(state.entries.slice(-2000)));
}

function lookup(name) {
  const query = name.trim().toLowerCase();
  if (!query) return null;
  const exact = FOODS.find(([food]) => food === name.trim());
  if (exact) return { name: exact[0], per100: exact[1] };
  const fuzzy = FOODS.find(([food]) => food.includes(name.trim()) || name.trim().includes(food));
  return fuzzy ? { name: fuzzy[0], per100: fuzzy[1] } : null;
}

function addFood() {
  const query = $('#foodSearch').value.trim();
  const food = lookup(query);
  if (!food) { toast('食物库里没有，换一个常见写法试试'); return; }
  const grams = Number($('#foodGrams').value);
  if (!(grams > 0)) { toast('填一下克数'); return; }
  const entry = {
    id: String(Date.now()),
    date: todayKey(),
    name: food.name,
    grams: Math.round(grams),
    kcal: Math.round((grams / 100) * food.per100),
    meal: $('#foodMeal').value,
    created: Date.now(),
  };
  state.entries.push(entry);
  saveEntries();
  $('#foodSearch').value = '';
  renderToday();
  renderWeek();
  toast(`已记：${entry.name} ${entry.grams}g ≈ ${entry.kcal} 千卡`);
}

function renderToday() {
  const today = todayKey();
  const items = state.entries.filter((entry) => entry.date === today).sort((a, b) => b.created - a.created);
  const eaten = items.reduce((sum, entry) => sum + entry.kcal, 0);
  const remaining = state.target - eaten;
  const ratio = Math.min(1, eaten / state.target);
  const color = remaining < 0 ? '#b4483f' : '#6f8b7a';
  $('#ring').style.background = `conic-gradient(${color} ${Math.round(ratio * 360)}deg, #ece5d7 ${Math.round(ratio * 360)}deg)`;
  $('#eaten').textContent = eaten;
  $('#remaining').textContent = Math.abs(remaining);
  $('#remaining').nextElementSibling.textContent = remaining < 0 ? '已超出' : '还能吃';
  $('#target').value = state.target;

  const meals = ['早餐', '午餐', '晚餐', '加餐'];
  $('#macros').innerHTML = meals.map((meal) => {
    const kcal = items.filter((entry) => entry.meal === meal).reduce((sum, entry) => sum + entry.kcal, 0);
    return `<span class="macro">${meal} ${kcal}</span>`;
  }).join('');

  $('#entries').innerHTML = items.length
    ? items.map((entry) => `
        <div class="entry">
          <div>
            <div>${escapeHtml(entry.name)} · ${entry.grams}g</div>
            <div class="meta">${entry.meal} · ${new Date(entry.created).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}</div>
          </div>
          <div class="row">
            <span class="kcal">${entry.kcal} 千卡</span>
            <button class="btn small ghost" data-del-entry="${entry.id}">删</button>
          </div>
        </div>`).join('')
    : '<p class="tiny">今天还没记录。吃之前记一笔，比吃完再后悔有用。</p>';

  $$('[data-del-entry]').forEach((btn) => {
    btn.onclick = () => {
      state.entries = state.entries.filter((entry) => entry.id !== btn.dataset.delEntry);
      saveEntries();
      renderToday();
      renderWeek();
    };
  });

  $('#mealHint').textContent = `${items.length} 条记录`;
}

function renderWeek() {
  const days = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - offset);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const kcal = state.entries.filter((entry) => entry.date === key).reduce((sum, entry) => sum + entry.kcal, 0);
    days.push({ key, kcal, label: '日一二三四五六'[d.getDay()], today: offset === 0 });
  }
  const max = Math.max(state.target, ...days.map((day) => day.kcal));
  $('#weekBars').innerHTML = days.map((day) => `
    <div class="week-bar-wrap">
      <div class="week-bar ${day.kcal > state.target ? 'over' : ''} ${day.today ? 'today' : ''}" style="height:${Math.max(3, Math.round((day.kcal / max) * 76))}px" title="${day.kcal} 千卡"></div>
      <div class="week-label">${day.label}</div>
    </div>`).join('');
  const total = days.reduce((sum, day) => sum + day.kcal, 0);
  const logged = days.filter((day) => day.kcal > 0).length;
  $('#weekHint').textContent = `${logged} 天有记录，合计约 ${total} 千卡，平均 ${logged ? Math.round(total / logged) : 0} 千卡/天。`;
}

function renderFast() {
  const pro = LICENSE.isPro(APP);
  $('#fastLocked').classList.toggle('hide', pro);
  if (state.fastEnd && state.fastEnd > Date.now()) {
    $('#fastBtn').textContent = '结束';
    updateFastClock();
  } else {
    state.fastEnd = 0;
    localStorage.removeItem('food.fast');
    $('#fastClock').textContent = '未开始';
    $('#fastBtn').textContent = '开始';
    $('#fastHint').textContent = '开始后 16 小时不吃东西，只喝水/黑咖啡。';
  }
}

function startFast() {
  if (state.fastEnd && state.fastEnd > Date.now()) {
    state.fastEnd = 0;
    localStorage.removeItem('food.fast');
    renderFast();
    toast('已结束这次轻断食');
    return;
  }
  if (!LICENSE.isPro(APP)) { openPro(); return; }
  state.fastEnd = Date.now() + 16 * 3600000;
  localStorage.setItem('food.fast', String(state.fastEnd));
  renderFast();
  toast('16 小时开始。饿得难受就停，别硬扛。');
}

function updateFastClock() {
  if (!state.fastEnd) return;
  const left = state.fastEnd - Date.now();
  if (left <= 0) {
    $('#fastClock').textContent = '完成 16 小时';
    $('#fastBtn').textContent = '重新开始';
    $('#fastHint').textContent = '到点了。按自己的节奏恢复进食。';
    return;
  }
  const hours = Math.floor(left / 3600000);
  const minutes = Math.floor((left % 3600000) / 60000);
  $('#fastClock').textContent = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  $('#fastHint').textContent = '断食进行中。水、黑咖啡、无糖茶可以。';
}

function renderWeights() {
  const pro = LICENSE.isPro(APP);
  $('#weightLocked').classList.toggle('hide', pro);
  const list = state.weights.slice(-10).reverse();
  $('#weightList').innerHTML = list.length
    ? list.map((item, index) => {
        const previous = list[index + 1];
        const delta = previous ? (item.kg - previous.kg).toFixed(1) : '';
        return `<div class="weight-entry"><span>${item.date}</span><span><strong>${item.kg} kg</strong> <span class="tiny">${delta ? (delta > 0 ? `+${delta}` : delta) : ''}</span></span></div>`;
      }).join('')
    : '<p class="tiny">还没有体重记录。</p>';
}

function addWeight() {
  if (!LICENSE.isPro(APP)) { openPro(); return; }
  const value = Number(prompt('今天体重（kg）'));
  if (!(value > 20 && value < 300)) return;
  const date = todayKey();
  state.weights = state.weights.filter((item) => item.date !== date);
  state.weights.push({ date, kg: Math.round(value * 10) / 10 });
  localStorage.setItem('food.weights', JSON.stringify(state.weights.slice(-365)));
  renderWeights();
  toast('已记录');
}

function renderFoodList() {
  $('#foodList').innerHTML = FOODS.map(([name, kcal]) => `<option value="${name}">${kcal} 千卡/100g</option>`).join('');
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
    renderFast();
    renderWeights();
  },
});

function openPro() { pro.open(); }

$('#addFoodBtn').onclick = addFood;
$('#foodSearch').addEventListener('keydown', (event) => { if (event.key === 'Enter') addFood(); });
$('#target').onchange = () => {
  const value = Number($('#target').value);
  if (value >= 800 && value <= 4000) {
    state.target = value;
    localStorage.setItem('food.target', String(value));
    renderToday();
    renderWeek();
  }
};
$('#fastBtn').onclick = startFast;
$('#addWeightBtn').onclick = addWeight;

if (state.fastEnd) {
  state.fastTimer = setInterval(updateFastClock, 1000);
}

renderFoodList();
renderToday();
renderWeek();
renderFast();
renderWeights();
setInterval(updateFastClock, 30000);

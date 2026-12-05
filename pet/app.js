const APP = 'PET';
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

const state = {
  pets: JSON.parse(localStorage.getItem('pet.pets') || '[]'),
  currentId: localStorage.getItem('pet.current') || '',
};

function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('show'), 2400);
}

function todayKey(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function save() {
  localStorage.setItem('pet.pets', JSON.stringify(state.pets));
  localStorage.setItem('pet.current', state.currentId);
}

function currentPet() {
  return state.pets.find((pet) => pet.id === state.currentId) || state.pets[0] || null;
}

function escapeHtml(text) {
  return String(text || '').replace(/[&<>"']/g, (ch) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[ch]));
}

function daysUntil(date) {
  if (!date) return null;
  const target = new Date(date + 'T00:00:00');
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return Math.round((target - now) / 86400000);
}

function dueLabel(date) {
  const days = daysUntil(date);
  if (days === null) return { text: '未记录', cls: '' };
  if (days < 0) return { text: `逾期 ${-days} 天`, cls: 'overdue' };
  if (days === 0) return { text: '就是今天', cls: 'soon' };
  if (days <= 14) return { text: `${days} 天后`, cls: 'soon' };
  return { text: `${days} 天后`, cls: '' };
}

function ageText(birthday) {
  if (!birthday) return '';
  const birth = new Date(birthday + 'T00:00:00');
  const now = new Date();
  let months = (now.getFullYear() - birth.getFullYear()) * 12 + now.getMonth() - birth.getMonth();
  if (now.getDate() < birth.getDate()) months -= 1;
  if (months < 0) return '';
  if (months < 12) return `${months} 个月`;
  return `${Math.floor(months / 12)} 岁 ${months % 12} 个月`;
}

function renderChips() {
  $('#petChips').innerHTML = state.pets.map((pet) => (
    `<button class="pet-chip ${pet.id === state.currentId ? 'active' : ''}" data-pet="${pet.id}">${escapeHtml(pet.name)}</button>`
  )).join('') || '<span class="tiny">还没有宠物</span>';
  $$('[data-pet]').forEach((btn) => {
    btn.onclick = () => {
      state.currentId = btn.dataset.pet;
      save();
      renderChips();
      renderPet();
    };
  });
}

function renderPet() {
  const pet = currentPet();
  const panelIds = ['petPanel', 'weightCard', 'vaccineCard', 'dewormCard', 'expenseCard', 'dataCard'];
  panelIds.forEach((id) => $(`#${id}`).classList.toggle('hide', !pet));
  $('#petLocked').classList.toggle('hide', LICENSE.isPro(APP) || state.pets.length < 1);
  if (!pet) return;

  $('#petTitle').textContent = `${pet.name} · ${pet.species}`;
  const latest = (pet.weights || []).slice().sort((a, b) => a.date.localeCompare(b.date)).pop();
  $('#petWeight').textContent = latest ? latest.kg : '—';
  $('#petMeta').textContent = [ageText(pet.birthday), pet.birthday ? `生日 ${pet.birthday}` : ''].filter(Boolean).join(' · ');

  const nextVaccine = (pet.vaccines || []).filter((item) => item.next).sort((a, b) => a.next.localeCompare(b.next))[0];
  const nextDeworm = (pet.deworms || []).filter((item) => item.next).sort((a, b) => a.next.localeCompare(b.next))[0];
  setDue($('#vaccineDue'), nextVaccine ? dueLabel(nextVaccine.next) : { text: '未记录', cls: '' }, $('#vaccineDue').parentElement);
  setDue($('#dewormDue'), nextDeworm ? dueLabel(nextDeworm.next) : { text: '未记录', cls: '' }, $('#dewormDue').parentElement);

  const month = todayKey().slice(0, 7);
  const cost = (pet.expenses || []).filter((item) => item.date.startsWith(month)).reduce((sum, item) => sum + Number(item.amount || 0), 0);
  $('#monthCost').textContent = `¥${Math.round(cost)}`;

  renderWeights(pet);
  renderVaccines(pet);
  renderDeworms(pet);
  renderExpenses(pet);
}

function setDue(el, info, parent) {
  el.textContent = info.text;
  parent.classList.remove('soon', 'overdue');
  if (info.cls) parent.classList.add(info.cls);
}

function renderWeights(pet) {
  const list = (pet.weights || []).slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 8);
  $('#weightList').innerHTML = list.length
    ? list.map((item, index) => `
        <div class="row-item">
          <div><div>${item.kg} kg</div><div class="meta">${item.date}</div></div>
          <button class="del" data-del-weight="${index}">删</button>
        </div>`).join('')
    : '<p class="tiny">还没有体重记录。</p>';
  $$('[data-del-weight]').forEach((btn) => {
    btn.onclick = () => {
      const target = list[Number(btn.dataset.delWeight)];
      pet.weights = pet.weights.filter((item) => !(item.date === target.date && item.kg === target.kg));
      save();
      renderPet();
    };
  });
}

function renderVaccines(pet) {
  const list = (pet.vaccines || []).slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  $('#vaccineList').innerHTML = list.length
    ? list.map((item) => {
        const due = dueLabel(item.next);
        return `<div class="row-item">
          <div><div>${escapeHtml(item.name || '疫苗')}</div><div class="meta">接种 ${item.date || '—'}${item.next ? ` · 下次 ${item.next}` : ''}</div></div>
          <div class="row"><span class="tag ${due.cls}">${due.text}</span><button class="del" data-del-vaccine="${item.id}">删</button></div>
        </div>`;
      }).join('')
    : '<p class="tiny">还没有疫苗记录。</p>';
  $$('[data-del-vaccine]').forEach((btn) => {
    btn.onclick = () => {
      pet.vaccines = pet.vaccines.filter((item) => item.id !== btn.dataset.delVaccine);
      save();
      renderPet();
    };
  });
}

function renderDeworms(pet) {
  const list = (pet.deworms || []).slice().sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  $('#dewormList').innerHTML = list.length
    ? list.map((item) => {
        const due = dueLabel(item.next);
        return `<div class="row-item">
          <div><div>驱虫</div><div class="meta">本次 ${item.date || '—'}${item.next ? ` · 下次 ${item.next}` : ''}</div></div>
          <div class="row"><span class="tag ${due.cls}">${due.text}</span><button class="del" data-del-deworm="${item.id}">删</button></div>
        </div>`;
      }).join('')
    : '<p class="tiny">还没有驱虫记录。</p>';
  $$('[data-del-deworm]').forEach((btn) => {
    btn.onclick = () => {
      pet.deworms = pet.deworms.filter((item) => item.id !== btn.dataset.delDeworm);
      save();
      renderPet();
    };
  });
}

function renderExpenses(pet) {
  const list = (pet.expenses || []).slice().sort((a, b) => b.date.localeCompare(a.date)).slice(0, 12);
  $('#expenseList').innerHTML = list.length
    ? list.map((item) => `
        <div class="row-item">
          <div><div>${escapeHtml(item.item || '花费')}</div><div class="meta">${item.date}</div></div>
          <div class="row"><strong>¥${Number(item.amount).toFixed(0)}</strong><button class="del" data-del-expense="${item.id}">删</button></div>
        </div>`).join('')
    : '<p class="tiny">还没有花费记录。</p>';
  $$('[data-del-expense]').forEach((btn) => {
    btn.onclick = () => {
      pet.expenses = pet.expenses.filter((item) => item.id !== btn.dataset.delExpense);
      save();
      renderPet();
    };
  });
}

function addPet() {
  const name = $('#petName').value.trim();
  if (!name) { toast('先写名字'); return; }
  if (!LICENSE.isPro(APP) && state.pets.length >= 1) {
    toast('免费版 1 只宠物');
    openPro();
    return;
  }
  const pet = {
    id: String(Date.now()),
    name,
    species: $('#petSpecies').value,
    birthday: $('#petBirthday').value,
    weights: [],
    vaccines: [],
    deworms: [],
    expenses: [],
  };
  state.pets.push(pet);
  state.currentId = pet.id;
  save();
  $('#petName').value = '';
  $('#petForm').classList.add('hide');
  renderChips();
  renderPet();
}

function addWeight() {
  const pet = currentPet();
  const kg = Number($('#weightKg').value);
  if (!pet || !(kg > 0)) { toast('填一下体重'); return; }
  pet.weights.push({ date: $('#weightDate').value || todayKey(), kg });
  save();
  $('#weightKg').value = '';
  renderPet();
}

function addVaccine() {
  const pet = currentPet();
  if (!pet) return;
  const name = $('#vaccineName').value.trim() || '疫苗';
  pet.vaccines.push({
    id: String(Date.now()),
    name,
    date: $('#vaccineDate').value,
    next: $('#vaccineNext').value,
  });
  save();
  $('#vaccineName').value = '';
  renderPet();
}

function addDeworm() {
  const pet = currentPet();
  if (!pet) return;
  pet.deworms.push({ id: String(Date.now()), date: $('#dewormDate').value, next: $('#dewormNext').value });
  save();
  renderPet();
}

function addExpense() {
  const pet = currentPet();
  const amount = Number($('#expenseAmount').value);
  if (!pet || !(amount > 0)) { toast('填一下金额'); return; }
  pet.expenses.push({
    id: String(Date.now()),
    item: $('#expenseItem').value.trim() || '花费',
    amount,
    date: $('#expenseDate').value || todayKey(),
  });
  save();
  $('#expenseItem').value = '';
  $('#expenseAmount').value = '';
  renderPet();
}

function exportData() {
  if (!LICENSE.isPro(APP)) { openPro(); return; }
  const blob = new Blob([JSON.stringify(state.pets, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `宠物健康本_${todayKey()}.json`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}

function importData(event) {
  if (!LICENSE.isPro(APP)) { openPro(); return; }
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(reader.result);
      if (!Array.isArray(data)) throw new Error('格式不对');
      state.pets = data;
      state.currentId = data[0] ? data[0].id : '';
      save();
      renderChips();
      renderPet();
      toast('已导入');
    } catch (error) {
      toast('导入失败，检查 JSON 文件');
    }
  };
  reader.readAsText(file);
}

const pro = LICENSE.wire(APP, {
  modal: $('#proModal'),
  input: $('#licenseInput'),
  activate: $('#activateBtn'),
  close: $('#closeProBtn'),
  openers: [$('#proBtn')],
  onChange: (isPro) => {
    if (isPro) toast('已解锁 Pro');
    renderPet();
  },
});

function openPro() { pro.open(); }

$('#addPetBtn').onclick = () => $('#petForm').classList.toggle('hide');
$('#savePetBtn').onclick = addPet;
$('#addWeightBtn').onclick = addWeight;
$('#addVaccineBtn').onclick = addVaccine;
$('#addDewormBtn').onclick = addDeworm;
$('#addExpenseBtn').onclick = addExpense;
$('#exportBtn').onclick = exportData;
$('#importFile').onchange = importData;

['#weightDate', '#vaccineDate', '#vaccineNext', '#dewormDate', '#dewormNext', '#expenseDate'].forEach((sel) => { $(sel).value = todayKey(); });
if (state.pets.length && !state.pets.some((pet) => pet.id === state.currentId)) {
  state.currentId = state.pets[0].id;
}
renderChips();
renderPet();

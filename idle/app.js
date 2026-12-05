const APP = 'IDLE';
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

const W = 1080;
const H = 1440;
const PAD = 72;
const FONT = '"PingFang SC","Microsoft YaHei",system-ui,sans-serif';

const FIELD_IDS = ['title', 'brand', 'age', 'condition', 'location', 'price', 'original', 'delivery', 'note'];

const state = {
  images: [],
  fields: JSON.parse(localStorage.getItem('idle.fields') || '{}'),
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

function values() {
  return {
    title: $('#title').value.trim(),
    brand: $('#brand').value.trim(),
    age: $('#age').value.trim(),
    condition: $('#condition').value,
    location: $('#location').value.trim(),
    price: $('#price').value.trim(),
    original: $('#original').value.trim(),
    delivery: $('#delivery').value,
    note: $('#note').value.trim(),
  };
}

function saveFields() {
  const data = values();
  localStorage.setItem('idle.fields', JSON.stringify(data));
}

function restoreFields() {
  FIELD_IDS.forEach((id) => {
    if (state.fields[id]) $('#' + id).value = state.fields[id];
  });
}

function roundPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawCover(ctx, img, x, y, w, h, r) {
  if (!img || !img.complete || !img.naturalWidth) return;
  ctx.save();
  roundPath(ctx, x, y, w, h, r);
  ctx.clip();
  const scale = Math.max(w / img.width, h / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  ctx.restore();
}

function wrapLines(ctx, text, maxWidth, maxLines) {
  const lines = [];
  let current = '';
  for (const ch of String(text || '')) {
    const next = current + ch;
    if (ctx.measureText(next).width > maxWidth && current) {
      lines.push(current);
      current = ch;
      if (lines.length === maxLines - 1) break;
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);
  if (lines.length === maxLines) {
    const last = lines[maxLines - 1];
    if (ctx.measureText(lines.join('')).width > maxWidth && last.length > 2) {
      lines[maxLines - 1] = last.slice(0, -1) + '…';
    }
  }
  return lines;
}

function drawChips(ctx, chips, x, y) {
  let cursor = x;
  ctx.font = `500 27px ${FONT}`;
  chips.forEach((text) => {
    const width = ctx.measureText(text).width + 44;
    if (cursor + width > W - PAD) return;
    ctx.fillStyle = '#EDE1CE';
    roundPath(ctx, cursor, y, width, 54, 27);
    ctx.fill();
    ctx.fillStyle = '#6B5C49';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, cursor + 22, y + 28);
    cursor += width + 12;
  });
}

function photoRects(count) {
  const x = PAD;
  const y = 400;
  const w = W - PAD * 2;
  const h = 640;
  const gap = 10;
  if (count <= 1) return [[x, y, w, h]];
  if (count === 2) {
    return [[x, y, (w - gap) / 2, h], [x + (w + gap) / 2, y, (w - gap) / 2, h]];
  }
  if (count === 3) {
    const big = (w - gap) * 0.62;
    const small = w - gap - big;
    return [
      [x, y, big, h],
      [x + big + gap, y, small, (h - gap) / 2],
      [x + big + gap, y + (h + gap) / 2, small, (h - gap) / 2],
    ];
  }
  const halfW = (w - gap) / 2;
  const halfH = (h - gap) / 2;
  return [
    [x, y, halfW, halfH],
    [x + halfW + gap, y, halfW, halfH],
    [x, y + halfH + gap, halfW, halfH],
    [x + halfW + gap, y + halfH + gap, halfW, halfH],
  ];
}

function draw() {
  const canvas = $('#canvas');
  const ctx = canvas.getContext('2d');
  const data = values();
  const isPro = LICENSE.isPro(APP);
  const images = isPro ? state.images.slice(0, 4) : state.images.slice(0, 1);

  ctx.fillStyle = '#F7F0E2';
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = '#EFE2CC';
  ctx.beginPath();
  ctx.arc(W - 60, 40, 190, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.35;
  ctx.beginPath();
  ctx.arc(30, H - 40, 150, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = '#B4552F';
  ctx.font = `700 25px ${FONT}`;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('闲置转让', PAD, 106);
  ctx.fillStyle = '#A4937D';
  ctx.font = `500 21px ${FONT}`;
  ctx.fillText('SECOND-HAND', PAD + 128, 106);

  ctx.fillStyle = '#2E2A25';
  ctx.font = `700 56px ${FONT}`;
  const title = wrapLines(ctx, data.title || '宝宝闲置好物', W - PAD * 2, 2);
  title.forEach((line, index) => ctx.fillText(line, PAD, 186 + index * 70));

  const price = data.price ? `¥${data.price}` : '面议';
  ctx.fillStyle = '#B4552F';
  ctx.font = `700 28px ${FONT}`;
  ctx.fillText('转让价', PAD, 322);
  ctx.fillStyle = '#C0502A';
  ctx.font = `700 ${data.price && data.price.length > 5 ? 64 : 82}px ${FONT}`;
  ctx.fillText(price, PAD, 396);

  if (data.original) {
    const text = `原价 ¥${data.original}`;
    ctx.font = `400 30px ${FONT}`;
    ctx.fillStyle = '#9C8B74';
    const width = ctx.measureText(text).width;
    ctx.fillText(text, W - PAD - width, 380);
    ctx.strokeStyle = '#9C8B74';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(W - PAD - width, 370);
    ctx.lineTo(W - PAD, 370);
    ctx.stroke();
  }

  if (images.length) {
    photoRects(images.length).forEach((rect, index) => {
      drawCover(ctx, images[index].img, rect[0], rect[1], rect[2], rect[3], 26);
    });
  } else {
    ctx.fillStyle = '#FCF8F0';
    roundPath(ctx, PAD, 400, W - PAD * 2, 640, 26);
    ctx.fill();
    ctx.strokeStyle = '#D9C8AE';
    ctx.lineWidth = 3;
    ctx.setLineDash([14, 12]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#B4A38A';
    ctx.font = `500 32px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('添一张实物照片', W / 2, 700);
    ctx.font = `400 25px ${FONT}`;
    ctx.fillText('自然光、干净背景，更容易转让', W / 2, 744);
    ctx.textAlign = 'left';
  }

  const chips = [data.brand, data.age, data.condition, data.location].filter(Boolean);
  if (chips.length) drawChips(ctx, chips, PAD, 1072);

  if (data.note) {
    ctx.fillStyle = '#5D5348';
    ctx.font = `400 33px ${FONT}`;
    wrapLines(ctx, data.note, W - PAD * 2, 2).forEach((line, index) => {
      ctx.fillText(line, PAD, 1190 + index * 48);
    });
  }

  ctx.strokeStyle = 'rgba(120, 102, 80, .18)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(PAD, 1290);
  ctx.lineTo(W - PAD, 1290);
  ctx.stroke();

  ctx.fillStyle = '#3C352C';
  ctx.font = `600 29px ${FONT}`;
  ctx.fillText(data.delivery || '同城自提', PAD, 1348);

  ctx.fillStyle = '#8D7D67';
  ctx.font = `400 26px ${FONT}`;
  const tail = '同城优先 · 私信联系';
  const tailWidth = ctx.measureText(tail).width;
  ctx.fillText(tail, W - PAD - tailWidth, 1348);

  if (!isPro) {
    ctx.fillStyle = 'rgba(120, 104, 82, .5)';
    ctx.font = `400 21px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('由「闲置发布卡」生成', W / 2, 1400);
    ctx.textAlign = 'left';
  }
}

let renderTimer = null;
function scheduleDraw() {
  clearTimeout(renderTimer);
  renderTimer = setTimeout(draw, 80);
}

function renderThumbs() {
  $('#thumbs').innerHTML = state.images.map((image, index) => `
    <div class="thumb">
      <img src="${image.url}" alt="">
      <button data-remove="${index}">×</button>
    </div>`).join('');
  $$('[data-remove]').forEach((btn) => {
    btn.onclick = () => {
      URL.revokeObjectURL(state.images[Number(btn.dataset.remove)].url);
      state.images.splice(Number(btn.dataset.remove), 1);
      renderThumbs();
      draw();
    };
  });
  $('#photoHint').textContent = LICENSE.isPro(APP) ? `${state.images.length}/4 张` : '免费 1 张';
  $('#proLocked').classList.toggle('hide', LICENSE.isPro(APP));
}

function addFiles(files) {
  const list = Array.from(files || []).filter((file) => file.type.startsWith('image/'));
  if (!list.length) return;
  const limit = LICENSE.isPro(APP) ? 4 : 1;
  list.forEach((file) => {
    if (state.images.length >= limit) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => draw();
    img.src = url;
    state.images.push({ img, url });
  });
  if (list.length + state.images.length > limit && !LICENSE.isPro(APP)) {
    toast('免费版 1 张；Pro 可拼 2–4 张');
  }
  renderThumbs();
  draw();
}

function listingText() {
  const data = values();
  const lines = [];
  lines.push(`【闲置转让】${data.title || '宝宝闲置好物'}`);
  if (data.brand) lines.push(`品牌：${data.brand}`);
  if (data.age) lines.push(`适用：${data.age}`);
  lines.push(`成色：${data.condition}`);
  lines.push(`价格：${data.price ? `¥${data.price}` : '面议'}${data.original ? `（原价 ¥${data.original}）` : ''}`);
  if (data.location) lines.push(`位置：${data.location}`);
  lines.push(`交付：${data.delivery}`);
  if (data.note) lines.push(data.note);
  lines.push('有意私信，同城可当面验货。');
  return lines.join('\n');
}

function renderListing() {
  $('#listingText').textContent = listingText();
}

async function copyListing() {
  try {
    await navigator.clipboard.writeText(listingText());
    toast('文案已复制');
  } catch (_) { toast('复制失败，请手动选择'); }
}

function downloadCard() {
  const canvas = $('#canvas');
  const title = values().title || '宝宝闲置';
  canvas.toBlob((blob) => {
    if (!blob) { toast('生成失败，请重试'); return; }
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${title}-发布卡.png`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
    toast('已生成');
  }, 'image/png');
}

const pro = LICENSE.wire(APP, {
  modal: $('#proModal'),
  input: $('#licenseInput'),
  activate: $('#activateBtn'),
  close: $('#closeProBtn'),
  openers: [$('#proBtn')],
  onChange: (isPro) => {
    if (isPro) toast('已解锁 Pro');
    if (!isPro && state.images.length > 1) {
      state.images.slice(1).forEach((image) => URL.revokeObjectURL(image.url));
      state.images = state.images.slice(0, 1);
    }
    renderThumbs();
    draw();
  },
});

function openPro() { pro.open(); }

$('#photoInput').onchange = (event) => {
  addFiles(event.target.files);
  event.target.value = '';
};
$('#uploadBox').addEventListener('dragover', (event) => {
  event.preventDefault();
  $('#uploadBox').classList.add('drag');
});
$('#uploadBox').addEventListener('dragleave', () => $('#uploadBox').classList.remove('drag'));
$('#uploadBox').addEventListener('drop', (event) => {
  event.preventDefault();
  $('#uploadBox').classList.remove('drag');
  addFiles(event.dataTransfer.files);
});
$('#downloadBtn').onclick = downloadCard;
$('#copyBtn').onclick = copyListing;
FIELD_IDS.forEach((id) => {
  $('#' + id).addEventListener('input', () => {
    saveFields();
    renderListing();
    scheduleDraw();
  });
  $('#' + id).addEventListener('change', () => {
    saveFields();
    renderListing();
    scheduleDraw();
  });
});

restoreFields();
renderThumbs();
renderListing();
draw();

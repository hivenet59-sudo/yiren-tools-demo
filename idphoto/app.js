const APP = 'IDPHOTO';
const DPI = 300;
const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

const SPECS = {
  '1寸': [25, 35],
  '2寸': [35, 49],
  '小2寸': [33, 48],
  '签证': [35, 45],
  '美签': [51, 51],
  '驾照': [22, 32],
};

const state = {
  image: null,
  spec: '1寸',
  zoom: 1,
  offsetX: 0,
  offsetY: 0,
};

function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('show'), 2400);
}

function px(mm) {
  return Math.round((mm / 25.4) * DPI);
}

function specSize(key) {
  const [w, h] = SPECS[key];
  return { w: px(w), h: px(h), mmW: w, mmH: h };
}

function drawOn(ctx, width, height) {
  const image = state.image;
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  if (!image) return;
  const base = Math.max(width / image.width, height / image.height);
  const scale = base * state.zoom;
  const drawW = image.width * scale;
  const drawH = image.height * scale;
  const x = (width - drawW) / 2 + (state.offsetX / 100) * width * 0.35;
  const y = (height - drawH) / 2 + (state.offsetY / 100) * height * 0.35;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(image, x, y, drawW, drawH);
}

function renderPreview() {
  const spec = specSize(state.spec);
  const canvas = $('#preview');
  const maxW = 300;
  const maxH = 420;
  const ratio = Math.min(maxW / spec.w, maxH / spec.h);
  canvas.width = Math.max(1, Math.round(spec.w * ratio));
  canvas.height = Math.max(1, Math.round(spec.h * ratio));
  drawOn(canvas.getContext('2d'), canvas.width, canvas.height);
  $('#specNote').textContent = `${spec.mmW}×${spec.mmH}mm · ${spec.w}×${spec.h}px（300dpi）`;
  renderSheetInfo();
}

function sheetLayout() {
  const spec = specSize(state.spec);
  const paperW = px(152);
  const paperH = px(102);
  const margin = 30;
  const gap = 12;
  const cols = Math.max(1, Math.floor((paperW - margin * 2 + gap) / (spec.w + gap)));
  const rows = Math.max(1, Math.floor((paperH - margin * 2 + gap) / (spec.h + gap)));
  return { spec, paperW, paperH, margin, gap, cols, rows, count: cols * rows };
}

function renderSheetInfo() {
  const layout = sheetLayout();
  $('#sheetInfo').textContent = `6 寸纸可排 ${layout.cols}×${layout.rows} = ${layout.count} 张`;
}

function loadPhoto(event) {
  const file = event.target.files && event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    const image = new Image();
    image.onload = () => {
      state.image = image;
      state.zoom = 1;
      state.offsetX = 0;
      state.offsetY = 0;
      $('#zoom').value = 100;
      $('#offsetX').value = 0;
      $('#offsetY').value = 0;
      $('#zoomValue').textContent = '100%';
      $('#editor').classList.remove('hide');
      renderPreview();
      toast('照片已载入，拖动滑块调整');
    };
    image.src = reader.result;
  };
  reader.readAsDataURL(file);
}

function downloadCanvas(canvas, name) {
  canvas.toBlob((blob) => {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  }, 'image/png');
}

function downloadSingle() {
  if (!state.image) { toast('先上传照片'); return; }
  const spec = specSize(state.spec);
  const canvas = document.createElement('canvas');
  canvas.width = spec.w;
  canvas.height = spec.h;
  drawOn(canvas.getContext('2d'), spec.w, spec.h);
  downloadCanvas(canvas, `${state.spec}_证件照.png`);
}

function downloadSheet() {
  if (!LICENSE.isPro(APP)) { openPro(); return; }
  if (!state.image) { toast('先上传照片'); return; }
  const layout = sheetLayout();
  const { spec } = layout;
  const canvas = document.createElement('canvas');
  canvas.width = layout.paperW;
  canvas.height = layout.paperH;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const totalW = layout.cols * spec.w + (layout.cols - 1) * layout.gap;
  const totalH = layout.rows * spec.h + (layout.rows - 1) * layout.gap;
  const startX = Math.round((layout.paperW - totalW) / 2);
  const startY = Math.round((layout.paperH - totalH) / 2);

  const photo = document.createElement('canvas');
  photo.width = spec.w;
  photo.height = spec.h;
  drawOn(photo.getContext('2d'), spec.w, spec.h);

  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 1;
  ctx.setLineDash([5, 5]);
  for (let row = 0; row < layout.rows; row += 1) {
    for (let col = 0; col < layout.cols; col += 1) {
      const x = startX + col * (spec.w + layout.gap);
      const y = startY + row * (spec.h + layout.gap);
      ctx.drawImage(photo, x, y);
      ctx.strokeRect(x - 2, y - 2, spec.w + 4, spec.h + 4);
    }
  }
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.font = '13px "Microsoft YaHei", sans-serif';
  ctx.fillText(`6寸相纸 152×102mm · ${layout.count} 张 · 300dpi`, 30, layout.paperH - 12);
  downloadCanvas(canvas, `${state.spec}_6寸排版_${layout.count}张.png`);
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

$('#photoFile').onchange = loadPhoto;
$('#spec').onchange = (event) => {
  const select = event.target;
  const option = select.options[select.selectedIndex];
  if (option.dataset.pro && !LICENSE.isPro(APP)) {
    select.value = '1寸';
    state.spec = '1寸';
    openPro();
    return;
  }
  state.spec = select.value;
  renderPreview();
};
$('#zoom').oninput = (event) => {
  state.zoom = Number(event.target.value) / 100;
  $('#zoomValue').textContent = `${event.target.value}%`;
  renderPreview();
};
$('#offsetX').oninput = (event) => {
  state.offsetX = Number(event.target.value);
  renderPreview();
};
$('#offsetY').oninput = (event) => {
  state.offsetY = Number(event.target.value);
  renderPreview();
};
$('#downloadSingle').onclick = downloadSingle;
$('#downloadSheet').onclick = downloadSheet;

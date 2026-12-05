const APP = 'RESUME';
const $ = (sel) => document.querySelector(sel);

const STRONG_VERBS = ['主导', '负责', '搭建', '设计', '优化', '提升', '增长', '落地', '推动', '完成', '实现', '组织', '策划', '分析', '开发', '上线', '重构', '谈判', '带领', '管理', '交付', '转化', '拉新', '留存', '复购', '选品', '投放'];
const WEAK_WORDS = ['参与', '协助', '了解', '熟悉', '接触', '帮忙', '配合', '跟進', '跟进'];
const SECTIONS = ['教育', '工作', '实习', '项目', '技能', '证书', '校园', '经历', '自我评价', '荣誉'];
const KEYWORDS = ['运营', '数据', '分析', '用户', '增长', '转化', '留存', '复购', '投放', '广告', '供应链', '跨境', '电商', 'tiktok', '亚马逊', '独立站', '项目管理', '沟通', '协作', '英语', '泰语', 'excel', 'sql', 'python', 'ppt', 'tableau', 'crm', 'erp', 'seo', 'sem', '内容', '文案', '直播', '短视频', '选品', '库存', '物流', '客服', '销售', 'b端', 'c端', '产品', '需求', '原型', 'ab测试', 'a/b', 'roi', 'gmv', '社媒', '私域'];

let lastResult = null;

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

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function extractKeywords(text) {
  const lower = text.toLowerCase();
  return KEYWORDS.filter((word) => lower.includes(word));
}

function analyze(text, jd, role) {
  const lines = text.split(/\n+/).map((line) => line.trim()).filter(Boolean);
  const bodyLines = lines.filter((line) => line.length >= 12 && !SECTIONS.some((sec) => line === sec || line.startsWith(sec + '：') || line.startsWith(sec + ':')));
  const bullets = bodyLines.slice(0, 40);
  const hasPhone = /1[3-9]\d{9}/.test(text);
  const hasEmail = /[\w.+-]+@[\w-]+\.[\w.]+/.test(text);
  const sectionHits = SECTIONS.filter((sec) => text.includes(sec));
  const quantified = bullets.filter((line) => /\d/.test(line) && /[%％万kK千元人个次天月年倍]|小时/.test(line));
  const strongHits = bullets.filter((line) => STRONG_VERBS.some((verb) => line.includes(verb)));
  const weakCount = WEAK_WORDS.reduce((sum, word) => sum + (text.split(word).length - 1), 0);
  const firstPerson = (text.match(/我/g) || []).length;
  const longBullets = bullets.filter((line) => line.length > 100);
  const avgLen = bullets.length ? bullets.reduce((sum, line) => sum + line.length, 0) / bullets.length : 0;

  const jdKeywords = extractKeywords(jd);
  const resumeKeywords = extractKeywords(text);
  const matched = jdKeywords.filter((word) => resumeKeywords.includes(word));
  const keywordScore = jdKeywords.length ? Math.round((matched.length / jdKeywords.length) * 100) : null;

  const length = text.replace(/\s/g, '').length;
  const lengthScore = length < 400 ? 25 : length < 800 ? 65 : length <= 2800 ? 100 : 70;
  const structureScore = clamp(
    (sectionHits.length >= 3 ? 55 : sectionHits.length * 18) +
    (bullets.length >= 5 ? 25 : bullets.length * 5) +
    (bullets.length <= 25 ? 20 : 10),
    0, 100,
  );
  const quantifyScore = bullets.length ? clamp(Math.round((quantified.length / bullets.length) * 100), 0, 100) : 0;
  const actionScore = clamp(
    (bullets.length ? Math.round((strongHits.length / bullets.length) * 100) : 0) - Math.min(25, weakCount * 4),
    0, 100,
  );
  const clarityScore = clamp(
    100 - (firstPerson ? 15 : 0) - longBullets.length * 8 - (avgLen > 70 ? 15 : 0) - (avgLen < 15 && bullets.length > 3 ? 10 : 0),
    0, 100,
  );
  const contactScore = (hasPhone ? 55 : 0) + (hasEmail ? 45 : 0);

  const weights = jdKeywords.length
    ? { structure: 0.15, quantify: 0.2, action: 0.15, keyword: 0.2, clarity: 0.15, contact: 0.1, length: 0.05 }
    : { structure: 0.2, quantify: 0.25, action: 0.2, keyword: 0, clarity: 0.2, contact: 0.1, length: 0.05 };

  const scores = {
    structure: structureScore,
    quantify: quantifyScore,
    action: actionScore,
    keyword: keywordScore === null ? 0 : keywordScore,
    clarity: clarityScore,
    contact: contactScore,
    length: lengthScore,
  };

  let total = 0;
  Object.entries(weights).forEach(([key, weight]) => { total += scores[key] * weight; });
  total = Math.round(clamp(total, 0, 100));

  const issues = [];
  if (!hasPhone && !hasEmail) {
    issues.push({ severity: 3, title: '没有找到联系方式', advice: '在简历顶部放手机号和邮箱，HR 不用来回找。' });
  }
  if (bullets.length < 5) {
    issues.push({ severity: 3, title: `可读的经历条目只有 ${bullets.length} 条`, advice: '把工作/项目拆成 5–12 条「做了什么 + 结果」的短句，每条 1–2 行。' });
  }
  if (quantifyScore < 40) {
    issues.push({ severity: 3, title: '量化成果偏少', advice: '至少一半条目带数字：百分比、金额、人数、次数、周期。没有精确数字就写区间或规模。' });
  }
  if (weakCount >= 3) {
    issues.push({ severity: 2, title: `出现 ${weakCount} 次弱动词（参与/协助/了解…）`, advice: '换成能体现你动作的词：主导、搭建、推进、优化、交付；写不清自己做了什么，比没写更吃亏。' });
  }
  if (sectionHits.length < 3) {
    issues.push({ severity: 2, title: '简历结构不完整', advice: '至少包含：教育、工作/实习、项目、技能。标题单独成行，方便快速扫读。' });
  }
  if (length < 600) {
    issues.push({ severity: 2, title: `正文偏短（约 ${length} 字）`, advice: '补项目背景、你的动作和结果，不要只列职责。' });
  } else if (length > 3000) {
    issues.push({ severity: 2, title: `正文偏长（约 ${length} 字）`, advice: '删掉与目标岗位无关的经历，把最相关的 3 段放前面。' });
  }
  if (jdKeywords.length && keywordScore < 40) {
    issues.push({ severity: 3, title: `JD 关键词只覆盖 ${keywordScore}%`, advice: `JD 里出现但简历没写：${jdKeywords.filter((word) => !matched.includes(word)).slice(0, 8).join('、') || '—'}。有真实经历就补进去，没有就别硬写。` });
  }
  if (firstPerson >= 3) {
    issues.push({ severity: 1, title: `出现 ${firstPerson} 次「我」`, advice: '简历默认主语是你，删掉「我」，句子会更利落。' });
  }
  if (longBullets.length) {
    issues.push({ severity: 1, title: `${longBullets.length} 条经历超过 100 字`, advice: '一条只讲一件事；背景一句、动作一句、结果一句。' });
  }
  if (avgLen > 0 && avgLen < 15 && bullets.length > 4) {
    issues.push({ severity: 1, title: '经历条目太碎', advice: '把同类小事合并，每条至少说清「做了什么 + 带来什么变化」。' });
  }

  issues.sort((a, b) => b.severity - a.severity);

  const rewrites = bullets
    .filter((line) => !/\d/.test(line) || /^(负责|参与|协助|配合)/.test(line))
    .slice(0, 5)
    .map((line) => ({
      old: line,
      template: rewriteTemplate(line),
    }));

  return {
    total, scores, issues, rewrites, bullets: bullets.length,
    quantified: quantified.length, weakCount, keywordScore, jdKeywords, matched,
    length, hasPhone, hasEmail, sectionHits, role,
  };
}

function rewriteTemplate(line) {
  let core = line.replace(/^[-•·\d.、\s]+/, '');
  core = core.replace(/^(负责|参与|协助|配合)/, '主导/推进');
  const hasNumber = /\d/.test(core);
  const metric = hasNumber ? '把结果数字再补全（基数、变化、周期）' : '补一个结果数字（提升 %、节省 ¥、覆盖 人/次）';
  return `${core.replace(/。$/, '')}，通过【方法/动作】，使【指标】从【基线】到【结果】。${metric}。`;
}

function render(result) {
  lastResult = result;
  const { total, scores } = result;
  const ring = $('#scoreRing');
  const degrees = Math.round((total / 100) * 360);
  const color = total >= 80 ? '#6f8b7a' : total >= 65 ? '#c46f4a' : '#b4483f';
  ring.style.background = `conic-gradient(${color} ${degrees}deg, var(--accent-soft) ${degrees}deg)`;
  $('#scoreNum').textContent = total;

  const verdict = total >= 80 ? '可以直接投了' : total >= 65 ? '再改一轮更稳' : '建议先补结构和量化';
  const verdictEl = $('#verdict');
  verdictEl.textContent = verdict;
  verdictEl.className = total >= 80 ? 'verdict-good' : total >= 65 ? 'verdict-mid' : 'verdict-low';
  $('#scoreHint').textContent = `共 ${result.bullets} 条经历，${result.quantified} 条带数字${result.keywordScore === null ? '' : `，JD 关键词覆盖 ${result.keywordScore}%`}。`;

  const dims = [
    ['结构', scores.structure],
    ['量化', scores.quantify],
    ['动词', scores.action],
    ['清晰', scores.clarity],
    ['联系', scores.contact],
    ['篇幅', scores.length],
  ];
  if (result.keywordScore !== null) dims.splice(3, 0, ['匹配', scores.keyword]);
  $('#dims').innerHTML = dims.map(([label, value]) => `
    <div class="dim"><span>${label}</span><span class="dim-bar ${value < 55 ? 'low' : ''}"><i style="width:${value}%"></i></span><span>${value}</span></div>`).join('');

  const pro = LICENSE.isPro(APP);
  const visible = pro ? result.issues : result.issues.slice(0, 3);
  $('#issues').innerHTML = visible.length
    ? visible.map((issue) => `
        <div class="issue">
          <span class="dot ${issue.severity >= 3 ? '' : 'info'}"></span>
          <div class="body"><div class="title">${escapeHtml(issue.title)}</div><div class="advice">${escapeHtml(issue.advice)}</div></div>
        </div>`).join('')
    : '<p class="muted">没发现明显问题，注意按岗位微调关键词。</p>';

  const more = !pro && result.issues.length > 3;
  $('#issueLocked').classList.toggle('hide', !more);
  $('#unlockMoreBtn').classList.toggle('hide', !more);

  $('#rewriteCard').classList.toggle('hide', !pro || !result.rewrites.length);
  $('#rewrites').innerHTML = result.rewrites.map((item) => `
    <div class="rewrite">
      <div class="old">原句：${escapeHtml(item.old)}</div>
      <div class="new">改写模板：${escapeHtml(item.template)}</div>
    </div>`).join('');

  $('#exportCard').classList.toggle('hide', !pro);
  $('#result').classList.remove('hide');
  $('#result').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function runCheck() {
  const text = $('#resumeText').value.trim();
  if (text.length < 30) { toast('先把简历文字粘贴进来'); return; }
  const result = analyze(text, $('#jdText').value.trim(), $('#roleInput').value.trim());
  render(result);
}

function reportText(result) {
  const lines = [
    `简历体检报告 · ${result.total}/100`,
    result.role ? `目标岗位：${result.role}` : '',
    `结构 ${result.scores.structure} · 量化 ${result.scores.quantify} · 动词 ${result.scores.action} · 清晰 ${result.scores.clarity}`,
    '',
    '问题：',
    ...result.issues.map((issue, index) => `${index + 1}. ${issue.title}\n   ${issue.advice}`),
  ].filter(Boolean);
  if (result.rewrites.length) {
    lines.push('', '改写模板：');
    result.rewrites.forEach((item, index) => {
      lines.push(`${index + 1}. 原句：${item.old}`, `   模板：${item.template}`);
    });
  }
  return lines.join('\n');
}

async function copyReport() {
  if (!lastResult) return;
  try {
    await navigator.clipboard.writeText(reportText(lastResult));
    toast('报告已复制');
  } catch (_) { toast('复制失败，请手动选择'); }
}

const pro = LICENSE.wire(APP, {
  modal: $('#proModal'),
  input: $('#licenseInput'),
  activate: $('#activateBtn'),
  close: $('#closeProBtn'),
  openers: [$('#proBtn'), $('#unlockMoreBtn')],
  onChange: (isPro) => {
    if (isPro) toast('已解锁完整报告');
    if (lastResult) render(lastResult);
  },
});

$('#checkBtn').onclick = runCheck;
$('#copyReportBtn').onclick = copyReport;

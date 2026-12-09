'use strict';

const { variables, ruleBase, membership, evaluate, step } = Mamdani;
const $ = id => document.getElementById(id);
const display = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const inputNumber = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 6 });
const fmt = value => display.format(value);
const form = $('case-form');
const dialog = $('case-dialog');
const fields = [$('case-name'), $('computers'), $('hours')];
const queue = $('queue');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const initialTime = new URLSearchParams(location.search).get('waktu') === '1' ? 1 : 24;
const cases = [
  { id: 1, name: 'Lab A', computers: 8, hours: initialTime },
  { id: 2, name: 'Lab B', computers: 3, hours: 1 }
];
for (const entry of cases) entry.result = evaluate(entry.computers, entry.hours);
let selected = cases[0];
let editedCase = null;
let dialogTrigger = null;

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function renderQueue(animate) {
  const previous = new Map([...queue.children].map(item => [item.firstElementChild.dataset.caseId, item.getBoundingClientRect().top]));
  const sorted = [...cases].sort((a, b) => b.result.score - a.result.score || a.id - b.id);
  queue.replaceChildren(...sorted.map((entry, index) => {
    const item = element('li');
    const button = element('button', '', 'row');
    button.type = 'button';
    button.dataset.caseId = entry.id;
    button.setAttribute('aria-pressed', String(entry === selected));
    button.setAttribute('aria-label', `Urutan ${index + 1}, ${entry.name}, ${entry.computers} unit, ${inputNumber.format(entry.hours)} jam lagi, skor ${fmt(entry.result.score)}`);
    const name = element('span', '', 'case-name');
    name.append(element('strong', entry.name), element('small', `${entry.computers} unit, ${inputNumber.format(entry.hours)} jam lagi`));
    button.append(element('span', String(index + 1), 'rank'), name,
      element('span', fmt(entry.result.score), 'points'));
    button.addEventListener('click', () => {
      select(entry);
      queue.querySelector(`[data-case-id="${entry.id}"]`).focus();
    });
    item.append(button);
    return item;
  }));
  if (animate && !reduce.matches) {
    for (const item of queue.children) {
      const top = previous.get(item.firstElementChild.dataset.caseId);
      if (top === undefined) {
        item.animate([{opacity: .35, transform: 'translateY(8px)'}, {opacity: 1, transform: 'translateY(0)'}],
          {duration: 300, easing: 'cubic-bezier(.2,.72,.22,1)'});
        continue;
      }
      const delta = top - item.getBoundingClientRect().top;
      if (delta) item.animate([{transform: `translateY(${delta}px)`}, {transform: 'translateY(0)'}],
        {duration: 370, easing: 'cubic-bezier(.2,.72,.22,1)'});
    }
  }
}

function clearError() {
  $('form-error').hidden = true;
  for (const field of fields) field.removeAttribute('aria-invalid');
}

function select(entry, animate = false) {
  selected = entry;
  renderQueue(animate);
  renderResult(entry, animate);
}

function openEditor(entry, trigger) {
  editedCase = entry;
  dialogTrigger = trigger;
  clearError();
  const editing = Boolean(entry);
  dialog.dataset.mode = editing ? 'edit' : 'add';
  $('form-title').textContent = editing ? 'Edit ' + entry.name : 'Tambah kasus';
  $('submit-case').textContent = editing ? 'Hitung ulang' : 'Hitung dan tambah';
  fields[0].value = entry?.name ?? '';
  fields[1].value = entry?.computers ?? '';
  fields[2].value = entry?.hours ?? '';
  dialog.showModal();
  fields[0].focus();
}

form.addEventListener('input', clearError);
form.addEventListener('submit', event => {
  event.preventDefault();
  clearError();
  const name = fields[0].value.trim();
  const computers = fields[1].valueAsNumber;
  const hours = fields[2].valueAsNumber;
  const messages = [
    name ? '' : 'Masukkan nama kasus.',
    fields[1].validity.valid ? '' : 'Masukkan jumlah komputer berupa bilangan bulat dari 1 sampai 30.',
    fields[2].validity.valid ? '' : 'Masukkan waktu antara 0 dan 48 jam.'
  ];
  const bad = messages.findIndex(Boolean);
  if (bad !== -1) {
    const error = $('form-error');
    error.textContent = messages[bad];
    error.hidden = false;
    fields[bad].setAttribute('aria-invalid', 'true');
    fields[bad].focus();
    return;
  }
  const result = evaluate(computers, hours);
  const entry = editedCase ?? { id: cases.length + 1 };
  Object.assign(entry, { name, computers, hours, result });
  if (!editedCase) cases.push(entry);
  select(entry, true);
  dialog.close();
  $('status').textContent = `${entry.name}, skor ${fmt(result.score)} dari 100. Antrean diperbarui.`;
});

$('new-case').addEventListener('click', event => openEditor(null, event.currentTarget));
$('edit-case').addEventListener('click', event => openEditor(selected, event.currentTarget));
$('cancel-new').addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => dialogTrigger?.focus());

const colours = getComputedStyle(document.documentElement);
const colour = token => colours.getPropertyValue(token).trim();
const lineColours = ['--curve-low', '--curve-mid', '--curve-high'].map(colour);

function drawPlot(canvas, variable, curves, score) {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (width === 0 || height === 0) return;
  const scale = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  const left = 29, right = width - 13, top = 12, bottom = height - 25;
  const { min, max, unit } = variable;
  const px = value => left + (value - min) * (right - left) / (max - min);
  const py = value => bottom - value * (bottom - top);
  ctx.font = '600 12px system-ui';
  const aggregatePlot = score !== undefined;
  ctx.fillStyle = colour(aggregatePlot ? '--night-muted' : '--muted');
  ctx.strokeStyle = colour('--chart-grid');
  for (const degree of [0, 0.5, 1]) {
    const y = py(degree);
    ctx.beginPath();
    ctx.moveTo(left, y);
    ctx.lineTo(right, y);
    ctx.stroke();
    ctx.fillText(inputNumber.format(degree), 1, y + 4);
  }
  ctx.strokeStyle = colour('--chart-axis');
  ctx.beginPath();
  ctx.moveTo(left, top);
  ctx.lineTo(left, bottom);
  ctx.lineTo(right, bottom);
  ctx.stroke();
  ctx.fillText(String(min), left, bottom + 17);
  ctx.textAlign = 'center';
  ctx.fillText(unit, (left + right) / 2, bottom + 17);
  ctx.textAlign = 'right';
  ctx.fillText(String(max), right, bottom + 17);

  for (const [index, points] of curves.entries()) {
    ctx.strokeStyle = aggregatePlot ? colour('--night-trace') : lineColours[index];
    ctx.lineWidth = 2.5;
    ctx.setLineDash(aggregatePlot ? [] : [[], [6, 4], [2, 3]][index]);
    ctx.beginPath();
    ctx.moveTo(px(points[0][0]), py(points[0][1]));
    for (const [x, y] of points.slice(1)) ctx.lineTo(px(x), py(y));
    ctx.stroke();
    if (aggregatePlot) {
      ctx.lineTo(right, bottom);
      ctx.lineTo(left, bottom);
      ctx.closePath();
      ctx.fillStyle = colour('--night-fill');
      ctx.globalCompositeOperation = 'destination-over';
      ctx.fill();
      ctx.globalCompositeOperation = 'source-over';
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = colour('--night-mark');
      ctx.beginPath();
      ctx.moveTo(px(score), top);
      ctx.lineTo(px(score), bottom);
      ctx.stroke();
    }
  }
}

const aggregateChart = $('aggregate-chart');
function drawAggregate() {
  if (!selected) return;
  const { aggregate, score } = selected.result;
  drawPlot(aggregateChart, variables.priority, [aggregate.map((degree, index) => [index * step, degree])], score);
}
new ResizeObserver(drawAggregate).observe(aggregateChart);

function renderResult(entry, animate) {
  $('result-case').textContent = entry.name;
  const rank = [...queue.querySelectorAll('button')].findIndex(button => Number(button.dataset.caseId) === entry.id) + 1;
  $('result-rank').textContent = `Urutan ${rank} dari ${cases.length}`;

  const result = entry.result;
  $('score-meter').style.setProperty('--fill', result.score / 100);
  const rules = result.rules.filter(rule => rule.alpha > 0);
  ScoreMotion.display($('score'), result.score, fmt, animate);
  $('rule-count').textContent = `${rules.length} dari 9 aturan aktif`;
  aggregateChart.setAttribute('aria-label', `Grafik agregasi dengan centroid di ${fmt(result.score)} poin`);
  $('active-rules').replaceChildren(...rules.map(rule => {
    const item = element('li');
    const count = variables.computers.sets[rule.computerSet].label.toLowerCase();
    const time = variables.hours.sets[rule.timeSet].label.toLowerCase();
    const priority = variables.priority.sets[rule.prioritySet].label.toLowerCase();
    const ruleText = element('span', '', 'rule-copy');
    ruleText.append(element('strong', `R${rule.id}: Prioritas ${priority}`),
      element('small', `Unit ${count} dan praktikum ${time}`));
    item.append(ruleText, element('span', `α ${fmt(rule.alpha)}`));
    return item;
  }));
  $('degree-values').replaceChildren(...[
    [variables.computers, result.computerDegrees], [variables.hours, result.timeDegrees]
  ].map(([variable, degrees]) => element('p', `${variable.label}: ${variable.sets.map((set, index) => `${set.label} ${fmt(degrees[index])}`).join(', ')}`)));
  $('centroid-values').textContent = `Σ (z × μ) ÷ Σ μ = ${fmt(result.weightedTotal)} ÷ ${fmt(result.totalMembership)} ≈ ${fmt(result.score)}. Nilai antara ditampilkan dengan pembulatan.`;
  drawAggregate();
}

for (const variable of Object.values(variables)) {
  const figure = element('figure');
  const canvas = element('canvas');
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', variable.sets.map(set => `${set.label} (${set.points.join(', ')})`).join('; '));
  const legend = element('ul', '', 'legend');
  variable.sets.forEach((set, index) => {
    const item = element('li');
    item.style.setProperty('--legend-line', lineColours[index]);
    item.append(element('strong', set.label), element('span', `(${set.points.join(', ')})`));
    legend.append(item);
  });
  figure.append(element('figcaption', variable.label), canvas, legend);
  $('model-charts').append(figure);
  new ResizeObserver(() => {
    // The neutral axis already represents zero outside each membership function.
    const curves = variable.sets.map(set =>
      set.points.map(value => [value, membership(value, set.points)])
    );
    drawPlot(canvas, variable, curves);
  }).observe(canvas);
}

const matrix = $('rule-matrix').tBodies[0];
for (const [index, set] of variables.computers.sets.entries()) {
  const row = matrix.insertRow();
  const heading = element('th', set.label);
  heading.scope = 'row';
  row.append(heading);
  for (const rule of ruleBase.filter(item => item.computerSet === index)) {
    row.insertCell().textContent = variables.priority.sets[rule.prioritySet].label;
  }
}

$('workspace').hidden = false;
$('new-case').hidden = false;
select(selected);

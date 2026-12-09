'use strict';

const tracks = document.getElementById('sample-queue');
const switcher = document.getElementById('time-switch');
const buttons = [...switcher.querySelectorAll('button')];
const launch = document.getElementById('launch');
const status = document.getElementById('sample-status');
const sampleInput = document.getElementById('sample-a-input');
const decimal = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const rows = [
  { name: 'Lab A', node: document.getElementById('lab-a') },
  { name: 'Lab B', node: document.getElementById('lab-b'), score: Mamdani.evaluate(3, 1).score }
];

function update(hours, animate) {
  const previous = new Map(rows.map(({ node }) => [node, node.getBoundingClientRect().top]));
  rows[0].score = Mamdani.evaluate(8, hours).score;
  const ranked = [...rows].sort((a, b) => b.score - a.score);
  if (tracks.firstElementChild !== ranked[0].node) tracks.prepend(ranked[0].node);
  if (sampleInput) sampleInput.textContent = `8 unit, ${hours} jam lagi`;
  for (const [index, { node, score }] of ranked.entries()) {
    node.querySelector('.sample-rank').textContent = index + 1;
    ScoreMotion.display(node.querySelector('output'), score, value => decimal.format(value), animate);
    node.querySelector('.lane i').style.setProperty('--fill', score / 100);
    node.getAnimations().forEach(animation => animation.cancel());
    const delta = previous.get(node) - node.getBoundingClientRect().top;
    if (animate && delta && !reduce.matches) {
      node.animate([{transform: `translateY(${delta}px)`}, {transform: 'translateY(0)'}],
        {duration: 370, easing: 'cubic-bezier(.2,.72,.22,1)'});
    }
  }
  buttons.forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.hours) === hours)));
  launch.href = `simulasi.html?waktu=${hours}`;
  status.textContent = animate
    ? `Lab A: ${decimal.format(rows[0].score)}. ${ranked[0].name} di urutan pertama.`
    : `${ranked[0].name} di urutan pertama.`;
}

update(24, false);
switcher.hidden = false;
buttons.forEach(button => button.addEventListener('click', () => {
  if (button.getAttribute('aria-pressed') !== 'true') update(Number(button.dataset.hours), true);
}));

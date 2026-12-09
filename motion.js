'use strict';

const ScoreMotion = (() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const running = new WeakMap();

  function display(output, target, format, animate) {
    const current = running.get(output);
    if (current?.frame) cancelAnimationFrame(current.frame);
    if (!animate || reduce.matches || !current || current.value === target) {
      output.value = format(target);
      running.set(output, { value: target });
      return;
    }

    const from = current.value;
    const start = performance.now();
    const duration = 370;
    const state = { value: from, frame: 0 };
    running.set(output, state);
    function draw(now) {
      const fraction = reduce.matches ? 1 : Math.min(1, Math.max(0, (now - start) / duration));
      const eased = 1 - (1 - fraction) ** 3;
      state.value = fraction === 1 ? target : from + (target - from) * eased;
      output.value = format(state.value);
      state.frame = fraction < 1 ? requestAnimationFrame(draw) : 0;
    }
    state.frame = requestAnimationFrame(draw);
  }

  return { display };
})();

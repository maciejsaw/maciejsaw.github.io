(() => {
  const canvas = document.querySelector('.projects canvas');
  const ctx = canvas.getContext('2d');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false;
  let frame;
  let extra;

  function draw(time) {
    const { width, height } = canvas.getBoundingClientRect();
    const step = width < 600 ? 7 : 10;
    const rowGap = width < 600 ? 6 : 7;
    const radius = 8 * rowGap + extra;
    const rows = Math.ceil(radius / rowGap);
    ctx.clearRect(0, 0, width, height);
    for (let x = step / 2; x < width; x += step) {
      const u = x / width;
      const centerY = extra + (height - 2 * extra) * (0.48 + 0.06 * Math.sin(u * 9 + time * 0.0004));
      for (let row = -rows; row <= rows; row++) {
        const depth = row / rows;
        const y = centerY + depth * radius;
        const intensity = Math.sin(Math.PI * u) * (1 - depth ** 2);
        const size = 1 + intensity * 2;
        ctx.globalAlpha = intensity * 0.42;
        ctx.fillRect(Math.round(x), Math.round(y), size, size);
      }
    }
    if (visible && !reduced.matches) frame = requestAnimationFrame(draw);
  }

  function refresh() {
    cancelAnimationFrame(frame);
    extra = parseFloat(getComputedStyle(canvas).getPropertyValue('--wave-extra'));
    const scale = Math.min(devicePixelRatio, 2);
    canvas.width = canvas.clientWidth * scale;
    canvas.height = canvas.clientHeight * scale;
    ctx.scale(scale, scale);
    draw(reduced.matches ? 0 : performance.now());
  }

  new ResizeObserver(refresh).observe(canvas);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    refresh();
  }).observe(canvas);
  reduced.addEventListener('change', refresh);
})();

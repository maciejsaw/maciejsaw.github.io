(() => {
  const canvas = document.querySelector('.hero-particles');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const mask = new Image();
  let points = [];
  let frame, introStart, pixels;
  let width, height, size;

  function updateOpacity() {
    const progress = Math.min(1, Math.max(0, window.scrollY * 3 / height));
    canvas.style.opacity = 1 - progress;
  }

  function draw(time) {
    ctx.clearRect(0, 0, width, height);
    const remaining = Math.max(0, 1 - Math.max(0, time - introStart) / 4250);
    const scatter = remaining ** 2 * Math.min(24, width * 0.045);
    for (const point of points) {
      ctx.fillRect(point.x + scatter * point.dx, point.y + scatter * point.dy, size, size);
    }
    if (remaining > 0) frame = requestAnimationFrame(draw);
  }

  function refresh() {
    cancelAnimationFrame(frame);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    updateOpacity();
    const dpr = Math.min(devicePixelRatio, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);
    ctx.fillStyle = '#e6e6e6';

    // Sample the X on a square screen grid with a row at each viewport edge.
    const scaleY = height / 212;
    const inset = parseFloat(getComputedStyle(canvas).getPropertyValue('--pan-inset')) || 0;
    const scaleX = Math.min((width - inset) / 210, scaleY);
    const rows = Math.max(1, Math.round(height / Math.max(4, scaleX * 1.5)));
    const pitch = height / rows;
    size = pitch * 0.58;
    points = [];
    // The ink in the original mask spans x = 358…581. Crop the right arms.
    const centerX = width - inset - 84 * scaleX;
    for (let row = 0; row <= rows; row++) {
      const y = row * pitch;
      const sourceY = Math.round(120 + (y - height / 2) / scaleY);
      for (let x = width; x >= 0; x -= pitch) {
        const sourceX = Math.round(470 + (x - centerX) / scaleX);
        if (sourceX >= mask.width) continue;
        if (sourceX < 358) break;
        if (pixels[(sourceY * mask.width + sourceX) * 4 + 3] < 128) continue;
        points.push({
          x: x - size / 2, y: y - size / 2,
          dx: Math.random() * 2 - 1, dy: Math.random() * 2 - 1
        });
      }
    }
    if (motion.matches) introStart = -Infinity;
    introStart ??= performance.now();
    draw(performance.now());
  }

  mask.onload = () => {
    const sample = document.createElement('canvas');
    sample.width = mask.width;
    sample.height = mask.height;
    const source = sample.getContext('2d');
    source.drawImage(mask, 0, 0);
    pixels = source.getImageData(0, 0, mask.width, mask.height).data;
    new ResizeObserver(refresh).observe(canvas);
    window.addEventListener('scroll', updateOpacity, { passive: true });
    motion.addEventListener('change', refresh);
  };
  mask.src = 'images/hero-x.png';
})();

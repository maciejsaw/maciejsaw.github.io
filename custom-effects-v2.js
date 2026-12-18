(() => {
  const canvas = document.querySelector('.hero-particles');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const mask = new Image();
  let points = [];
  let visible = false;
  let frame;
  let width, height, scale, size, pixels;

  function draw(time) {
    ctx.clearRect(0, 0, width, height);
    const angle = 0.26 * Math.sin(time / 5000);
    const sin = Math.sin(angle), cos = Math.cos(angle);
    // Crop the outer arms at the right edge, even when height limits the scale.
    const centerX = width - 84 * scale;
    for (const point of points) {
      const phase = time / 1800 + point.phase;
      const x = point.x + Math.sin(phase) * point.drift;
      const y = point.y + Math.cos(phase) * point.drift;
      const perspective = 1 / (1 + x * sin / 420);
      const side = size * perspective;
      const left = centerX + x * cos * scale * perspective;
      const top = height / 2 + y * scale * perspective;
      ctx.fillRect(left - side / 2, top - side / 2, side, side);
    }
    if (visible && !motion.matches) frame = requestAnimationFrame(draw);
  }

  function refresh() {
    cancelAnimationFrame(frame);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const dpr = Math.min(devicePixelRatio, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);
    ctx.fillStyle = '#e6e6e6';
    scale = Math.min(width / 210, height / 260);
    // Keep the original X mask, sampling fewer dots on smaller screens.
    const step = Math.max(2, Math.ceil(4 / scale));
    size = scale * step * 0.58;
    points = [];
    // The ink in the original 588 × 240 image spans x = 358…581.
    for (let y = 0; y < mask.height; y += step) {
      for (let x = 358; x < mask.width; x += step) {
        if (pixels[(y * mask.width + x) * 4 + 3] < 128) continue;
        points.push({
          x: x - 470, y: y - 120,
          phase: x * 0.045 + y * 0.027,
          drift: 0.65 + 0.5 * Math.sin(x * 13 + y * 37)
        });
      }
    }
    draw(motion.matches ? 0 : performance.now());
  }

  mask.onload = () => {
    const sample = document.createElement('canvas');
    sample.width = mask.width;
    sample.height = mask.height;
    const source = sample.getContext('2d');
    source.drawImage(mask, 0, 0);
    pixels = source.getImageData(0, 0, mask.width, mask.height).data;
    new ResizeObserver(refresh).observe(canvas);
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      cancelAnimationFrame(frame);
      if (visible && points.length) draw(motion.matches ? 0 : performance.now());
    }).observe(canvas);
    motion.addEventListener('change', refresh);
  };
  mask.src = 'images/hero-x.png';
})();

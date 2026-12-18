(() => {
  const canvas = document.querySelector('.hero-particles');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const mask = new Image();
  let points = [];
  let frame, introStart, pixels;
  let width, height, size;
  let pointer;

  function repel(event) {
    if (event.pointerType !== 'mouse' || motion.matches || !points.length ||
        canvas.style.opacity === '0') return;
    const { clientX: x, clientY: y, timeStamp: time } = event;
    const elapsed = pointer ? time - pointer.time : Infinity;
    // Ease in from a small nudge to a full flight at 2 CSS pixels per millisecond.
    const speed = elapsed < 80
      ? Math.hypot(x - pointer.x, y - pointer.y) / Math.max(1, elapsed)
      : 0;
    const ratio = Math.min(speed / 2, 1);
    const strength = ratio * ratio * (3 - 2 * ratio);
    pointer = { x, y, time, strength, radius: 24 + 66 * strength };
    if (!frame) {
      frame = requestAnimationFrame(draw);
    }
  }

  function updateOpacity() {
    const progress = Math.min(1, Math.max(0, window.scrollY * 3 / height));
    canvas.style.opacity = 1 - progress;
  }

  function draw(time) {
    frame = null;
    if (pointer && time - pointer.time > 80) pointer = null;
    // The canvas itself moves during the opening pan.
    const rect = pointer && canvas.getBoundingClientRect();
    let moving = false;
    ctx.clearRect(0, 0, width, height);
    const remaining = Math.max(0, 1 - Math.max(0, time - introStart) / 1700);
    const scatter = remaining ** 2 * Math.min(24, width * 0.045) * 0.3;
    for (const point of points) {
      const x = point.x + scatter * point.dx;
      const y = point.y + scatter * point.dy;
      if (pointer && !point.flight) {
        const { radius, strength } = pointer;
        const dx = x + size / 2 + rect.left - pointer.x;
        const dy = y + size / 2 + rect.top - pointer.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        if (distance < radius) {
          const angle = Math.atan2(dy, dx) + (Math.random() - 0.5) * 2.9;
          point.flight = {
            start: time, duration: 950 + Math.random() * 650,
            peak: 0.48 - 0.28 * strength,
            range: (90 + Math.random() * 150) * (0.08 + 0.92 * strength)
              * Math.sqrt(1 - distance / radius),
            dx: Math.cos(angle), dy: Math.sin(angle),
            turns: 1 + strength * (1 + Math.random() * 3)
          };
        }
      }
      const flight = point.flight;
      if (flight && time < flight.start + flight.duration) {
        moving = true;
        const t = (time - flight.start) / flight.duration;
        const peak = flight.peak;
        const travel = flight.range * (t < peak
          ? 1 - (1 - t / peak) ** 3
          : (1 + Math.cos(Math.PI * (t - peak) / (1 - peak))) / 2);
        const sway = travel * 0.16 * Math.sin(t * flight.turns * 2 * Math.PI);
        ctx.fillRect(x + travel * flight.dx - sway * flight.dy,
          y + travel * flight.dy + sway * flight.dx, size, size);
      } else {
        point.flight = null;
        ctx.fillRect(x, y, size, size);
      }
    }
    if (remaining > 0 || moving || pointer) frame = requestAnimationFrame(draw);
  }

  function refresh() {
    cancelAnimationFrame(frame);
    pointer = null;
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
    // Scale both axes equally. Narrow screens crop the mask at the viewport edges.
    const scale = height / 212;
    const rows = Math.max(1, Math.round(height / Math.max(4, scale * 1.5)));
    const pitch = height / rows;
    size = pitch * 0.58;
    points = [];
    // The ink in the original mask spans x = 358…581. Crop the right arms.
    const viewportWidth = canvas.parentElement.clientWidth;
    const desktopOffset = viewportWidth >= 1024 ? 0.1 * 224 * scale : 0;
    // On phones, keep the crossing outside the right edge to clear the copy.
    const centerX = viewportWidth < 768
      ? width + 55 * scale
      : width - Math.min(viewportWidth * 0.28, 84 * scale) + desktopOffset;
    for (let row = 0; row <= rows; row++) {
      const y = row * pitch;
      const sourceY = Math.round(120 + (y - height / 2) / scale);
      for (let x = width; x >= 0; x -= pitch) {
        const sourceX = Math.round(470 + (x - centerX) / scale);
        if (sourceX >= mask.width) continue;
        if (sourceX < 358) break;
        if (pixels[(sourceY * mask.width + sourceX) * 4 + 3] < 128) continue;
        points.push({
          x: x - size / 2, y: y - size / 2,
          flight: null,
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
    const resize = new ResizeObserver(refresh);
    resize.observe(canvas);
    resize.observe(canvas.parentElement);
    canvas.parentElement.addEventListener('pointermove', repel, { passive: true });
    window.addEventListener('scroll', updateOpacity, { passive: true });
    motion.addEventListener('change', refresh);
  };
  mask.src = 'images/hero-x.png';
})();

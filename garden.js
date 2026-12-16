// Name garden: inspired by Type Garden by Akshat Agarwal (type-garden.vercel.app)
(function () {
  const cv = document.getElementById('nameGarden');
  if (!cv) return;
  const g = cv.getContext('2d');
  const NAME = 'Aadin Kc';
  const C = { flower: '#FF1400', stem: '#3257FF', line: '#FFB4A8', text: '#FFFFFF' };
  const F = '"Playfair Display", Georgia, serif';
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, size = 0, base = 0, letters = [], start = null, visible = false, raf = 0;

  const clamp = v => Math.max(0, Math.min(1, v));
  const ease = t => 1 - Math.pow(1 - clamp(t), 3);
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  function layout() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = cv.clientWidth; H = cv.clientHeight;
    if (!W) return;
    cv.width = W * dpr; cv.height = H * dpr;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.font = '700 100px ' + F;
    size = Math.min(190, 100 * W * 0.86 / g.measureText(NAME).width);
    base = H - size * 0.45;
    g.font = '700 ' + size + 'px ' + F;
    const left = (W - g.measureText(NAME).width) / 2;

    // offscreen copy used to find the top of each letter, where stems sprout
    const off = document.createElement('canvas');
    off.width = W; off.height = H;
    const o = off.getContext('2d');
    o.font = g.font;
    o.fillText(NAME, left, base);
    const px = o.getImageData(0, 0, off.width, off.height).data;
    const topAt = x => {
      for (let y = 0; y < off.height; y++) if (px[(y * off.width + Math.round(x)) * 4 + 3] > 128) return y;
      return null;
    };

    seed = 7;
    letters = [...NAME].map((ch, i) => {
      const x = left + g.measureText(NAME.slice(0, i)).width;
      const w = g.measureText(ch).width;
      const stems = [];
      if (ch !== ' ') [0.3, 0.72].forEach((f, k) => {
        const sx = x + w * f, sy = topAt(sx);
        if (sy === null) return;
        const len = size * (0.3 + rnd() * 0.75) * (k ? 0.7 : 1);
        stems.push({
          x: sx, y: sy + 3, len,
          lean: (rnd() - 0.5) * size * 0.6,
          r: size * (0.065 + rnd() * 0.055),
          type: rnd() < 0.65 ? 'rose' : 'daisy',
          delay: 150 + k * 260 + rnd() * 200,
          ph: rnd() * 6.28
        });
      });
      return { ch, x, stems, at: 400 + i * 280 };
    });
  }

  function leaf(x, y, a, s) {
    g.save(); g.translate(x, y); g.rotate(a);
    g.fillStyle = C.stem;
    g.beginPath(); g.moveTo(0, 0);
    g.quadraticCurveTo(s * 0.5, -s * 0.45, s, 0);
    g.quadraticCurveTo(s * 0.5, s * 0.45, 0, 0);
    g.fill(); g.restore();
  }

  function bloom(x, y, s, open, time) {
    const r = s.r * open;
    if (r < 0.5) return;
    g.save(); g.translate(x, y);
    g.rotate(s.ph + Math.sin(time / 1400 + s.ph) * 0.15);
    g.fillStyle = C.flower; g.strokeStyle = C.line; g.lineWidth = 1;
    if (s.type === 'daisy') {
      for (let i = 0; i < 9; i++) {
        g.rotate(6.283 / 9);
        g.beginPath(); g.ellipse(r * 0.65, 0, r * 0.6, r * 0.24, 0, 0, 6.283); g.fill();
      }
      g.fillStyle = C.line;
      g.beginPath(); g.arc(0, 0, r * 0.22, 0, 6.283); g.fill();
    } else {
      for (let i = 0; i < 5; i++) {
        const a = i * 1.2566;
        g.beginPath(); g.arc(Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45, r * 0.6, 0, 6.283); g.fill();
      }
      for (let i = 0; i < 6; i++) {
        const k = r * (0.92 - i * 0.14), a = i * 2.3;
        g.beginPath(); g.arc(Math.cos(a) * r * 0.05, Math.sin(a) * r * 0.05, k, a, a + 2.9); g.stroke();
      }
    }
    g.restore();
  }

  function stem(s, age, time) {
    const t = age - s.delay;
    if (t <= 0) return;
    const grow = ease(t / 1500);
    const sway = Math.sin(time / 1100 + s.ph) * size * 0.035;
    const cx = s.x + s.lean * 0.1, cy = s.y - s.len * 0.65;
    const ex = s.x + s.lean + sway, ey = s.y - s.len;
    const at = u => [
      (1 - u) * (1 - u) * s.x + 2 * (1 - u) * u * cx + u * u * ex,
      (1 - u) * (1 - u) * s.y + 2 * (1 - u) * u * cy + u * u * ey
    ];
    g.strokeStyle = C.stem; g.lineWidth = Math.max(1.5, size * 0.016); g.lineCap = 'round';
    g.beginPath(); g.moveTo(s.x, s.y);
    for (let i = 1; i <= 20; i++) g.lineTo(...at(grow * i / 20));
    g.stroke();
    [0.35, 0.62].forEach((u, i) => {
      const open = ease((grow - u) * 3);
      if (open > 0) leaf(...at(u), (i ? -0.5 : -2.6) + Math.sin(time / 900 + s.ph) * 0.1, size * 0.13 * open);
    });
    const tip = at(grow);
    bloom(tip[0], tip[1], s, ease((t - 700) / 1200), time);
  }

  function draw(time) {
    if (start === null) start = time;
    const t = still ? 1e6 : time - start;
    g.clearRect(0, 0, W, H);
    letters.forEach(l => { if (t >= l.at) l.stems.forEach(s => stem(s, t - l.at, still ? 0 : time)); });
    g.font = '700 ' + size + 'px ' + F;
    g.fillStyle = C.text;
    let caret = null;
    letters.forEach(l => {
      if (t < l.at) return;
      const pop = ease((t - l.at) / 250);
      g.globalAlpha = pop;
      g.fillText(l.ch, l.x, base + (1 - pop) * size * 0.08);
      g.globalAlpha = 1;
      caret = l.x + g.measureText(l.ch).width;
    });
    if (!still && Math.floor(time / 500) % 2 === 0) {
      g.fillRect((caret === null ? letters[0].x : caret) + 4, base - size * 0.72, 2, size * 0.8);
    }
  }

  function loop(time) {
    draw(time);
    raf = visible && !still ? requestAnimationFrame(loop) : 0;
  }
  function run() { if (!raf && letters.length) raf = requestAnimationFrame(loop); }

  const font = document.createElement('link');
  font.rel = 'stylesheet';
  font.href = 'https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700&display=swap';
  font.onload = font.onerror = () => {
    document.fonts.load('700 100px "Playfair Display"').finally(() => {
      layout();
      let seen = false;
      new IntersectionObserver(e => {
        visible = e[0].isIntersecting;
        if (!visible) return;
        if (!seen) { seen = true; start = null; }
        run();
      }, { threshold: 0.3 }).observe(cv);
      new ResizeObserver(() => { if (cv.clientWidth !== W) { layout(); run(); } }).observe(cv);
    });
  };
  document.head.appendChild(font);

  cv.addEventListener('click', () => { start = null; run(); });
})();

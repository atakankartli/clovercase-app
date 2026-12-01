// Clover Case premium site. No libraries. Without JavaScript, or with "reduce motion", the page shows the open case and all text.
(() => {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches || /[?&]static/.test(location.search);   // ?static = finished state, for full-page pictures
  const root = document.documentElement; root.classList.remove('no-js');
  const cl = (x, a, b) => Math.min(1, Math.max(0, (x - a) / (b - a)));
  const ss = (x, a, b) => { const t = cl(x, a, b); return t * t * (3 - 2 * t); };

  const rv = [...document.querySelectorAll('.reveal')];
  if (still || !('IntersectionObserver' in window)) rv.forEach(e => e.classList.add('on'));
  else { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } }), { threshold: 0.14, rootMargin: '0px 0px -6% 0px' }); rv.forEach(e => io.observe(e)); }

  const nav = document.querySelector('.nav'), hero = document.querySelector('.hero'), floats = still ? [] : [...document.querySelectorAll('.float')];
  const product = hero && hero.querySelector('.product'), canvas = product && product.querySelector('canvas');
  const N = still || !product ? 0 : +(product.dataset.frames || 0), frames = [];
  let ctx = null, shown = -1;
  if (N > 1 && canvas) {
    ctx = canvas.getContext('2d');
    for (let i = 0; i < N; i++) { const im = new Image(); im.decoding = 'async'; im.src = `${product.dataset.path}${String(i).padStart(3, '0')}.webp`; im.onload = () => { im.ok = true; if (i === 0) { product.classList.add('seq'); shown = -1; tick(); } }; frames.push(im); }
  }
  const paint = want => {
    let i = want; while (i > 0 && !frames[i].ok) i--;            // nearest frame that has arrived
    if (!frames[i] || !frames[i].ok || i === shown) return;
    const im = frames[i]; if (canvas.width !== im.naturalWidth) { canvas.width = im.naturalWidth; canvas.height = im.naturalHeight; }
    ctx.clearRect(0, 0, canvas.width, canvas.height); ctx.drawImage(im, 0, 0); shown = i;
  };
  if (hero && !still) hero.classList.add('live');
  let raf = 0;
  const draw = () => {
    raf = 0; const vh = innerHeight;
    if (nav) nav.classList.toggle('solid', scrollY > 30);
    for (const f of floats) { const r = f.getBoundingClientRect(); if (r.bottom > -200 && r.top < vh + 200) f.style.setProperty('--fy', ((r.top + r.height / 2 - vh / 2) * -(+f.dataset.speed || 0.06)).toFixed(1) + 'px'); }
    if (!hero || still) return;
    const r = hero.getBoundingClientRect(), span = r.height - vh; if (r.bottom < -50) return;
    const p = span > 0 ? cl(-r.top, 0, span * 0.94) : 1, set = (k, v) => hero.style.setProperty(k, v);
    set('--p', p.toFixed(4));
    set('--t1', (1 - ss(p, 0.18, 0.32)).toFixed(3));
    set('--t2', ss(p, 0.46, 0.60).toFixed(3));
    set('--hint', (1 - ss(p, 0.01, 0.06)).toFixed(3));
    hero.classList.toggle('done', p > 0.6);
    if (ctx) {   // optional frame sequence (data-frames on .product)
      const lid = Math.min(16, N), f = p < 0.40 ? ss(p, 0.10, 0.40) * (lid - 1) : (lid - 1) + cl(p, 0.40, 0.80) * (N - lid);
      paint(Math.round(f)); set('--glow', (0.2 + 0.8 * ss(p, 0.02, 0.22) * (1 - 0.72 * ss(p, 0.36, 0.6))).toFixed(3));
    } else {     // the game's own case: light at the seam, then the lid swings up on its hinge
      const g = ss(p, 0.03, 0.36), opened = ss(p, 0.40, 0.47), o = cl(p, 0.40, 0.68), u = o - 1, back = 1 + 2.7 * u * u * u + 1.7 * u * u;
      set('--seam', ((0.16 + 0.84 * g) * (1 - ss(p, 0.42, 0.50))).toFixed(3));
      set('--closed', (1 - opened).toFixed(3)); set('--base', opened.toFixed(3));
      set('--lidA', o > 0 ? '1' : '0'); set('--lid', (-(1 - back) * 88).toFixed(2) + 'deg');
      set('--lift', (g * (1 - opened)).toFixed(3));
      set('--glow', (0.2 + 0.8 * g * (1 - 0.6 * ss(p, 0.5, 0.76))).toFixed(3));
    }
  };
  const tick = () => { if (!raf) raf = requestAnimationFrame(draw); };
  addEventListener('scroll', tick, { passive: true }); addEventListener('resize', tick); draw();
})();

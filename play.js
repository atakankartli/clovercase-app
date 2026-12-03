// One playable Clover Case level for the website. Drag a piece onto the board; tap a piece in the tray to turn it; Turn / Flip act on the last piece touched.
(() => {
  const root = document.getElementById('play-level'); if (!root) return;
  const W = 5, H = 4;
  const board = root.querySelector('.pl-board'), tray = root.querySelector('.pl-tray'), msg = root.querySelector('.pl-msg');
  const COL = { A: '#e8473b', B: '#f3c03d', C: '#3d8ce8', D: '#ee6aae', E: '#41bd5a' };
  // start shapes [x,y]; a solution exists after some turns and flips
  const START = { A: [[0,0],[0,1],[0,2],[1,2],[2,2]], B: [[0,0],[1,0],[2,0],[0,1]], C: [[1,0],[0,1],[1,1],[1,2]], D: [[0,0],[1,0],[0,1]], E: [[0,0],[1,0],[2,0],[1,1]] };
  const norm = cs => { const mx = Math.min(...cs.map(c => c[0])), my = Math.min(...cs.map(c => c[1])); return cs.map(([x, y]) => [x - mx, y - my]); };
  const rot = cs => norm(cs.map(([x, y]) => [-y, x]));
  const flip = cs => norm(cs.map(([x, y]) => [-x, y]));
  for (let i = 0; i < W * H; i++) { const h = document.createElement('i'); h.className = 'pl-h'; board.appendChild(h); }
  let grid, pieces, sel = null, won = false, moves = 0;
  const cell = () => board.querySelector('.pl-h').getBoundingClientRect().width;
  const pad = () => parseFloat(getComputedStyle(board).paddingLeft);

  const draw = p => {
    p.el.innerHTML = '';
    const w = Math.max(...p.cs.map(c => c[0])) + 1, h = Math.max(...p.cs.map(c => c[1])) + 1;
    p.el.style.setProperty('--w', w); p.el.style.setProperty('--h', h);
    for (const [x, y] of p.cs) { const b = document.createElement('b'); b.style.left = `calc(${x} * var(--c))`; b.style.top = `calc(${y} * var(--c))`; p.el.appendChild(b); }
  };
  const toTray = p => { if (p.at) for (const [x, y] of p.cs) grid[p.at[1] + y][p.at[0] + x] = null; p.at = null; p.el.style.left = p.el.style.top = ''; p.el.classList.remove('on'); tray.appendChild(p.el); };
  const fits = (p, cx, cy) => p.cs.every(([x, y]) => { const X = cx + x, Y = cy + y; return X >= 0 && Y >= 0 && X < W && Y < H && !grid[Y][X]; });
  const put = (p, cx, cy) => { for (const [x, y] of p.cs) grid[cy + y][cx + x] = p.id; p.at = [cx, cy]; p.el.classList.add('on'); p.el.style.left = `calc(var(--pad) + ${cx} * var(--c))`; p.el.style.top = `calc(var(--pad) + ${cy} * var(--c))`; board.appendChild(p.el); };
  const select = p => { sel = p; pieces.forEach(q => q.el.classList.toggle('sel', q === p)); };
  const check = () => {
    if (grid.every(r => r.every(Boolean))) { won = true; root.classList.add('won'); msg.textContent = 'Solved! 159 more levels and a new daily puzzle are waiting in the app.'; select(null); }
    else msg.textContent = 'Fill every hole. Tap a piece to turn it.';
  };
  const turn = f => { if (!sel || won) return; const back = sel.at; if (back) toTray(sel); sel.cs = f(sel.cs); draw(sel); if (back && fits(sel, back[0], back[1])) put(sel, back[0], back[1]); check(); };

  const reset = () => {
    won = false; root.classList.remove('won'); grid = Array.from({ length: H }, () => Array(W).fill(null));
    tray.innerHTML = ''; board.querySelectorAll('.pl-p').forEach(e => e.remove());
    pieces = Object.keys(START).map(id => { const el = document.createElement('div'); el.className = 'pl-p'; el.style.setProperty('--col', COL[id]); el.setAttribute('role', 'button'); el.setAttribute('aria-label', 'Puzzle piece'); const p = { id, cs: START[id].map(c => c.slice()), el, at: null }; draw(p); tray.appendChild(el); el.addEventListener('pointerdown', e => grab(e, p)); return p; });
    select(pieces[0]); check();
  };

  let drag = null;
  const grab = (e, p) => {
    if (won || e.button > 0) return; e.preventDefault(); select(p);
    const r = p.el.getBoundingClientRect();
    drag = { p, x0: e.clientX, y0: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, moved: false, fromBoard: !!p.at };
    try { p.el.setPointerCapture(e.pointerId); } catch (_) {}
  };
  addEventListener('pointermove', e => {
    if (!drag) return; const { p } = drag;
    if (!drag.moved && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 6) return;
    if (!drag.moved) { drag.moved = true; const w0 = p.el.getBoundingClientRect().width; if (p.at) toTray(p); p.el.classList.add('drag'); document.body.appendChild(p.el); const k = p.el.getBoundingClientRect().width / w0; drag.dx *= k; drag.dy *= k; }
    p.el.style.left = (e.clientX - drag.dx) + 'px'; p.el.style.top = (e.clientY - drag.dy) + 'px';
  });
  const drop = e => {
    if (!drag) return; const { p, moved, fromBoard } = drag; drag = null;
    if (!moved) { if (fromBoard) { toTray(p); check(); } else turn(rot); return; }
    const br = board.getBoundingClientRect(), pr = p.el.getBoundingClientRect(), c = cell(), pd = pad();
    p.el.classList.remove('drag');
    const cx = Math.round((pr.left - br.left - pd) / c), cy = Math.round((pr.top - br.top - pd) / c);
    p.el.style.left = p.el.style.top = '';
    if (fits(p, cx, cy)) { put(p, cx, cy); moves++; } else { tray.appendChild(p.el); }
    check();
  };
  addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
  root.querySelector('[data-act=turn]').addEventListener('click', () => turn(rot));
  root.querySelector('[data-act=flip]').addEventListener('click', () => turn(flip));
  root.querySelector('[data-act=reset]').addEventListener('click', reset);
  reset();
})();

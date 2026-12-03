// The playable level on the right of the homepage's opening screen: the app's own welcome round in 2D. Same puzzle core as the game (cc-logic.js):
// a solvable 11x5 case with 9 pieces already in and 3 loose ones. Drag a piece in, tap it to turn, Flip to mirror.
// Mouse and touch both go through pointer events. Solving it makes the App Store buttons glow.
(() => {
  const root = document.getElementById('try');
  if (!root || typeof newPuzzle !== 'function') return;
  const boardEl = root.querySelector('.tb'), trayEl = root.querySelector('.tt'), msg = root.querySelector('.tm');
  const flipBtn = root.querySelector('[data-a=flip]'), turnBtn = root.querySelector('[data-a=turn]'), resetBtn = root.querySelector('[data-a=reset]');
  const COLOR = Object.fromEntries(PIECES.map(p => [p.id, p.color]));
  const SEEDS = [41, 7, 1203, 88, 5150];
  let round = 0, board, loose, sel = null, won = false;

  const key = cells => JSON.stringify(normalize(cells).map(c => c.join()).sort());
  function deal() {
    const { solution, locked } = newPuzzle(9, SEEDS[round % SEEDS.length]);
    board = new Array(COLS * ROWS).fill(null);
    for (const s of locked) setCells(board, s.cells, s.ox, s.oy, s.id);
    // the loose pieces start turned away from their answer, so Turn and Flip both matter
    loose = solution.filter(s => !locked.includes(s)).map((s, i) => {
      let cells = rotated(s.cells); if (i === 2) cells = flipped(cells);
      if (key(cells) === key(s.cells)) cells = rotated(cells);
      return { id: s.id, cells, at: null };
    });
    sel = loose[0]; won = false; root.classList.remove('won'); document.body.classList.remove('cc-won'); say('Drag the 3 loose pieces into the empty holes');
    draw();
  }
  const say = t => { msg.textContent = t; };
  const ball = (id, extra = '') => `<i class="b${extra}" style="--c:${COLOR[id]}"></i>`;

  function draw() {
    let h = '';
    for (let i = 0; i < board.length; i++) {
      const v = board[i], p = v && loose.find(q => q.id === v && q.at);
      h += v ? `<span class="h"${p ? ` data-p="${v}"` : ''}>${ball(v, p ? ' lo' : '')}</span>` : '<span class="h"></span>';
    }
    boardEl.innerHTML = h;
    trayEl.innerHTML = loose.filter(p => !p.at).map(p => {
      const w = Math.max(...p.cells.map(c => c[0])) + 1, hh = Math.max(...p.cells.map(c => c[1])) + 1;
      const g = p.cells.map(([x, y]) => `<span style="grid-area:${y + 1}/${x + 1}">${ball(p.id)}</span>`).join('');
      return `<button type="button" class="tp${p === sel ? ' on' : ''}" data-p="${p.id}" aria-label="Piece ${p.id}: drag to place, tap to turn" style="grid-template-columns:repeat(${w},var(--m));grid-template-rows:repeat(${hh},var(--m))">${g}</button>`;
    }).join('');
    const free = loose.filter(p => !p.at).length;
    flipBtn.disabled = turnBtn.disabled = !sel || !!sel.at || won;
    if (!free && !won) { won = true; root.classList.add('won'); document.body.classList.add('cc-won'); say('Solved! 159 more levels in the app'); resetBtn.textContent = 'Another one'; try { navigator.vibrate && navigator.vibrate(30); } catch (e) {}
      // the App Store button beside the level glows; on a phone it sits above the level, so bring it back into view
      setTimeout(() => { const g = document.querySelector('.hero .btn.big'); if (!g) return; const r = g.getBoundingClientRect(); if (r.top < 70 || r.bottom > innerHeight) g.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 1600); }
  }

  function lift(p) { setCells(board, p.cells, p.at[0], p.at[1], null); p.at = null; }
  const cellPx = () => boardEl.querySelector('.h').getBoundingClientRect().width;
  const gap = () => parseFloat(getComputedStyle(boardEl).columnGap) || 0;

  // ---- drag ----
  let drag = null;
  function down(e) {
    if (won) return;
    const t = e.target.closest('[data-p]'); if (!t) return;
    const p = loose.find(q => q.id === t.dataset.p); if (!p) return;
    e.preventDefault();
    const fromBoard = !!p.at;
    // which ball of the piece is under the finger (in piece cells), so it stays under the finger while dragging
    let grab;
    if (fromBoard) {
      const i = [...boardEl.children].indexOf(t);
      grab = [i % COLS - p.at[0], Math.floor(i / COLS) - p.at[1]];
    } else {
      const r = t.getBoundingClientRect(), m = r.width / (Math.max(...p.cells.map(c => c[0])) + 1);
      grab = [Math.floor((e.clientX - r.left) / m), Math.floor((e.clientY - r.top) / m)];
    }
    drag = { p, fromBoard, grab, x0: e.clientX, y0: e.clientY, moved: false, ghost: null, spot: null, touch: e.pointerType !== 'mouse' };
    t.setPointerCapture?.(e.pointerId);
  }
  function move(e) {
    if (!drag) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) < 7) return;
    const { p } = drag;
    if (!drag.moved) {
      drag.moved = true; sel = p;
      if (drag.fromBoard) lift(p);
      draw();
      const c = cellPx(), g = gap();
      const ghost = document.createElement('div'); ghost.className = 'tg';
      ghost.style.setProperty('--m', c + 'px'); ghost.style.gap = g + 'px';
      ghost.style.gridTemplateColumns = `repeat(${Math.max(...p.cells.map(c => c[0])) + 1},var(--m))`;
      ghost.style.gridTemplateRows = `repeat(${Math.max(...p.cells.map(c => c[1])) + 1},var(--m))`;
      ghost.innerHTML = p.cells.map(([x, y]) => `<span style="grid-area:${y + 1}/${x + 1}">${ball(p.id)}</span>`).join('');
      document.body.appendChild(ghost); drag.ghost = ghost; drag.step = c + g;
      root.classList.add('dragging');
    }
    // on a phone the piece rides a little above the finger so it is not hidden under it
    const lift_ = drag.touch ? drag.step * 1.1 : 0;
    const gx = e.clientX - (drag.grab[0] + .5) * drag.step, gy = e.clientY - (drag.grab[1] + .5) * drag.step - lift_;
    drag.ghost.style.transform = `translate(${gx}px,${gy}px)`;
    const b = boardEl.getBoundingClientRect();
    const ox = Math.round((gx - b.left) / drag.step), oy = Math.round((gy - b.top) / drag.step);
    const ok = canPlace(board, p.cells, ox, oy);
    drag.spot = ok ? [ox, oy] : null;
    [...boardEl.children].forEach(el => el.classList.remove('pv'));
    if (ok) for (const [x, y] of p.cells) boardEl.children[(oy + y) * COLS + ox + x].classList.add('pv');
  }
  function up() {
    if (!drag) return;
    const d = drag; drag = null;
    root.classList.remove('dragging');
    if (d.ghost) d.ghost.remove();
    if (!d.moved) {   // a tap: on the board it sends the piece back to the tray, in the tray it turns the piece
      if (d.fromBoard) { lift(d.p); sel = d.p; }
      else { d.p.cells = rotated(d.p.cells); sel = d.p; }
      return draw();
    }
    if (d.spot) {
      d.p.at = d.spot; setCells(board, d.p.cells, d.spot[0], d.spot[1], d.p.id);
      sel = loose.find(q => !q.at) || null;
      const left = loose.filter(q => !q.at).length;
      if (left) say(left === 1 ? 'One more!' : 'Nice! Now the next one');
    } else say('That spot is taken. Tap a piece to turn it');
    draw();
  }
  root.addEventListener('pointerdown', down);
  addEventListener('pointermove', move, { passive: true });
  addEventListener('pointerup', up); addEventListener('pointercancel', up);

  turnBtn.onclick = () => { if (sel && !sel.at) { sel.cells = rotated(sel.cells); draw(); } };
  flipBtn.onclick = () => { if (sel && !sel.at) { sel.cells = flipped(sel.cells); draw(); } };
  resetBtn.onclick = () => { if (won) round++; deal(); resetBtn.textContent = 'Restart'; };
  deal();
})();

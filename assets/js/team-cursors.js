/* Who we are: cursors build the poster together, then vision & mission appear */
(() => {
  const vp = document.getElementById('tcVp'), stage = document.getElementById('tcStage');
  if (!vp || !stage) return;
  const card = vp.closest('.tc-card');
  const fit = () => { stage.style.transform = `scale(${vp.clientWidth / 640})`; };
  addEventListener('resize', fit); fit();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const PX = 40, PY = 78, T = 140;
  const people = [['Aina','#7c3aed'],['Wei Jie','#e11d48'],['Ravi','#0f766e'],['Siti','#ea580c'],['Jason','#2563eb'],['Mei Ling','#be185d'],['Hafiz','#15803d'],['Priya','#9333ea']];
  const arrow = c => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 2l17 9-7.5 1.8L9 20z" fill="${c}" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
  const tiles = [];
  for (let i = 0; i < 12; i++) {
    const c = i % 4, r = Math.floor(i / 4);
    const s = document.createElement('div'); s.className = 'tc-slot';
    Object.assign(s.style, { left: PX + c*T + 3 + 'px', top: PY + r*T + 3 + 'px', width: T - 6 + 'px', height: T - 6 + 'px' });
    stage.appendChild(s);
    const t = document.createElement('div'); t.className = 'tc-tile'; t.setAttribute('aria-hidden', 'true');
    t.style.backgroundPosition = `${-c*T}px ${-r*T}px`; stage.appendChild(t);
    tiles.push({ el: t, hx: PX + c*T, hy: PY + r*T, x: 0, y: 0, rot: 0, sc: .8 });
  }
  const curs = people.map(([n, c]) => {
    const el = document.createElement('div'); el.className = 'tc-cur'; el.setAttribute('aria-hidden', 'true');
    el.innerHTML = arrow(c) + `<span style="background:${c}">${n}</span>`; stage.appendChild(el);
    return { el, c, x: 0, y: 0 };
  });
  const drawT = t => t.el.style.transform = `translate(${t.x}px,${t.y}px) rotate(${t.rot}deg) scale(${t.sc})`;
  const drawC = c => c.el.style.transform = `translate(${c.x}px,${c.y}px)`;
  let run = 0;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const ease = t => t < .5 ? 2*t*t : 1 - Math.pow(-2*t + 2, 2) / 2;
  function tween(o, to, ms, draw, id) {
    const from = {}; for (const k in to) from[k] = o[k];
    return new Promise(res => { const t0 = performance.now();
      (function step(now) { if (id !== run) return res();
        const p = Math.min(1, (now - t0) / ms), e = ease(p);
        for (const k in to) o[k] = from[k] + (to[k] - from[k]) * e;
        draw(o); p < 1 ? requestAnimationFrame(step) : res(); })(t0); });
  }
  function move(c, x, y, ms, id, tile) {
    const off = tile ? { dx: tile.x - c.x, dy: tile.y - c.y } : null;
    return tween(c, { x, y }, ms, o => { drawC(o); if (tile) { tile.x = o.x + off.dx; tile.y = o.y + off.dy; drawT(tile); } }, id);
  }
  const rnd = (a, b) => a + Math.random() * (b - a);
  const phase = (n, txt, ok) => { const p = document.getElementById('tcPhase'); p.className = 'tc-phase' + (ok ? ' ok' : ''); p.querySelector('b').textContent = n; p.querySelector('span').textContent = txt; };
  function finish() {
    tiles.forEach(t => { t.x = t.hx; t.y = t.hy; t.rot = 0; t.sc = 1; t.el.classList.add('placed'); drawT(t); });
    stage.classList.remove('tc-slots'); stage.classList.add('tc-done'); card.classList.add('tc-ended');
  }
  async function chaos(c, id, until) {
    while (id === run && performance.now() < until) {
      if (Math.random() < .55) {
        const t = tiles[Math.floor(Math.random() * 12)];
        await move(c, t.x + rnd(40, 100), t.y + rnd(40, 100), rnd(500, 800), id); if (id !== run) return;
        t.el.classList.add('held'); t.el.style.outlineColor = c.c;
        await move(c, rnd(60, 560), rnd(90, 640), rnd(700, 1000), id, t);
        tween(t, { rot: rnd(-30, 30) }, 300, drawT, id);
        t.el.classList.remove('held'); t.el.style.outlineColor = 'transparent';
      } else await move(c, rnd(20, 600), rnd(80, 690), rnd(350, 600), id);
    }
  }
  async function build(ci, idxs, id, delay) {
    const c = curs[ci]; await sleep(delay);
    for (const i of idxs) {
      if (id !== run) return;
      const t = tiles[i];
      await move(c, t.x + 70, t.y + 70, 650, id);
      t.el.classList.add('held'); t.el.style.outlineColor = c.c;
      tween(t, { rot: 0, sc: 1 }, 500, drawT, id);
      await move(c, t.hx + (c.x - t.x), t.hy + (c.y - t.y), 900, id, t);
      t.x = t.hx; t.y = t.hy; t.rot = 0; t.sc = 1; drawT(t);
      t.el.classList.remove('held'); t.el.classList.add('placed'); t.el.style.outlineColor = 'transparent';
      await sleep(180);
    }
  }
  async function play() {
    const id = ++run;
    stage.classList.remove('tc-done', 'tc-slots'); card.classList.remove('tc-ended');
    phase('1', 'Everyone pulls a different way');
    tiles.forEach(t => { t.x = rnd(10, 490); t.y = rnd(80, 600); t.rot = rnd(-24, 24); t.sc = .8; t.el.classList.remove('placed', 'held'); t.el.style.outlineColor = 'transparent'; drawT(t); });
    curs.forEach(c => { c.el.style.opacity = 1; c.x = rnd(30, 590); c.y = rnd(80, 690); drawC(c); });
    if (reduce) { curs.forEach(c => c.el.style.opacity = 0); finish(); return; }
    const until = performance.now() + 4800;
    await Promise.all(curs.map((c, i) => sleep(i * 90).then(() => chaos(c, id, until)))); if (id !== run) return;
    phase('2', 'One goal, clear roles', true); stage.classList.add('tc-slots');
    await Promise.all(curs.map((c, i) => { const a = i / curs.length * Math.PI * 2; return move(c, 320 + Math.cos(a) * 70, 300 + Math.sin(a) * 55, 900, id); }));
    await sleep(500); if (id !== run) return;
    const plan = [[0, 4], [1, 5], [2, 6], [3, 7], [8], [9], [10], [11]];
    await Promise.all(plan.map((ix, ci) => build(ci, ix, id, ci * 110))); if (id !== run) return;
    await Promise.all(curs.map((c, i) => move(c, 52 + i * 68, 452 + (i % 2) * 16, 800, id))); if (id !== run) return;
    finish();
    for (let k = 0; k < 2 && id === run; k++) { await Promise.all(curs.map(c => move(c, c.x, c.y - 12, 170, id))); await Promise.all(curs.map(c => move(c, c.x, c.y + 12, 170, id))); }
    await sleep(900); if (id === run) curs.forEach(c => c.el.style.opacity = 0);
  }
  document.getElementById('tcReplay').addEventListener('click', play);
  // initial state: scattered, waiting for the card to come into view
  tiles.forEach(t => { t.x = rnd(10, 490); t.y = rnd(80, 600); t.rot = rnd(-24, 24); drawT(t); });
  curs.forEach(c => { c.x = rnd(30, 590); c.y = rnd(80, 690); drawC(c); });
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { io.disconnect(); play(); } }, { threshold: .35 });
    io.observe(vp);
  } else finish();
})();

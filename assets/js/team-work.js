/* "Great things are never done alone": seven roles work on one plan at the same time, then the slogan */
(() => {
  const vp = document.getElementById('twVp'), stage = document.getElementById('twStage');
  const card = vp.closest('.tw-card'), win = document.getElementById('twWin');
  const fit = () => { stage.style.transform = `scale(${vp.clientWidth / 640})`; };
  addEventListener('resize', fit); fit();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = id => document.getElementById(id);
  const roles = [['Sales leader', '#e11d48'], ['Programme designer', '#2563eb'], ['Facilitator', '#0f766e'],
    ['HRD Corp claim', '#ea580c'], ['Logistics', '#0891b2'], ['Safety', '#15803d'], ['Photographer', '#be185d']];
  const arrow = c => `<svg viewBox="0 0 24 24"><path d="M3 2l17 9-7.5 1.8L9 20z" fill="${c}" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
  const cur = roles.map(([n, c]) => {
    const el = document.createElement('div'); el.className = 'tw-cur';
    el.innerHTML = arrow(c) + `<span style="background:${c}">${n}</span>`; stage.appendChild(el);
    return { el, n, c, x: 0, y: 0 };
  });
  const [SL, PD, FA, HC, LO, SA, PH] = cur;
  SL.el.style.zIndex = 7;
  [LO, SA, PH].forEach(c => c.el.classList.add('flip'));
  const chipNames = ['Ice-breaker', 'Raft build', 'Discovery Quest', 'Debrief'];
  const chips = chipNames.map((n, i) => {
    const el = document.createElement('div'); el.className = 'tw-chip'; el.textContent = n; win.appendChild(el);
    return { el, hx: 18 + [0, 98, 186, 316][i], hy: 434, x: 0, y: 0 };
  });
  // spare activities that stay in the library, so it never empties
  [['Beach games', 18], ['Trust walk', 118], ['Talk session', 210]].forEach(([n, x]) => { const el = document.createElement('div'); el.className = 'tw-chip spare'; el.textContent = n; el.style.transform = `translate(${x}px,434px)`; win.insertBefore(el, win.firstChild); });
  const slots = [...win.querySelectorAll('.tw-slot')], checks = [...win.querySelectorAll('.tw-chk')];
  const thumbs = [...win.querySelectorAll('.tw-thumb')], opts = [...$('ddOpts').children];

  let run = 0, done = 0;
  const TOTAL = 23;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const ease = t => t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t + 2, 3) / 2;
  const drawC = c => c.el.style.transform = `translate(${c.x}px,${c.y}px)`;
  const drawChip = k => k.el.style.transform = `translate(${k.x}px,${k.y}px)`;
  function tween(o, to, ms, draw, id) {
    const from = {}; for (const k in to) from[k] = o[k];
    return new Promise(res => { const t0 = performance.now();
      (function step(now) { if (id !== run) return res();
        const p = Math.min(1, (now - t0) / ms), e = ease(p);
        for (const k in to) o[k] = from[k] + (to[k] - from[k]) * e;
        draw(o); p < 1 ? requestAnimationFrame(step) : res(); })(t0); });
  }
  function at(el, fx = .5, fy = .5) {
    const s = vp.clientWidth / 640, r = el.getBoundingClientRect(), st = stage.getBoundingClientRect();
    return { x: (r.left - st.left) / s + r.width / s * fx, y: (r.top - st.top) / s + r.height / s * fy };
  }
  const go = (c, el, ms, id, fx, fy) => { const p = at(el, fx, fy); return tween(c, { x: p.x - 4, y: p.y - 3 }, ms, drawC, id); };
  async function click(c) { c.el.classList.add('click'); await sleep(140); c.el.classList.remove('click'); }
  const until = async (f, id) => { while (!f() && id === run) await sleep(80); };

  // the live feed: newest line slides in, the older one moves up
  function log(c, text) {
    const box = $('twLines'), line = document.createElement('div'); line.className = 'tw-line';
    line.innerHTML = `<i style="background:${c.c}"></i><b>${c.n}</b>${text}`;
    line.style.transform = 'translateY(44px)'; line.style.opacity = 0; box.appendChild(line);
    const ls = [...box.children];
    requestAnimationFrame(() => ls.forEach((l, i) => { const k = ls.length - 1 - i; l.style.transform = `translateY(${22 - k * 22}px)`; l.style.opacity = k > 1 ? 0 : k ? .55 : 1; }));
    if (ls.length > 3) ls[0].remove();
    done++; const pct = Math.min(100, Math.round(done / TOTAL * 100));
    $('twPct').textContent = pct + '%'; $('twBar').style.width = pct + '%';
  }
  async function type(c, el, text, id, clear) {
    await go(c, el, 550, id, .3); if (id !== run) return; await click(c);
    el.style.setProperty('--c', c.c); el.classList.add('focus');
    if (clear) { el.classList.add('sel'); await sleep(350); el.classList.remove('sel'); }
    el.classList.add('caret'); el.textContent = '';
    for (const ch of text) { if (id !== run) return; el.textContent += ch; await sleep(55 + Math.random() * 35); }
    await sleep(120); el.classList.remove('focus', 'caret');
  }
  async function bump(c, box, id, times) {
    const plus = box.querySelector('.p'), n = box.querySelector('i');
    await go(c, plus, 600, id); if (id !== run) return;
    for (let k = 0; k < times && id === run; k++) {
      await click(c); plus.classList.add('press'); n.textContent = +n.textContent + 1; n.classList.add('bump');
      await sleep(150); plus.classList.remove('press'); n.classList.remove('bump'); await sleep(220);
    }
  }
  async function tick(c, i, id) { await go(c, checks[i], 700, id, .06); if (id !== run) return; await click(c); checks[i].classList.add('on'); $('twProg').style.width = checks.filter(x => x.classList.contains('on')).length * 25 + '%'; }
  const wander = async (c, el, id, n, ms) => { for (let i = 0; i < n && id === run; i++) { await go(c, el, ms, id, .2 + Math.random() * .6, .3 + Math.random() * .5); await sleep(200 + Math.random() * 250); } };
  const resized = () => $('fSize').textContent === '120 people';

  // ---- every role's work, all at once ----
  async function sales(id) {
    await type(SL, $('fCo'), 'Your company', id); log(SL, 'added the client brief');
    await type(SL, $('fSize'), '80 people', id);
    await type(SL, $('fDate'), '14 March', id);
    await type(SL, $('fGoal'), 'Trust & teamwork', id); log(SL, 'set the goal: trust & teamwork');
    await wander(SL, slots[0], id, 1, 900); await sleep(2600);
    // the client calls back: more people are coming
    await type(SL, $('fSize'), '120 people', id, true); log(SL, 'team size changed to 120');
    await wander(SL, slots[1], id, 2, 1000);
  }
  async function designer(id) {
    await sleep(300);
    for (let i = 0; i < 4 && id === run; i++) {
      const k = chips[i], sl = slots[i];
      await go(PD, k.el, 620, id, .3); if (id !== run) return; await click(PD); k.el.classList.add('held');
      const off = { dx: k.x - PD.x, dy: k.y - PD.y }, t = at(sl, .2, .5);
      await tween(PD, { x: t.x - 4, y: t.y - 3 }, 820, o => { drawC(o); k.x = o.x + off.dx; k.y = o.y + off.dy; drawChip(k); }, id);
      k.el.classList.add('gone'); sl.classList.add('filled'); sl.querySelector('.nm').textContent = chipNames[i];
      log(PD, `placed ${chipNames[i]} at ${sl.querySelector('time').textContent}`);
      await sleep(150);
    }
    await until(resized, id); await sleep(700);
    // a bigger group: Discovery Quest runs in two waves
    await go(PD, slots[2], 700, id, .45); await click(PD); slots[2].querySelector('.nm').textContent = 'Discovery Quest ×2'; log(PD, 'split Discovery Quest into 2 groups');
    await wander(PD, slots[3], id, 1, 900);
  }
  async function facilitator(id) {
    await sleep(900);
    for (let i = 0; i < 4 && id === run; i++) {
      await until(() => slots[i].classList.contains('filled'), id);
      await go(FA, slots[i], 520, id, .86); if (id !== run) return; await click(FA);
      slots[i].querySelector('.tag').classList.add('on'); if (i === 0 || i === 3) log(FA, `leads ${chipNames[i]}`);
      await sleep(120);
    }
    await until(resized, id); await sleep(1300);
    for (let i = 0; i < 4 && id === run; i++) {
      await go(FA, slots[i], 420, id, .86); await click(FA);
      const t = slots[i].querySelector('.tag'); t.textContent = '2 facilitators ✓'; t.classList.add('up'); setTimeout(() => t.classList.remove('up'), 300);
    }
    log(FA, 'added a second facilitator to every activity');
  }
  async function claim(id) {
    await sleep(600);
    await tick(HC, 0, id); log(HC, 'filed the grant application');
    await wander(HC, $('fCo'), id, 1, 900);
    await tick(HC, 1, id); log(HC, 'trainer documents ready');
    await sleep(500); await tick(HC, 2, id); log(HC, 'attendance list for 80 people');
    await until(resized, id); await sleep(1800);
    checks[2].classList.remove('on'); $('twProg').style.width = '50%'; await sleep(450);
    await tick(HC, 2, id); log(HC, 'attendance list updated to 120');
    await sleep(1100); await tick(HC, 3, id); log(HC, 'claim documents complete');
  }
  async function logistics(id) {
    await sleep(1000);
    await go(LO, $('ddVenue'), 800, id, .8); if (id !== run) return; await click(LO);
    $('ddVenue').classList.add('open'); $('ddOpts').classList.add('open');
    for (const i of [0, 2, 1]) { await go(LO, opts[i], 420, id, .6); opts.forEach(o => o.classList.remove('hl')); opts[i].classList.add('hl'); await sleep(260); }
    await click(LO); $('ddVenue').firstChild.textContent = 'Beach resort, Johor'; $('ddVenue').className = 'tw-dd val'; $('ddOpts').classList.remove('open');
    log(LO, 'booked a beach resort in Johor');
    await bump(LO, $('nBus'), id, 2); log(LO, '2 buses for 80 people');
    await until(resized, id); await sleep(500);
    await bump(LO, $('nBus'), id, 1); log(LO, 'added a third bus');
  }
  async function safety(id) {
    await sleep(1800);
    await bump(SA, $('nAid'), id, 2); log(SA, '2 first-aiders on site');
    await until(() => slots[1].classList.contains('filled'), id);
    await go(SA, slots[1], 700, id, .5); slots[1].style.setProperty('--c', SA.c); slots[1].classList.add('ping'); await click(SA);
    log(SA, 'risk check for Raft build: life jackets'); await sleep(500); slots[1].classList.remove('ping');
    await until(resized, id); await sleep(900);
    await bump(SA, $('nAid'), id, 1); log(SA, 'a third first-aider for 120 people');
  }
  async function photographer(id) {
    await sleep(1400);
    for (let i = 0; i < 3 && id === run; i++) {
      await go(PH, thumbs[i], 800, id, .5); if (id !== run) return; await click(PH); thumbs[i].classList.add('on');
      if (i === 0) log(PH, 'shared photos from the last programme');
      await sleep(i === 1 ? 4200 : 1400);
      if (i < 2) await tween(PH, { x: PH.x - 40, y: PH.y - 60 }, 700, drawC, id);
    }
  }

  function reset() {
    run++; done = 0;
    stage.classList.remove('tw-done'); card.classList.remove('tw-ended');
    $('twTitle').className = 'tw-title'; $('twHead').className = 'tw-head'; $('twFeed').className = 'tw-feed'; win.classList.remove('in');
    $('twLines').innerHTML = ''; $('twPct').textContent = '0%'; $('twBar').style.width = '0';
    [['fCo', 'Company name'], ['fSize', 'People'], ['fDate', 'Pick a day'], ['fGoal', 'What should change']].forEach(([i, p]) => { $(i).className = 'tw-f'; $(i).innerHTML = `<span class="ph">${p}</span>`; });
    slots.forEach(s => { s.className = 'tw-slot'; s.querySelector('.nm').textContent = ''; const t = s.querySelector('.tag'); t.className = 'tag'; t.textContent = 'Facilitator ✓'; });
    checks.forEach(c => c.classList.remove('on')); $('twProg').style.width = '0';
    $('ddVenue').className = 'tw-dd'; $('ddVenue').firstChild.textContent = 'Choose a venue'; $('ddOpts').className = 'tw-opts'; opts.forEach(o => o.classList.remove('hl'));
    ['nBus', 'nAid'].forEach(i => $(i).querySelector('i').textContent = '0');
    thumbs.forEach(t => t.classList.remove('on'));
    $('twSend').className = 'tw-send'; $('twSend').textContent = 'Send proposal';
    $('twStatus').className = 'tw-status'; $('twStatus').textContent = 'Draft'; $('twToast').classList.remove('in');
    chips.forEach(k => { k.x = k.hx; k.y = k.hy; k.el.className = 'tw-chip'; drawChip(k); });
    const edge = [[-40, 120], [680, 160], [-40, 420], [680, 380], [200, 780], [460, 780], [680, 620]];
    cur.forEach((c, i) => { c.x = edge[i][0]; c.y = edge[i][1]; c.el.style.opacity = 0; drawC(c); });
  }
  function finish() {
    $('twTitle').className = 'tw-title in up'; $('twHead').className = 'tw-head in'; win.classList.add('in');
    stage.classList.add('tw-done'); card.classList.add('tw-ended'); cur.forEach(c => c.el.style.opacity = 0);
  }

  async function play() {
    reset(); const id = run;
    if (reduce) { finish(); return; }
    await sleep(300); $('twTitle').classList.add('in');
    await sleep(2100); if (id !== run) return;
    $('twTitle').classList.add('up'); $('twHead').classList.add('in'); win.classList.add('in');
    await sleep(600); $('twFeed').classList.add('in');
    cur.forEach((c, i) => setTimeout(() => { if (id === run) c.el.style.opacity = 1; }, i * 70));
    await Promise.all([sales(id), designer(id), facilitator(id), claim(id), logistics(id), safety(id), photographer(id)]);
    if (id !== run) return;
    $('twStatus').className = 'tw-status ok'; $('twStatus').textContent = 'Ready'; $('twPct').textContent = '100%'; $('twBar').style.width = '100%';
    await go(SL, $('twSend'), 800, id); if (id !== run) return;
    await sleep(200); await click(SL); $('twSend').classList.add('press'); await sleep(160); $('twSend').classList.remove('press');
    $('twSend').classList.add('done'); $('twSend').textContent = 'Sent ✓'; $('twStatus').textContent = 'Sent';
    $('twFeed').classList.add('out'); $('twToast').classList.add('in');
    await sleep(1500); if (id !== run) return;
    await Promise.all(cur.map((c, i) => { const a = i / cur.length * Math.PI * 2 - Math.PI / 2; return tween(c, { x: 320 + Math.cos(a) * 150, y: 350 + Math.sin(a) * 120 }, 1000, drawC, id); }));
    if (id !== run) return;
    await sleep(300); stage.classList.add('tw-done'); card.classList.add('tw-ended');
    await sleep(800); cur.forEach(c => c.el.style.opacity = 0);
  }
  $('twReplay').addEventListener('click', play);
  reset();
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { io.disconnect(); play(); } }, { threshold: .35 });
    io.observe(vp);
  } else finish();
})();

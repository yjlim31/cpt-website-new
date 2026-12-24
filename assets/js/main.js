/* CPT Development — interactions & animations (GSAP + ScrollTrigger + Lenis) */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouch = matchMedia('(hover: none)').matches;
  const mobile = () => innerWidth <= 700;
  gsap.registerPlugin(ScrollTrigger);

  /* ---------- smooth scroll ---------- */
  let lenis;
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ lerp: 0.1 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }
  document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const id = a.getAttribute('href');
    if (id.length < 2) return;
    const el = document.querySelector(id);
    if (!el) return;
    e.preventDefault();
    document.getElementById('nav').classList.remove('open');
    if (a.dataset.interest) { const box = document.querySelector('#enquiry input[value="' + a.dataset.interest + '"]'); if (box) { box.checked = true; box.dispatchEvent(new Event('change')); } }
    lenis ? lenis.scrollTo(el, { offset: -90 }) : el.scrollIntoView({ behavior: 'smooth' });
  }));

  /* ---------- nav hide on scroll down ---------- */
  const nav = document.getElementById('nav');
  let lastY = 0;
  addEventListener('scroll', () => {
    const y = scrollY;
    nav.classList.toggle('hide', y > 300 && y > lastY && !nav.classList.contains('open'));
    lastY = y;
  }, { passive: true });

  /* ---------- client logos ---------- */
  const logos = Array.from({ length: 17 }, (_, i) => `assets/Partners-${String(i + 1).padStart(2, '0')}.png`);
  const fill = (el, list) => { if (!el) return; if (el.children.length) { el.innerHTML += el.innerHTML.replace(/<div>/g, '<div aria-hidden="true">'); return; } const h = list.map(s => `<div><img src="${s}" alt="Client logo"></div>`).join(''); el.innerHTML = h + h; };
  fill(document.getElementById('logosA'), logos.slice(0, 9));
  fill(document.getElementById('logosB'), logos.slice(9).concat(logos.slice(0, 2)));

  /* ---------- infinite marquees (speed reacts to scroll velocity) ---------- */
  const marquees = [...document.querySelectorAll('[data-marquee]')].map(el => {
    if (!el.dataset.cloned) { el.innerHTML += el.innerHTML; el.dataset.cloned = 1; }
    return { el, dir: parseFloat(el.dataset.marquee), x: 0 };
  });
  let boost = 0;
  // marquee speed stays constant

  /* manual browsing for the moments row: arrows, drag/swipe, pause on hover */
  const mt = document.querySelector('.moment-track');
  const mm = mt && marquees.find(m => m.el === mt);
  if (mm) {
    mm.nudge = 0; mm.hold = 0; mm.hover = false;
    const step = () => { const f = mt.querySelector('.moment'); return f ? f.getBoundingClientRect().width + 20 : 300; };
    document.querySelectorAll('.moment-nav .mnav').forEach(b => b.addEventListener('click', () => {
      mm.nudge -= parseFloat(b.dataset.dir) * step(); mm.hold = performance.now() + 6000;
    }));
    const row = mt.parentElement;
    row.addEventListener('mouseenter', () => { mm.hover = true; });
    row.addEventListener('mouseleave', () => { mm.hover = false; });
    let dragX = null;
    row.addEventListener('pointerdown', e => { dragX = e.clientX; mm.hold = Infinity; row.setPointerCapture(e.pointerId); });
    row.addEventListener('pointermove', e => { if (dragX === null) return; mm.x += e.clientX - dragX; dragX = e.clientX; });
    const end = () => { if (dragX === null) return; dragX = null; mm.hold = performance.now() + 4000; };
    row.addEventListener('pointerup', end); row.addEventListener('pointercancel', end);
  }

  gsap.ticker.add(() => {
    boost *= 0.92;
    marquees.forEach(m => {
      const w = m.el.scrollWidth / 2;
      if (m.nudge) { const d = m.nudge * 0.14; m.x += d; m.nudge -= d; if (Math.abs(m.nudge) < 0.5) { m.x += m.nudge; m.nudge = 0; } }
      const paused = reduce || m.hover || (m.hold && performance.now() < m.hold);
      if (!paused) m.x += m.dir * (1 + boost);
      while (m.x <= -w) m.x += w;
      while (m.x > 0) m.x -= w;
      m.el.style.transform = `translateX(${m.x}px)`;
    });
  });
  /* before -> CPT -> after belt: both layers move together, each half shows one version */
  const mTracks = [...document.querySelectorAll('.m-track')];
  /* four copies of the cards, so wide screens never show a gap; the copies are hidden from screen readers */
  mTracks.forEach(t => {
    const own = [...t.children];
    for (let i = 0; i < 3; i++) own.forEach(c => { const k = c.cloneNode(true); k.setAttribute('aria-hidden', 'true'); t.append(k); });
  });
  let mX = 0, mNudge = 0, mHold = 0, mFling = 0, mDrag = null;
  /* visitors can move the belt themselves: arrows (forward = the way the belt runs), mouse drag or finger swipe */
  const mStage = document.querySelector('.shift .m-stage');
  if (mStage && mTracks.length) {
    const cardStep = () => mTracks[0].firstElementChild.getBoundingClientRect().width + 20;
    mStage.querySelectorAll('.mnav').forEach(b => b.addEventListener('click', () => {
      mFling = 0; mNudge += parseFloat(b.dataset.dir) * cardStep(); mHold = performance.now() + 2500;
    }));
    mStage.addEventListener('pointerdown', e => {
      if (mDrag || e.button || e.target.closest('.mnav')) return;
      mDrag = { id: e.pointerId, x: e.clientX, t: e.timeStamp, v: 0 }; mNudge = mFling = 0;
      mStage.setPointerCapture(e.pointerId); mStage.classList.add('dragging');
    });
    mStage.addEventListener('pointermove', e => {
      if (!mDrag || e.pointerId !== mDrag.id) return;
      const d = e.clientX - mDrag.x, dt = Math.max(e.timeStamp - mDrag.t, 1);
      mX += d; mDrag.v = mDrag.v * 0.6 + (d / dt) * 16 * 0.4; mDrag.x = e.clientX; mDrag.t = e.timeStamp;
    });
    const drop = e => {
      if (!mDrag || e.pointerId !== mDrag.id) return;
      if (!reduce && e.type === 'pointerup' && e.timeStamp - mDrag.t < 80) mFling = Math.max(-45, Math.min(45, mDrag.v));
      mDrag = null; mHold = performance.now() + 1500; mStage.classList.remove('dragging');
    };
    mStage.addEventListener('pointerup', drop); mStage.addEventListener('pointercancel', drop);
  }
  gsap.ticker.add(() => {
    if (!mTracks.length) return;
    const w = (mTracks[0].scrollWidth + 20) / 4;
    if (mNudge) { const d = reduce || Math.abs(mNudge) < 0.5 ? mNudge : mNudge * 0.16; mX += d; mNudge -= d; }
    if (mFling) { mX += mFling; mFling *= 0.94; if (Math.abs(mFling) < 0.3) mFling = 0; }
    if (!reduce && !mDrag && performance.now() > mHold) mX += 1.3 + boost * 0.4;
    while (mX >= 0) mX -= w;
    while (mX < -w) mX += w;
    mTracks.forEach(t => { t.style.transform = `translateX(${mX}px)`; });
  });
  mX = -(mTracks.length ? (mTracks[0].scrollWidth + 20) / 4 : 0);
  // start right-going marquees at -w
  marquees.forEach(m => { if (m.dir > 0) m.x = -(m.el.scrollWidth / 2); });

  if (reduce) { document.querySelectorAll('[data-reveal],[data-split],[data-hero]').forEach(e => e.style.opacity = 1); return; }

  /* ---------- hero entrance ---------- */
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  tl.from('.hero h1 .line > span', { yPercent: 110, duration: 1.2, stagger: 0.12 })
    .from('[data-hero]', { y: 30, opacity: 0, duration: 1, stagger: 0.1 }, '-=0.9')
    .fromTo('#swooshPath', { strokeDasharray: 420, strokeDashoffset: 420 }, { strokeDashoffset: 0, duration: 1.2, ease: 'power2.inOut' }, '-=1')
    .from('.j-step', { y: 40, opacity: 0, duration: 1, stagger: 0.15 }, '-=1.2')
    .fromTo('.j-path path', { strokeDashoffset: 300 }, { strokeDashoffset: 0, duration: 2, ease: 'power1.out' }, '-=1');

  // photo orbs follow the mouse a little
  if (!isTouch) {
    addEventListener('mousemove', e => {
      const dx = (e.clientX / innerWidth - 0.5);
      document.querySelectorAll('.orb').forEach(o => gsap.to(o, { x: dx * 40 * o.dataset.depth, y: (e.clientY / innerHeight - 0.5) * 30 * o.dataset.depth, duration: 1.5, ease: 'power3.out', overwrite: 'auto' }));
    });
  }

  /* rotating word */
  const words = [...document.querySelectorAll('.rotator span')];
  let wi = 0;
  if (words.length) setInterval(() => {
    const cur = words[wi]; wi = (wi + 1) % words.length; const nxt = words[wi];
    cur.classList.remove('on'); cur.classList.add('out');
    nxt.classList.remove('out'); nxt.classList.add('on');
    setTimeout(() => cur.classList.remove('out'), 700);
  }, 2200);

  /* ---------- split headings into words & reveal ---------- */
  document.querySelectorAll('[data-split]').forEach(h => {
    const walk = node => {
      [...node.childNodes].forEach(n => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(part => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.append(part); return; }
            const o = document.createElement('span'); o.style.cssText = 'display:inline-block;overflow:hidden;vertical-align:top;padding-bottom:.22em;margin-bottom:-.22em';
            const i = document.createElement('span'); i.className = 'w'; i.style.display = 'inline-block'; i.textContent = part;
            o.append(i); frag.append(o);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
      });
    };
    gsap.fromTo(h, { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: 'power2.out',
      scrollTrigger: { trigger: h, start: 'top 92%' } });
  });

  /* ---------- generic reveal ---------- */
  ScrollTrigger.batch('[data-reveal]', {
    start: 'top 94%',
    onEnter: els => gsap.fromTo(els, { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: 'power2.out', stagger: 0.06, overwrite: true })
  });
  gsap.set('[data-reveal]', { opacity: 0 });

  /* ---------- counters ---------- */
  document.querySelectorAll('[data-count]').forEach(el => {
    const end = +el.dataset.count, suf = el.dataset.suffix || '';
    const o = { v: 0 };
    el.textContent = '0' + suf;
    gsap.to(o, {
      v: end, duration: 2, ease: 'power3.out',
      onUpdate: () => el.textContent = Math.round(o.v).toLocaleString('en-US') + suf,
      scrollTrigger: { trigger: el, start: 'top 90%' }
    });
  });

  /* ---------- before/after section tilt-in ---------- */
  /* flip cards: each problem turns into its solution as you scroll */

  /* ---------- story polaroids + scribble draw ---------- */
  gsap.utils.toArray('.story').forEach(s => {
    const [p1, p2] = s.querySelectorAll('.sphoto');
    gsap.from(p1, { y: 90, opacity: 0, duration: 1.3, ease: 'expo.out', scrollTrigger: { trigger: s, start: 'top 80%' } });
    gsap.from(p2, { y: 130, opacity: 0, duration: 1.3, delay: .15, ease: 'expo.out', scrollTrigger: { trigger: s, start: 'top 80%' } });
    const path = s.querySelector('.scribble path');
    if (path) {
      const len = path.getTotalLength();
      gsap.fromTo(path, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: s, start: 'top 75%', end: 'center 45%', scrub: 1 } });
    }
  });

  /* ---------- parallax images ---------- */
  document.querySelectorAll('[data-parallax]').forEach(img => {
    gsap.fromTo(img, { yPercent: -8 }, { yPercent: 8, ease: 'none', scrollTrigger: { trigger: img.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  /* ---------- AI network canvas ---------- */
  const cv = document.getElementById('aiCanvas');
  if (cv) {
    const ctx = cv.getContext('2d');
    let pts = [];
    const size = () => {
      const r = devicePixelRatio || 1;
      cv.width = cv.offsetWidth * r; cv.height = cv.offsetHeight * r; ctx.setTransform(r, 0, 0, r, 0, 0);
      pts = Array.from({ length: 34 }, () => ({ x: Math.random() * cv.offsetWidth, y: Math.random() * cv.offsetHeight, vx: (Math.random() - .5) * .5, vy: (Math.random() - .5) * .5 }));
    };
    size(); addEventListener('resize', size);
    gsap.ticker.add(() => {
      const W = cv.offsetWidth, H = cv.offsetHeight;
      ctx.clearRect(0, 0, W, H);
      pts.forEach(p => { p.x += p.vx; p.y += p.vy; if (p.x < 0 || p.x > W) p.vx *= -1; if (p.y < 0 || p.y > H) p.vy *= -1; });
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
        const a = pts[i], b = pts[j], d = Math.hypot(a.x - b.x, a.y - b.y);
        if (d < 90) { ctx.strokeStyle = `rgba(218,227,90,${1 - d / 90})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
      }
      ctx.fillStyle = '#fff';
      pts.forEach(p => { ctx.beginPath(); ctx.arc(p.x, p.y, 2, 0, 7); ctx.fill(); });
    });
  }

  addEventListener('load', () => ScrollTrigger.refresh());
})();

/* ---------- enquiry form → WhatsApp (works without a backend) ---------- */
/* one extra question per service: length for Team Building, hours for Hall Rental */
(() => {
  const tb = document.getElementById('i1'), hall = document.getElementById('i9');
  const box = document.getElementById('tbLength'), hours = document.getElementById('hallHours');
  if (!tb || !hall || !box || !hours) return;
  const input = hours.querySelector('input');
  const sync = () => {
    box.hidden = !tb.checked; if (!tb.checked) box.querySelectorAll('input').forEach(r => r.checked = false);
    hours.hidden = !hall.checked; input.required = hall.checked; if (!hall.checked) input.value = '';
  };
  document.querySelectorAll('#enquiry input[name="interest"]').forEach(r => r.addEventListener('change', sync)); sync();
})();
document.getElementById('enquiry')?.addEventListener('submit', e => {
  e.preventDefault();
  const f = new FormData(e.target);
  // the Chinese pages send a Chinese message, using the labels the visitor saw
  const zh = document.documentElement.lang.startsWith('zh');
  const t = (en, cn) => zh ? cn + '：' : en + ': ';
  const picked = n => { const r = e.target.querySelector('input[name="' + n + '"]:checked'); return r ? r.nextElementSibling.textContent.trim() : '-'; };
  const interest = f.get('interest');
  const msg = [
    zh ? '您好 CPT，我想索取建议书与报价。' : 'Hi CPT, I would like a proposal.',
    t('Interested in', '咨询项目') + picked('interest'),
    ...(interest === 'Team Building' ? [t('Team building length', '活动时长') + picked('duration')] : []),
    ...(interest === 'Hall Rental' ? [t('Hall rental hours', '租用时数') + (f.get('hours') || '-')] : []),
    t('Name', '姓名') + f.get('name'), t('Company', '公司') + (f.get('company') || '-'),
    t('Email', '电邮') + f.get('email'), t('Phone', '电话') + (f.get('phone') || '-'),
    t('Team size', '人数') + e.target.querySelector('[name="size"]').selectedOptions[0].textContent, t('Preferred month', '预计月份') + (f.get('month') || '-'),
    t('Message', '其他要求') + (f.get('message') || '-')
  ].join('\n');
  // Hall Rental has its own WhatsApp line (the number behind wa.link/j8l7nc); a short link cannot carry the message
  const line = f.get('interest') === 'Hall Rental' ? '60187603066' : '60189708823';
  const url = 'https://wa.me/' + line + '?text=' + encodeURIComponent(msg);
  const btn = e.target.querySelector('button[type=submit]');
  let w = null; try { w = window.open(url, '_blank'); } catch (_) {}
  if (!w) { btn.outerHTML = '<a class="btn btn-primary full" href="' + url + '" target="_blank" rel="noopener">' + (zh ? '点击打开 WhatsApp' : 'Tap to open WhatsApp') + ' <span class="ar">→</span></a>'; }
});

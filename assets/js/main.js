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
    if (a.dataset.interest) { const box = document.querySelector('#enquiry input[value="' + a.dataset.interest + '"]'); if (box) box.checked = true; }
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
  const fill = (el, list) => { const h = list.map(s => `<div><img src="${s}" alt="Client logo"></div>`).join(''); el.innerHTML = h + h; };
  fill(document.getElementById('logosA'), logos.slice(0, 9));
  fill(document.getElementById('logosB'), logos.slice(9).concat(logos.slice(0, 2)));

  /* ---------- infinite marquees (speed reacts to scroll velocity) ---------- */
  const marquees = [...document.querySelectorAll('[data-marquee]')].map(el => {
    if (!el.dataset.cloned) { el.innerHTML += el.innerHTML; el.dataset.cloned = 1; }
    return { el, dir: parseFloat(el.dataset.marquee), x: 0 };
  });
  let boost = 0;
  if (lenis) lenis.on('scroll', e => { boost = Math.min(Math.abs(e.velocity) * 0.6, 14); });

  gsap.ticker.add(() => {
    if (reduce) return;
    boost *= 0.92;
    marquees.forEach(m => {
      const w = m.el.scrollWidth / 2;
      m.x += m.dir * (1 + boost);
      if (m.dir < 0 && m.x <= -w) m.x += w;
      if (m.dir > 0 && m.x >= 0) m.x -= w;
      m.el.style.transform = `translateX(${m.x}px)`;
    });
  });
  /* before -> CPT -> after belt: both layers move together, each half shows one version */
  const mTracks = [...document.querySelectorAll('.m-track')];
  mTracks.forEach(t => { t.innerHTML += t.innerHTML; });
  let mX = 0;
  gsap.ticker.add(() => {
    if (!mTracks.length) return;
    const w = mTracks[0].scrollWidth / 2;
    mX += reduce ? 0 : 0.9 + boost * 0.4;
    if (mX >= 0) mX -= w;
    mTracks.forEach(t => { t.style.transform = `translateX(${mX}px)`; });
  });
  mX = -(mTracks.length ? mTracks[0].scrollWidth / 2 : 0);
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
  gsap.to('.hero-words', { yPercent: -30, opacity: 0.3, scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });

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
            const o = document.createElement('span'); o.style.cssText = 'display:inline-block;overflow:hidden;vertical-align:top;padding-bottom:.08em;margin-bottom:-.08em';
            const i = document.createElement('span'); i.className = 'w'; i.style.display = 'inline-block'; i.textContent = part;
            o.append(i); frag.append(o);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
      });
    };
    walk(h);
    gsap.from(h.querySelectorAll('.w'), {
      yPercent: 110, rotate: 4, duration: 1.1, ease: 'expo.out', stagger: 0.04,
      scrollTrigger: { trigger: h, start: 'top 85%' }
    });
  });

  /* ---------- generic reveal ---------- */
  ScrollTrigger.batch('[data-reveal]', {
    start: 'top 88%',
    onEnter: els => gsap.fromTo(els, { y: 50, opacity: 0 }, { y: 0, opacity: 1, duration: 1.1, ease: 'expo.out', stagger: 0.08, overwrite: true })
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

  /* ---------- clip-path sections grow in ---------- */
  ['.impact', '.hall', '.final'].forEach(sel => {
    gsap.fromTo(sel, { clipPath: 'inset(6% 4% 6% 4% round 60px)' }, { clipPath: 'inset(0% 0% 0% 0% round 40px)', ease: 'none', scrollTrigger: { trigger: sel, start: 'top 95%', end: 'top 35%', scrub: true } });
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

  /* ---------- 3D tilt cards ---------- */
  if (!isTouch) {
    document.querySelectorAll('[data-tilt]').forEach(c => {
      c.addEventListener('mousemove', e => {
        const r = c.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        gsap.to(c, { rotateY: x * 14, rotateX: -y * 14, transformPerspective: 800, duration: .5, ease: 'power3.out' });
      });
      c.addEventListener('mouseleave', () => gsap.to(c, { rotateX: 0, rotateY: 0, duration: .8, ease: 'elastic.out(1,.5)' }));
    });

    /* magnetic buttons */
    document.querySelectorAll('.magnetic').forEach(b => {
      b.addEventListener('mousemove', e => {
        const r = b.getBoundingClientRect();
        gsap.to(b, { x: (e.clientX - r.left - r.width / 2) * .25, y: (e.clientY - r.top - r.height / 2) * .35, duration: .4, ease: 'power3.out' });
      });
      b.addEventListener('mouseleave', () => gsap.to(b, { x: 0, y: 0, duration: .7, ease: 'elastic.out(1,.4)' }));
    });

    /* cursor dot */
    const dot = document.querySelector('.cursor-dot');
    const qx = gsap.quickTo(dot, 'x', { duration: .35, ease: 'power3' }), qy = gsap.quickTo(dot, 'y', { duration: .35, ease: 'power3' });
    addEventListener('mousemove', e => { dot.style.opacity = 1; qx(e.clientX); qy(e.clientY); });
    document.querySelectorAll('a,button,.mode,[data-tilt]').forEach(el => {
      el.addEventListener('mouseenter', () => dot.classList.add('big'));
      el.addEventListener('mouseleave', () => dot.classList.remove('big'));
    });
  }

  /* ---------- big footer word ---------- */
  gsap.from('.big-word', { yPercent: 40, opacity: 0, ease: 'none', scrollTrigger: { trigger: 'footer', start: 'top bottom', end: 'bottom bottom', scrub: true } });

  addEventListener('load', () => ScrollTrigger.refresh());
})();

/* ---------- enquiry form → WhatsApp (works without a backend) ---------- */
document.getElementById('enquiry').addEventListener('submit', e => {
  e.preventDefault();
  const f = new FormData(e.target);
  const msg = [
    'Hi CPT, I would like a proposal.',
    'Interested in: ' + (f.getAll('interest').join(', ') || '-'),
    'Name: ' + f.get('name'), 'Company: ' + (f.get('company') || '-'),
    'Email: ' + f.get('email'), 'Phone: ' + (f.get('phone') || '-'),
    'Team size: ' + f.get('size'), 'Preferred month: ' + (f.get('month') || '-'),
    'Message: ' + (f.get('message') || '-')
  ].join('\n');
  const url = 'https://wa.me/60189503066?text=' + encodeURIComponent(msg);
  const btn = e.target.querySelector('button[type=submit]');
  let w = null; try { w = window.open(url, '_blank'); } catch (_) {}
  if (!w) { btn.outerHTML = '<a class="btn btn-primary full" href="' + url + '" target="_blank" rel="noopener">Tap to open WhatsApp <span class="ar">→</span></a>'; }
});

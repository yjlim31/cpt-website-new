/* Cookie consent (PDPA): optional scripts run only after the visitor allows them.
   The site uses no analytics or marketing tools today. To add one later, write it as
     <script type="text/plain" data-consent="analytics" data-src="https://..."></script>
   (or inline code inside it) and it will run only once "analytics" (or "marketing") is allowed.
   The choice is kept in localStorage under "cpt-consent"; any button with [data-cookie-settings]
   reopens the settings. */
(() => {
  const KEY = 'cpt-consent', VERSION = 1;
  const read = () => { try { const c = JSON.parse(localStorage.getItem(KEY)); return c && c.v === VERSION ? c : null; } catch (_) { return null; } };
  const save = (analytics, marketing) => {
    const c = { v: VERSION, necessary: true, analytics: !!analytics, marketing: !!marketing, at: new Date().toISOString() };
    try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (_) {}
    apply(c); document.dispatchEvent(new CustomEvent('cpt:consent', { detail: c }));
    return c;
  };
  // run the scripts a category unlocks; nothing is ever loaded before this
  function apply(c) {
    document.querySelectorAll('script[type="text/plain"][data-consent]').forEach(s => {
      if (!c[s.dataset.consent] || s.dataset.done) return;
      s.dataset.done = '1';
      const n = document.createElement('script');
      if (s.dataset.src) { n.src = s.dataset.src; n.async = true; } else n.textContent = s.textContent;
      s.after(n);
    });
  }
  window.cptConsent = { get: read, allows: cat => !!(read() || {})[cat], open: () => openSettings() };

  const privacy = 'privacy.html';
  let banner, dialog, lastFocus;
  function showBanner() {
    if (banner) return;
    banner = document.createElement('section');
    banner.className = 'cc-banner'; banner.setAttribute('aria-label', 'Cookie choice');
    banner.innerHTML = `
      <p class="cc-text"><span class="cc-long"><b>Your privacy</b> This site uses only what it needs to work. Optional analytics or marketing cookies run only if you allow them.</span><span class="cc-short">Allow optional cookies?</span> <a href="${privacy}">Privacy Notice</a> · <a href="${privacy}#bm" lang="ms">Notis Privasi</a></p>
      <div class="cc-btns">
        <button type="button" class="cc-btn" data-cc="all">Accept all</button>
        <button type="button" class="cc-btn" data-cc="necessary">Necessary only</button>
        <button type="button" class="cc-link" data-cc="settings">Settings</button>
      </div>`;
    document.body.appendChild(banner);
    // keep the floating WhatsApp button above the banner on phones
    document.documentElement.classList.add('cc-open');
    document.documentElement.style.setProperty('--cc-h', banner.offsetHeight + 'px');
    banner.addEventListener('click', e => {
      const b = e.target.closest('[data-cc]'); if (!b) return;
      if (b.dataset.cc === 'all') { save(true, true); hideBanner(); }
      else if (b.dataset.cc === 'necessary') { save(false, false); hideBanner(); }
      else openSettings();
    });
  }
  function hideBanner() { if (banner) { banner.remove(); banner = null; document.documentElement.classList.remove('cc-open'); } }

  function openSettings() {
    lastFocus = document.activeElement;
    if (!dialog) {
      dialog = document.createElement('div');
      dialog.className = 'cc-modal'; dialog.hidden = true;
      dialog.innerHTML = `
        <div class="cc-dialog" role="dialog" aria-modal="true" aria-labelledby="ccTitle">
          <h2 id="ccTitle">Cookie settings <span lang="ms">Tetapan kuki</span></h2>
          <p>Choose which cookies this site may use. You can change this at any time from "Cookie settings" at the bottom of every page.</p>
          <label class="cc-row"><span><b>Necessary</b> Keeps the site working and remembers this choice. Always on.</span><input type="checkbox" checked disabled></label>
          <label class="cc-row"><span><b>Analytics</b> Helps us see how visitors use the site. Not used at the moment.</span><input type="checkbox" id="ccAnalytics"></label>
          <label class="cc-row"><span><b>Marketing</b> Lets us measure our ads. Not used at the moment.</span><input type="checkbox" id="ccMarketing"></label>
          <div class="cc-btns">
            <button type="button" class="cc-btn" data-cs="save">Save choices</button>
            <button type="button" class="cc-btn" data-cs="all">Accept all</button>
            <button type="button" class="cc-link" data-cs="close">Cancel</button>
          </div>
          <p class="cc-small"><a href="${privacy}">Privacy Notice</a> · <a href="${privacy}#bm" lang="ms">Notis Privasi</a></p>
        </div>`;
      document.body.appendChild(dialog);
      dialog.addEventListener('click', e => {
        if (e.target === dialog) return closeSettings();
        const b = e.target.closest('[data-cs]'); if (!b) return;
        if (b.dataset.cs === 'save') { save(dialog.querySelector('#ccAnalytics').checked, dialog.querySelector('#ccMarketing').checked); hideBanner(); }
        else if (b.dataset.cs === 'all') { save(true, true); hideBanner(); }
        closeSettings();
      });
      dialog.addEventListener('keydown', e => {
        if (e.key === 'Escape') return closeSettings();
        if (e.key !== 'Tab') return;
        const f = [...dialog.querySelectorAll('input:not([disabled]),button,a[href]')], first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      });
    }
    const c = read() || {};
    dialog.querySelector('#ccAnalytics').checked = !!c.analytics;
    dialog.querySelector('#ccMarketing').checked = !!c.marketing;
    dialog.hidden = false;
    dialog.querySelector('#ccAnalytics').focus();
  }
  function closeSettings() { if (dialog) dialog.hidden = true; if (lastFocus && lastFocus.focus) lastFocus.focus(); }

  document.addEventListener('click', e => { const b = e.target.closest('[data-cookie-settings]'); if (b) { e.preventDefault(); openSettings(); } });
  const start = () => { const c = read(); if (c) apply(c); else showBanner(); };
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', start) : start();
})();

/* built by tools/build_zh.py */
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

  const privacy = '../privacy.html';
  let banner, dialog, lastFocus;
  function showBanner() {
    if (banner) return;
    banner = document.createElement('section');
    banner.className = 'cc-banner'; banner.setAttribute('aria-label', 'Cookie 选择');
    banner.innerHTML = `
      <p class="cc-text"><span class="cc-long"><b>您的私隐</b> 本网站只使用必要的功能。分析或行销 Cookie 须经您同意才会启用。</span><span class="cc-short">允许可选 Cookie 吗？</span> <a href="${privacy}">私隐声明（英文）</a> · <a href="${privacy}#bm" lang="ms">Notis Privasi</a></p>
      <div class="cc-btns">
        <button type="button" class="cc-btn" data-cc="all">全部接受</button>
        <button type="button" class="cc-btn" data-cc="necessary">仅限必要</button>
        <button type="button" class="cc-link" data-cc="settings">设置</button>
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
          <h2 id="ccTitle">Cookie 设置</h2>
          <p>选择本网站可以使用哪些 Cookie。您可随时在每页底部的“Cookie 设置”更改。</p>
          <label class="cc-row"><span><b>必要</b> 让网站正常运作，并记住您的选择。始终开启。</span><input type="checkbox" checked disabled></label>
          <label class="cc-row"><span><b>分析</b> 帮助我们了解访客如何使用网站。目前没有使用。</span><input type="checkbox" id="ccAnalytics"></label>
          <label class="cc-row"><span><b>行销</b> 用来了解广告效果。目前没有使用。</span><input type="checkbox" id="ccMarketing"></label>
          <div class="cc-btns">
            <button type="button" class="cc-btn" data-cs="save">保存选择</button>
            <button type="button" class="cc-btn" data-cs="all">全部接受</button>
            <button type="button" class="cc-link" data-cs="close">取消</button>
          </div>
          <p class="cc-small"><a href="${privacy}">私隐声明（英文）</a> · <a href="${privacy}#bm" lang="ms">Notis Privasi</a></p>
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

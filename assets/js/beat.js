// Tells the server this visit is still open, for the owner's live view. No IP address is stored.
(() => {
  if (/bot|crawl|spider|headless|lighthouse/i.test(navigator.userAgent)) return;
  const id = (box, k) => { try { let v = box.getItem(k); if (!v) { v = crypto.randomUUID(); box.setItem(k, v); } return v; } catch { return null; } };
  const sid = id(sessionStorage, 'fsa_sid'), vid = id(localStorage, 'fsa_vid');
  if (!sid) return;
  let src = ''; try { src = new URLSearchParams(location.search).get('utm_source') || (document.referrer && new URL(document.referrer).host !== location.host ? new URL(document.referrer).host : ''); } catch { /* odd referrer */ }
  // What the visitor did, as flags: 1 played a lesson, 2 opened the order form, 4 ordered, 8 inside the lessons
  let stage = 0, moving = false;
  // Where on the site the visitor is right now, as a short word the server understands
  const spot = () => {
    const open = s => document.querySelector(s)?.open;
    if (open('#wait')) return 'wait';
    if (open('#agree')) return 'agree';
    if (open('#checkout')) return document.querySelector('#checkout .done')?.hidden === false ? 'invoice' : 'form';
    if (!document.body.classList.contains('home')) return 'lesson' + Math.min(99, +(store.get('fsa_last') || 0) + 1);
    if (document.body.classList.contains('ai-open')) return 'chat';
    if (innerHeight + scrollY > document.documentElement.scrollHeight - 80) return 'end';
    const mid = innerHeight / 2, at = k => { const r = document.querySelector(k)?.getBoundingClientRect(); return r && r.top <= mid && r.bottom >= mid; };
    return at('#faq') ? 'faq' : at('.pay-how') ? 'how' : at('#price') ? 'price' : at('#lessons') ? 'lessons' : 'top';
  };
  const send = bye => {
    const body = JSON.stringify({ sid, vid, page: location.pathname, src, email: store.get(ACADEMY.key) || undefined, stage, spot: spot(), bye, moving: bye && moving });
    if (bye && navigator.sendBeacon) navigator.sendBeacon('api/beat', new Blob([body], { type: 'application/json' }));
    else fetch('api/beat', { method: 'POST', headers: { 'content-type': 'application/json' }, body, keepalive: true }).catch(() => {});
  };
  const mark = s => { if (!(stage & s)) { stage |= s; send(); } };
  send();
  setInterval(() => { if (document.visibilityState === 'visible') send(); }, 20000);
  addEventListener('pagehide', () => send(true));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') send(); });
  document.addEventListener('play', e => { if (e.target.id === 'v' && document.body.classList.contains('home')) mark(1); }, true);
  document.addEventListener('click', e => {
    if (e.target.closest?.('[data-checkout]')) store.get(ACADEMY.key) ? moving = true : mark(2);
    const a = e.target.closest?.('a[href]'); // going to another page of this site is not leaving
    if (a && a.host === location.host && a.target !== '_blank' && a.pathname !== location.pathname) moving = true;
  }, true);
  addEventListener('pageshow', () => { moving = false; });
  window.Beat = { mark };
})();

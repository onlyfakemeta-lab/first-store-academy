// Tells the server this visit is still open, for the owner's live view. No IP address is stored.
(() => {
  if (/bot|crawl|spider|headless|lighthouse/i.test(navigator.userAgent)) return;
  const id = (box, k) => { try { let v = box.getItem(k); if (!v) { v = crypto.randomUUID(); box.setItem(k, v); } return v; } catch { return null; } };
  const sid = id(sessionStorage, 'fsa_sid'), vid = id(localStorage, 'fsa_vid');
  if (!sid) return;
  let src = ''; try { src = new URLSearchParams(location.search).get('utm_source') || (document.referrer && new URL(document.referrer).host !== location.host ? new URL(document.referrer).host : ''); } catch { /* odd referrer */ }
  // What the visitor did, as flags: 1 played a lesson, 2 opened the order form, 4 ordered, 8 inside the lessons
  let stage = 0;
  const send = bye => {
    const body = JSON.stringify({ sid, vid, page: location.pathname, src, email: store.get(ACADEMY.key) || undefined, stage, bye });
    if (bye && navigator.sendBeacon) navigator.sendBeacon('api/beat', new Blob([body], { type: 'application/json' }));
    else fetch('api/beat', { method: 'POST', headers: { 'content-type': 'application/json' }, body, keepalive: true }).catch(() => {});
  };
  const mark = s => { if (!(stage & s)) { stage |= s; send(); } };
  send();
  setInterval(() => { if (document.visibilityState === 'visible') send(); }, 20000);
  addEventListener('pagehide', () => send(true));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') send(); });
  document.addEventListener('play', e => { if (e.target.id === 'v' && document.body.classList.contains('home')) mark(1); }, true);
  document.addEventListener('click', e => { if (e.target.closest?.('[data-checkout]')) mark(2); }, true);
  window.Beat = { mark };
})();

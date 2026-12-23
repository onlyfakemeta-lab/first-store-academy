window.ACADEMY = {
  videoBase: 'videos/',
  key: 'fsa_access',
  price: 1200,
  payUrl: '', // payment page link; the invoice's pay button stays off until this is set
};
window.mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
window.store = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* private mode */ } },
};
window.confetti = function (host = document.body) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = document.createElement('canvas'); c.className = 'confetti'; host.appendChild(c);
  const x = c.getContext('2d'), W = c.width = innerWidth, H = c.height = innerHeight;
  const colors = ['#2fd08c', '#ffd23f', '#2457e6', '#ff6b4a', '#0a1230'];
  const P = Array.from({ length: 140 }, (_, i) => ({ x: W / 2, y: H * .55, vx: (Math.random() - .5) * 16, vy: -Math.random() * 17 - 4, r: Math.random() * 6 + 4, a: Math.random() * 6, c: colors[i % 5] }));
  let n = 0;
  (function step() {
    x.clearRect(0, 0, W, H);
    for (const p of P) {
      p.vy += .42; p.vx *= .985; p.x += p.vx; p.y += p.vy; p.a += .2;
      x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.fillStyle = p.c; x.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); x.restore();
    }
    if (++n < 150) requestAnimationFrame(step); else c.remove();
  })();
};

(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Curriculum
  const path = $('#path');
  COURSE.forEach(c => {
    const li = document.createElement('li'); li.className = 'ch rv';
    li.innerHTML = `<span class="dot">${c.n}</span><details><summary><h3>${c.title}</h3><p>${c.outcome}</p><i aria-hidden="true">+</i></summary>
      <ul>${c.lessons.map(l => `<li><span>${l.title}</span><span>${mmss(l.sec)}</span></li>`).join('')}</ul></details>`;
    path.appendChild(li);
  });

  // Reveal + counters
  const count = el => {
    const to = +el.dataset.count, from = +(el.dataset.from || 0), t0 = performance.now(), dur = 1500;
    const step = t => { const k = Math.min(1, (t - t0) / dur); el.textContent = Math.round(from + (to - from) * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('on'); $$('[data-count]', e.target).forEach(count); io.unobserve(e.target);
  }), { threshold: .2 });
  $$('.rv').forEach(el => io.observe(el));

  // Scroll: header, progress, path line, dock
  const top = $('.top'), bar = $('.progress'), fill = $('.fill'), dock = $('.dock'), hero = $('.hero'), offer = $('#offer'), chs = $$('.ch');
  const onScroll = () => {
    const y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
    top.classList.toggle('solid', y > 20); bar.style.transform = `scaleX(${max ? y / max : 0})`;
    const r = path.getBoundingClientRect(), k = Math.max(0, Math.min(1, (innerHeight * .65 - r.top) / r.height));
    fill.style.transform = `scaleY(${k})`;
    chs.forEach(li => li.classList.toggle('lit', li.getBoundingClientRect().top < innerHeight * .65));
    const o = offer.getBoundingClientRect();
    dock.classList.toggle('show', y > hero.offsetHeight * .75 && !(o.top < innerHeight && o.bottom > 0));
  };
  addEventListener('scroll', onScroll, { passive: true }); addEventListener('resize', onScroll); onScroll();

  // Hero tilt follows the pointer
  const screen = $('.screen');
  if (!calm && matchMedia('(pointer: fine)').matches) hero.addEventListener('pointermove', e => {
    screen.style.setProperty('--ry', `${9 + (e.clientX / innerWidth - .5) * -14}deg`);
    screen.style.setProperty('--rx', `${4 + (e.clientY / innerHeight - .5) * -10}deg`);
  });
  if (calm) $('.screen video').removeAttribute('autoplay'), $('.screen video').pause();

  // Screenshot strip
  const strip = $('#strip');
  $$('[data-move]').forEach(b => b.addEventListener('click', () => strip.scrollBy({ left: +b.dataset.move * Math.min(innerWidth * .82, 540), behavior: 'smooth' })));
  let down = null;
  strip.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') { down = { x: e.clientX, s: strip.scrollLeft }; strip.style.scrollSnapType = 'none'; e.preventDefault(); } });
  addEventListener('pointermove', e => { if (down) strip.scrollLeft = down.s - (e.clientX - down.x); });
  addEventListener('pointerup', () => { down = null; strip.style.scrollSnapType = ''; });

  // Checkout
  const dlg = $('#checkout'), order = $('.order', dlg), form = $('form', dlg), err = $('.err', dlg), email = $('#email'), total = $('#total'), has = () => store.get(ACADEMY.key);
  const open = () => {
    if (has()) { location.href = 'learn.html'; return; }
    dlg.showModal(); order.dataset.run = '1';
    total.textContent = '1200'; total.dataset.from = '1200'; total.dataset.count = '0'; setTimeout(() => count(total), calm ? 0 : 750);
  };
  $$('[data-checkout]').forEach(b => b.addEventListener('click', open));
  if (has()) $$('[data-checkout]').forEach(b => b.textContent = 'تابع الكورس');
  $('.x', dlg).addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  if (location.hash === '#join') open();

  const fail = msg => { err.textContent = msg; email.classList.remove('shake'); void email.offsetWidth; email.classList.add('shake'); email.focus(); };
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const v = email.value.trim().toLowerCase(), btn = $('button', form);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return fail('اكتب إيميلك كاملاً، مثل name@example.com');
    err.textContent = ''; btn.disabled = true; btn.textContent = 'نؤكد طلبك…';
    try {
      const res = await fetch('api/join', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: v, website: form.website.value }) });
      if (!res.ok) throw new Error();
      store.set(ACADEMY.key, v);
      $('.pay', dlg).hidden = true; $('.done', dlg).hidden = false; $('.done a', dlg).focus();
      confetti(dlg);
      $$('[data-checkout]').forEach(b => b.textContent = 'تابع الكورس');
    } catch { btn.disabled = false; btn.textContent = 'أكمل الطلب'; fail('لم يصل طلبك. تأكد من الإنترنت وحاول مرة ثانية.'); }
  });
})();

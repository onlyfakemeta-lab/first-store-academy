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
  const dlg = $('#checkout'), order = $('.order', dlg), form = $('form', dlg), err = $('.err', dlg), name = $('#name'), email = $('#email'), total = $('#total'), has = () => store.get(ACADEMY.key);
  const open = () => {
    if (has()) { location.href = 'learn.html'; return; }
    dlg.showModal(); order.dataset.run = '1';
    total.textContent = '0'; total.dataset.count = ACADEMY.price; setTimeout(() => count(total), calm ? 0 : 450);
  };
  $$('[data-checkout]').forEach(b => b.addEventListener('click', open));
  if (has()) $$('[data-checkout]').forEach(b => b.textContent = 'تابع الكورس');
  $('.x', dlg).addEventListener('click', () => dlg.close());
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  if (location.hash === '#join') open();

  const fail = (msg, field) => { err.textContent = msg; field.classList.remove('shake'); void field.offsetWidth; field.classList.add('shake'); field.focus(); };
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const n = name.value.trim().replace(/\s+/g, ' '), v = email.value.trim().toLowerCase(), btn = $('button', form);
    if (n.length < 2) return fail('اكتب اسمك كما تريده على الفاتورة', name);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return fail('اكتب إيميلك كاملاً، مثل name@example.com', email);
    err.textContent = ''; btn.disabled = true; btn.textContent = 'نؤكد طلبك…';
    try {
      const res = await fetch('api/join', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: n, email: v, website: form.website.value }) });
      const order = await res.json();
      if (!res.ok || !order.no) throw new Error();
      const invoice = { no: order.no, date: order.date, name: n, email: v };
      store.set(ACADEMY.key, v);
      Invoice.save(invoice);
      $('.pay', dlg).hidden = true; $('#co-title').textContent = 'فاتورتك';
      const out = $('.done', dlg); out.hidden = false;
      Invoice.render(out, invoice, { print: true, next: true, done: () => confetti(dlg) });
      dlg.scrollTo(0, 0);
      $$('[data-checkout]').forEach(b => b.textContent = 'تابع الكورس');
    } catch { btn.disabled = false; btn.textContent = 'أكمل الطلب'; fail('لم يصل طلبك. تأكد من الإنترنت وحاول مرة ثانية.', btn); }
  });
})();

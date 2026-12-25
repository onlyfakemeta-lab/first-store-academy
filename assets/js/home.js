(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const count = el => {
    const to = +el.dataset.count, t0 = performance.now();
    const step = t => { const k = Math.min(1, (t - t0) / 1200); el.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };

  // Open lessons: the whole video, no sign-up
  const FREE = [['L07', 'أطول درس: خطوة خطوة من الاسم حتى النشر'], ['L01', 'أول درس في الكورس'], ['L14', 'مثال على الدروس القصيرة']];
  const lessons = COURSE.flatMap(c => c.lessons), v = $('#v'), free = $('#free');
  FREE.forEach(([id, note]) => {
    const l = lessons.find(x => x.id === id);
    free.insertAdjacentHTML('beforeend', `<button type="button" data-free="${id}" aria-pressed="false"><svg viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="13" fill="none" stroke="currentColor" stroke-width="2"/><path d="m11.500 9 8 5-8 5Z" fill="currentColor"/></svg><span>${l.title}<small>${note}</small></span><time>${mmss(l.sec)}</time></button>`);
  });
  const watch = (id, play = true) => {
    $$('button', free).forEach(b => b.setAttribute('aria-pressed', b.dataset.free === id));
    if (v.dataset.id !== id) { v.dataset.id = id; v.poster = `assets/img/posters/${id}.jpg`; v.src = `${ACADEMY.videoBase}${id}.mp4`; }
    if (!play) return;
    const r = v.getBoundingClientRect();
    if (r.top < 60 || r.bottom > innerHeight) scrollTo({ top: scrollY + r.top - 84, behavior: calm ? 'auto' : 'smooth' });
    v.play().catch(() => {});
  };
  window.watchFree = watch;
  watch('L07', false);
  $('#play').addEventListener('click', () => watch(v.dataset.id));
  document.addEventListener('click', e => { const b = e.target.closest('[data-free]'); if (b) watch(b.dataset.free); });
  v.addEventListener('timeupdate', () => { if (v.duration) $(`[data-free="${v.dataset.id}"]`, free).style.setProperty('--at', v.currentTime / v.duration); });

  // Contents, with a real recording that follows the chapter being read
  const CLIPS = ['L03', 'L05', 'L07', 'L12', 'L14', 'L17', 'L20', 'L23', 'L27', 'L29'];
  const toc = $('#toc'), peek = $('#peek'), cap = $('#peek-cap');
  COURSE.forEach(c => {
    toc.insertAdjacentHTML('beforeend', `<li data-ch="${c.n}"><div><h3>${c.n}. ${c.title}</h3><p>${c.outcome}</p></div><ul>${c.lessons.map(l => {
      const open = FREE.some(f => f[0] === l.id);
      return `<li><span>${l.n}</span>${open ? `<button type="button" data-free="${l.id}">${l.title} (شاهده الآن)</button>` : `<span>${l.title}</span>`}<time>${mmss(l.sec)}</time></li>`;
    }).join('')}</ul></li>`);
  });
  const chapters = $$('#toc > li');
  let near = false, now = 0;
  const showClip = n => {
    if (n === now) return;
    now = n;
    chapters.forEach(li => li.classList.toggle('now', +li.dataset.ch === n));
    const l = lessons.find(x => x.id === CLIPS[n - 1]);
    peek.poster = `assets/img/clips/c${n}.jpg`; peek.src = `assets/img/clips/c${n}.mp4`;
    peek.classList.remove('in'); void peek.offsetWidth; peek.classList.add('in');
    peek.setAttribute('aria-label', `لقطة من درس ${l.title}`);
    cap.textContent = `لقطة من الدرس ${l.n}: ${l.title}`;
    if (near && !calm) peek.play().catch(() => {});
  };
  const follow = () => {
    const line = innerWidth < 980 ? $('.peek').getBoundingClientRect().bottom + 60 : innerHeight * .45;
    const at = chapters.filter(li => li.getBoundingClientRect().top < line).pop() || chapters[0];
    showClip(+at.dataset.ch);
  };
  new IntersectionObserver(([e]) => {
    near = e.isIntersecting;
    if (near) { follow(); if (!calm) peek.play().catch(() => {}); } else peek.pause();
  }, { rootMargin: '200px' }).observe(toc);
  addEventListener('scroll', () => { if (near) follow(); }, { passive: true });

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

  // Promo code: checked with the server, then shown in the order summary
  const code = $('#code'), note = $('.code-note', dlg), offRow = $('.row.off', dlg);
  let promo = null;
  const showPrice = () => {
    offRow.hidden = !promo;
    if (promo) { $('.off-code', dlg).textContent = promo.code; $('.off-sum', dlg).textContent = ACADEMY.price - promo.price; }
    total.textContent = promo ? promo.price : ACADEMY.price;
  };
  const apply = async () => {
    const c = code.value.trim().toUpperCase();
    promo = null; note.className = 'code-note'; note.textContent = '';
    if (!c) { showPrice(); return true; }
    try {
      const res = await fetch('api/promo', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code: c }) });
      if (res.status === 404) { note.textContent = 'هذا الكود غير صحيح أو انتهى.'; note.classList.add('bad'); showPrice(); return false; }
      const out = await res.json();
      if (!res.ok) throw new Error();
      promo = out; note.textContent = `تم تطبيق الكود: السعر ${out.price} ليرة`; showPrice(); return true;
    } catch { note.textContent = 'لم نتحقق من الكود. حاول مرة ثانية.'; note.classList.add('bad'); showPrice(); return false; }
  };
  $('#apply').addEventListener('click', apply);
  code.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); apply(); } });

  const fail = (msg, field) => { err.textContent = msg; field.classList.remove('shake'); void field.offsetWidth; field.classList.add('shake'); field.focus(); };
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const n = name.value.trim().replace(/\s+/g, ' '), v = email.value.trim().toLowerCase(), btn = $('button[type=submit]', form);
    if (n.length < 2) return fail('اكتب اسمك كما تريده على الفاتورة', name);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return fail('اكتب إيميلك كاملاً، مثل name@example.com', email);
    if (code.value.trim() && code.value.trim().toUpperCase() !== promo?.code && !(await apply())) return code.focus();
    err.textContent = ''; btn.disabled = true; btn.textContent = 'نؤكد طلبك…';
    try {
      const res = await fetch('api/join', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: n, email: v, code: promo?.code, website: form.website.value }) });
      const order = await res.json();
      if (!res.ok || !order.no) throw new Error();
      const invoice = { no: order.no, date: order.date, name: n, email: v, price: order.price, code: order.code };
      store.set(ACADEMY.key, v);
      Invoice.save(invoice); window.Beat?.mark(3);
      $('.pay', dlg).hidden = true; $('#co-title').textContent = 'فاتورتك';
      const out = $('.done', dlg); out.hidden = false;
      Invoice.render(out, invoice, { print: true, next: true, done: () => confetti(dlg) });
      dlg.scrollTo(0, 0);
      $$('[data-checkout]').forEach(b => b.textContent = 'تابع الكورس');
    } catch { btn.disabled = false; btn.textContent = 'أكمل الطلب'; fail('لم يصل طلبك. تأكد من الإنترنت وحاول مرة ثانية.', btn); }
  });
})();

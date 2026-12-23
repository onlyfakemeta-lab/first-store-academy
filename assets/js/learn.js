(() => {
  const all = COURSE.flatMap(c => c.lessons.map(l => ({ ...l, ch: c })));
  const $ = s => document.querySelector(s), v = $('#v'), list = $('#list'), err = $('.player .err');
  const seen = new Set(JSON.parse(store.get('fsa_seen') || '[]'));
  let i = Math.min(all.length - 1, Math.max(0, +(store.get('fsa_last') || 0)));

  COURSE.forEach(c => {
    const g = document.createElement('li'); g.className = 'group';
    g.innerHTML = `<h2>الفصل ${c.n}: ${c.title}</h2><ol>${c.lessons.map(l => `<li><button class="item" data-i="${l.n - 1}"><span class="n">${l.n}</span><span class="t">${l.title}</span><span class="d">${mmss(l.sec)}</span></button></li>`).join('')}</ol>`;
    list.appendChild(g);
  });
  const items = [...list.querySelectorAll('.item')];

  const paint = () => {
    items.forEach((b, k) => { b.classList.toggle('seen', seen.has(all[k].id)); k === i ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'); });
    const p = Math.round(seen.size / all.length * 100);
    $('.ring .v').style.strokeDashoffset = 100 - p;
    $('.ring span').textContent = p + '%';
    $('.ring').setAttribute('aria-label', `أنهيت ${seen.size} من ${all.length} درساً`);
  };

  const show = (k, play) => {
    i = k; store.set('fsa_last', k);
    const l = all[k]; err.hidden = true;
    v.poster = `assets/img/posters/${l.id}.jpg`; v.src = ACADEMY.videoBase + l.id + '.mp4';
    $('.crumb').textContent = `الفصل ${l.ch.n} · الدرس ${l.n} من ${all.length}`;
    $('.meta h1').textContent = l.title;
    $('#prev').disabled = k === 0; $('#next').disabled = k === all.length - 1;
    [$('.video'), $('.meta')].forEach(el => { el.classList.remove('swap'); void el.offsetWidth; el.classList.add('swap'); });
    paint();
    if (play) v.play().catch(() => {});
    items[k].scrollIntoView({ block: 'nearest' });
    if (play && innerWidth < 980) scrollTo({ top: 0, behavior: 'smooth' });
  };

  const finish = () => {
    const before = seen.size; seen.add(all[i].id); store.set('fsa_seen', JSON.stringify([...seen])); paint();
    if (before < all.length && seen.size === all.length) confetti();
  };
  v.addEventListener('timeupdate', () => { if (v.duration && v.currentTime / v.duration > .92 && !seen.has(all[i].id)) finish(); });
  v.addEventListener('ended', () => { if ($('#auto').checked && i < all.length - 1) show(i + 1, true); });
  v.addEventListener('error', () => { err.textContent = 'لم يتحمّل الفيديو. تأكد من الإنترنت ثم أعد تحميل الصفحة.'; err.hidden = false; });
  list.addEventListener('click', e => { const b = e.target.closest('.item'); if (b) show(+b.dataset.i, true); });
  $('#prev').addEventListener('click', () => show(i - 1, true));
  $('#next').addEventListener('click', () => show(i + 1, true));
  const invoice = Invoice.load(), dlg = $('#invoice');
  if (invoice) {
    $('#my-invoice').hidden = false;
    $('#my-invoice').addEventListener('click', () => { v.pause(); dlg.showModal(); Invoice.render(dlg.querySelector('.body'), invoice); });
    dlg.querySelector('.x').addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
  }

  show(i, false);
  scrollTo(0, 0);
})();

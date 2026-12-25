// The lessons stay closed until the order is paid and the acknowledgement is signed.
(() => {
  const KEY = 'fsa_signed', TERMS = 'v1';
  const main = document.querySelector('main'), email = store.get(ACADEMY.key);
  let invoice = {}; try { invoice = JSON.parse(store.get('fsa_invoice') || '{}') || {}; } catch { /* no invoice on this device */ }
  const known = invoice.name || '';
  main.hidden = true;

  const open = () => {
    main.hidden = false; window.Beat?.mark(8);
    ['assets/js/learn.js', 'assets/js/chat.js'].forEach(src => { const s = document.createElement('script'); s.src = src; s.async = false; document.body.appendChild(s); });
  };

  // Waiting screen: shown while the payment is not confirmed, or the check itself failed
  const wait = document.createElement('dialog'); wait.id = 'wait'; wait.setAttribute('aria-labelledby', 'w-title');
  wait.innerHTML = `<div class="sheet">
    <header><h3 id="w-title"></h3></header>
    <p class="w-text"></p>
    <p class="w-mail" hidden>ادفع بنفس هذا الإيميل حتى نعرف أن الدفعة لك:<bdi></bdi></p>
    <a class="btn pay" target="_blank" rel="noopener" hidden></a>
    <button type="button" class="btn alt again">تحقّق من جديد</button>
    <p class="w-note" role="status"></p>
    <a class="back" href="./">رجوع إلى الصفحة الرئيسية</a>
  </div>`;
  document.body.appendChild(wait);
  wait.addEventListener('cancel', e => e.preventDefault());
  const w = s => wait.querySelector(s);
  const hold = (paidKnown, price) => {
    w('#w-title').textContent = paidKnown ? 'دروسك تفتح بعد تأكيد الدفع' : 'لم نستطع التحقق من طلبك';
    w('.w-text').textContent = paidKnown
      ? 'لم يصلنا تأكيد دفعتك بعد. ادفع من الزر، وبعد أن نتأكد من وصول المبلغ تفتح الدروس هنا. التأكيد يدوي وقد يأخذ بعض الوقت.'
      : 'تأكد من الإنترنت ثم حاول مرة ثانية.';
    const link = paidKnown && ACADEMY.payUrls[price ?? ACADEMY.price], pay = w('.pay');
    pay.hidden = !link; if (link) { pay.href = link; pay.textContent = `ادفع ${price ?? ACADEMY.price} ليرة`; }
    w('.w-mail').hidden = !paidKnown; w('.w-mail bdi').textContent = email;
    w('.again').textContent = paidKnown ? 'دفعت، تحقّق الآن' : 'حاول مرة ثانية';
    if (!wait.open) wait.showModal();
  };

  async function check(asked) {
    const note = w('.w-note'), again = w('.again');
    again.disabled = true; note.textContent = asked ? 'نتحقق…' : '';
    let out;
    try {
      const res = await fetch('api/access', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email }) });
      if (res.status === 401) { store.del?.(ACADEMY.key); return location.replace('./#join'); }
      out = await res.json();
      if (!res.ok || !out.ok) throw new Error();
    } catch { again.disabled = false; note.textContent = ''; return hold(false); }
    again.disabled = false;
    if (!out.paid) { hold(true, out.price); note.textContent = asked ? 'لم يتأكد الدفع بعد. إن دفعت للتو، جرّب بعد قليل.' : ''; return; }
    if (wait.open) wait.close();
    if (invoice.no && !invoice.paid) { invoice.paid = true; store.set('fsa_invoice', JSON.stringify(invoice)); }
    if (out.signed) store.set(KEY, '1');
    store.get(KEY) ? open() : agree();
  }
  w('.again').addEventListener('click', () => check(true));

  function agree() {
    const dlg = document.createElement('dialog'); dlg.id = 'agree'; dlg.setAttribute('aria-labelledby', 'ag-title');
    dlg.innerHTML = `<form class="sheet" novalidate>
      <header><h3 id="ag-title">وقّع الإقرار لتفتح الدروس</h3></header>
      <article class="paper deed">
        <h4>إقرار</h4>
        <label for="ag-name">أنا الموقّع أدناه</label>
        <input class="field name" id="ag-name" maxlength="60" autocomplete="name" placeholder="اكتب اسمك الكامل">
        <p>أقرّ بما يلي:</p>
        <ol>
          <li>هذا الكورس تعليمي فقط: يشرح كيف أبني متجراً على <bdi>Shopify</bdi> وأديره.</li>
          <li>أكاديمية المتجر الأول لا تضمن لي أي ربح أو مبيعات، ولا حتى دولاراً واحداً أو ليرة واحدة.</li>
          <li>نتيجتي تعتمد عليّ: على منتجي وجهدي وتسويقي.</li>
          <li>الأكاديمية غير مسؤولة عن أي مبالغ أدفعها لشركة <bdi>Shopify</bdi> أو للإعلانات أو لأي جهة أخرى.</li>
        </ol>
        <div class="pad-head"><span>التوقيع</span><button type="button" class="redo">امسح وأعد</button></div>
        <canvas class="pad" width="640" height="220" role="img" aria-label="مربع التوقيع: ارسم توقيعك بإصبعك أو بالماوس"></canvas>
        <p class="pad-hint">ارسم توقيعك داخل المربع</p>
        <p class="deed-date"></p>
      </article>
      <p class="err" role="alert"></p>
      <button class="btn" type="submit">أوقّع وأفتح الدروس</button>
      <a class="back" href="./">رجوع إلى الصفحة الرئيسية</a>
    </form>`;
    document.body.appendChild(dlg);
    const $ = s => dlg.querySelector(s), name = $('#ag-name'), pad = $('.pad'), err = $('.err'), btn = $('.btn'), x = pad.getContext('2d');
    name.value = known;
    $('.deed-date').textContent = new Intl.DateTimeFormat('ar-u-nu-latn', { dateStyle: 'long' }).format(new Date());
    dlg.addEventListener('cancel', e => e.preventDefault()); // Escape must not skip the signature
    dlg.showModal();

    // Signature pad
    let drawing = false, ink = 0, last;
    x.lineWidth = 3.2; x.lineCap = x.lineJoin = 'round'; x.strokeStyle = '#14211b';
    const at = e => { const r = pad.getBoundingClientRect(); return [(e.clientX - r.left) * pad.width / r.width, (e.clientY - r.top) * pad.height / r.height]; };
    pad.addEventListener('pointerdown', e => { drawing = true; last = at(e); pad.setPointerCapture(e.pointerId); x.beginPath(); x.arc(...last, 1.6, 0, 7); x.fill(); e.preventDefault(); });
    pad.addEventListener('pointermove', e => {
      if (!drawing) return;
      const p = at(e); x.beginPath(); x.moveTo(...last); x.lineTo(...p); x.stroke();
      ink += Math.hypot(p[0] - last[0], p[1] - last[1]); last = p;
      if (ink > 60) dlg.classList.add('inked');
    });
    const up = () => { drawing = false; };
    pad.addEventListener('pointerup', up); pad.addEventListener('pointercancel', up);
    $('.redo').addEventListener('click', () => { x.clearRect(0, 0, pad.width, pad.height); ink = 0; dlg.classList.remove('inked'); });

    dlg.querySelector('form').addEventListener('submit', async e => {
      e.preventDefault();
      const n = name.value.trim().replace(/\s+/g, ' ');
      if (n.length < 2) { err.textContent = 'اكتب اسمك الكامل أعلى الإقرار.'; return name.focus(); }
      if (ink < 120) { err.textContent = 'ارسم توقيعك داخل المربع.'; return pad.scrollIntoView({ block: 'center' }); }
      err.textContent = ''; btn.disabled = true; btn.textContent = 'نحفظ توقيعك…';
      try {
        const res = await fetch('api/sign', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, name: n, signature: pad.toDataURL('image/png'), terms: TERMS }) });
        if (res.status === 401) return location.replace('./#join');
        const out = await res.json();
        if (!res.ok || !out.ok) throw new Error();
        store.set(KEY, out.at);
        dlg.classList.add('signed'); btn.textContent = 'تم التوقيع';
        setTimeout(() => { dlg.close(); dlg.remove(); open(); }, 1100);
      } catch { btn.disabled = false; btn.textContent = 'أوقّع وأفتح الدروس'; err.textContent = 'لم يُحفظ توقيعك. تأكد من الإنترنت وحاول مرة ثانية.'; }
    });
  }

  check(false);
})();

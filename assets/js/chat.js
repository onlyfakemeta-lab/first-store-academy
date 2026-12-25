(() => {
  const chat = crypto.randomUUID?.() || '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16));
  const onLearn = !document.body.classList.contains('home');
  const guest = !onLearn && !store.get(ACADEMY.key); // a visitor asking before buying
  const ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-8 8H4l2-3a8 8 0 1 1 15-5Z"/><path d="M9 11h6M9 14h4"/></svg>';

  document.body.insertAdjacentHTML('beforeend', `
    <button type="button" class="ai-fab" aria-expanded="false" aria-controls="ai">${ICON}<span>${guest ? 'اسأل عن الكورس' : 'اسأل المساعد'}</span></button>
    <section class="ai" id="ai" role="dialog" aria-label="مساعد المتجر" hidden>
      <header><div><b>${guest ? 'مرشد الكورس' : 'مساعد المتجر'}</b><small>${guest ? 'مساعد ذكي، وقد يخطئ' : 'يجيب عن أسئلة <bdi>Shopify</bdi> فقط'}</small></div><button type="button" class="ai-x" aria-label="إغلاق المساعد">×</button></header>
      <div class="ai-log" role="log" aria-live="polite">
        ${guest ? '' : `<div class="ai-msg bot"><p>أهلاً! اسألني عن متجرك: المنتجات، الدفع، الشحن، الثيم أو أي درس من الكورس.</p></div>`}
        <div class="ai-ideas" ${guest ? 'hidden' : ''}><button type="button">كيف أضيف منتجاً؟</button><button type="button">كيف أربط دومين؟</button><button type="button">كيف أعمل كود خصم؟</button></div>
      </div>
      <div class="ai-join" hidden><p>المساعد متاح لطلاب الكورس.</p><button type="button" class="btn">احصل على الكورس</button></div>
      <p class="ai-note" role="status" hidden><span></span><button type="button" class="ai-hush" hidden>أوقف الصوت</button></p>
      <form class="ai-form"><button type="button" class="ai-mic" aria-label="تكلّم بسؤالك" hidden><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg></button><textarea rows="1" maxlength="600" placeholder="${guest ? 'اكتب سؤالك عن الكورس' : 'اكتب سؤالك عن Shopify'}" aria-label="سؤالك"></textarea><button type="submit" aria-label="إرسال">←</button></form>
    </section>`);

  const fab = document.querySelector('.ai-fab'), box = document.querySelector('.ai'), log = box.querySelector('.ai-log');
  const form = box.querySelector('form'), input = form.querySelector('textarea'), send = form.querySelector('button[type=submit]'), join = box.querySelector('.ai-join'), ideas = box.querySelector('.ai-ideas');
  let busy = false;

  const gate = locked => { join.hidden = !locked; form.hidden = locked; ideas.hidden = guest || locked || log.querySelector('.me') !== null; };
  const open = () => {
    box.hidden = false; fab.setAttribute('aria-expanded', 'true'); document.body.classList.add('ai-open'); fit();
    gate(!guest && !store.get(ACADEMY.key));
    document.dispatchEvent(new Event('ai:open'));
    if (!form.hidden && matchMedia('(pointer: fine)').matches) input.focus(); else box.querySelector('.ai-x').focus();
  };
  const close = () => { quiet(); if (rec) rec.stop(); box.hidden = true; fab.setAttribute('aria-expanded', 'false'); document.body.classList.remove('ai-open'); fab.focus(); document.dispatchEvent(new Event('ai:close')); };

  // Keep the panel above the on-screen keyboard on phones.
  const fit = () => { const v = window.visualViewport; if (v) { box.style.setProperty('--vh', `${v.height}px`); box.style.setProperty('--vt', `${v.offsetTop}px`); } };
  window.visualViewport?.addEventListener('resize', fit);
  window.visualViewport?.addEventListener('scroll', fit);

  fab.addEventListener('click', () => box.hidden ? open() : close());
  box.querySelector('.ai-x').addEventListener('click', close);
  box.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  join.querySelector('button').addEventListener('click', () => { close(); document.querySelector('[data-checkout]')?.click() ?? location.assign('./#join'); });

  // Text only (never HTML). English runs are isolated so they do not reorder the Arabic around them.
  const paint = (el, text) => {
    el.textContent = '';
    for (const line of text.split(/\n+/).filter(Boolean)) {
      const p = document.createElement('p');
      line.split(/([A-Za-z][A-Za-z0-9 .,'’&>\/+_:-]*[A-Za-z0-9]|[A-Za-z])/).forEach((part, k) => {
        if (!part) return;
        if (k % 2) { const b = document.createElement('bdi'); b.dir = 'ltr'; b.textContent = part; p.appendChild(b); }
        else p.appendChild(document.createTextNode(part));
      });
      el.appendChild(p);
    }
  };
  const bubble = (who, text) => {
    const el = document.createElement('div'); el.className = `ai-msg ${who}`; paint(el, text);
    log.appendChild(el); log.scrollTop = log.scrollHeight; return el;
  };

  const ask = async (question, spoken) => {
    if (busy || !question) return;
    quiet();
    busy = true; send.disabled = true; ideas.hidden = true; input.value = ''; grow();
    document.dispatchEvent(new Event('ai:ask'));
    bubble('me', question);
    const el = bubble('bot', ''); el.classList.add('wait'); el.innerHTML = '<i></i><i></i><i></i>';
    const say = text => { el.classList.remove('wait'); paint(el, text); };
    try {
      const lesson = onLearn ? +(store.get('fsa_last') || 0) + 1 : undefined;
      const res = await fetch('api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(guest ? { guest: true, chat, message: question } : { email: store.get(ACADEMY.key), chat, message: question, lesson }) });
      if (res.status === 401) { el.remove(); gate(true); return; }
      if (res.status === 429) return say('وصلت إلى حد الأسئلة لهذا الوقت. ارجع لاحقاً.');
      if (!res.ok) return say('المساعد غير متاح الآن. جرّب بعد قليل.');
      const reader = res.body.getReader(), decoder = new TextDecoder();
      let text = '';
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        text += decoder.decode(value, { stream: true });
        const stick = log.scrollHeight - log.scrollTop - log.clientHeight < 60;
        say(text);
        if (stick) log.scrollTop = log.scrollHeight;
      }
      if (spoken && text) speak();
    } catch { say('انقطع الاتصال قبل أن يكتمل الجواب. أرسل سؤالك مرة ثانية.'); }
    finally { busy = false; send.disabled = false; }
  };

  // Voice: speak the question, hear the answer in the narrator's voice
  const mic = form.querySelector('.ai-mic'), noteEl = box.querySelector('.ai-note'), hush = box.querySelector('.ai-hush'), voice = new Audio();
  const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=';
  let rec = null, limit;
  const note = (text, talking = false) => { noteEl.firstChild.textContent = text; hush.hidden = !talking; noteEl.hidden = !text && !talking; };
  function quiet() { voice.pause(); if (!hush.hidden) note(''); }
  hush.addEventListener('click', quiet);
  voice.addEventListener('ended', () => note(''));
  const speak = async () => {
    note('نجهّز الصوت…');
    try {
      const res = await fetch('api/speak', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chat }) });
      if (!res.ok) return note('');
      voice.src = URL.createObjectURL(await res.blob());
      await voice.play(); note('المساعد يتكلّم', true);
    } catch { note(''); }
  };
  if (navigator.mediaDevices?.getUserMedia && window.MediaRecorder) mic.hidden = false;
  mic.addEventListener('click', async () => {
    if (rec) return rec.stop();
    if (busy) return;
    quiet(); voice.src = SILENT; voice.play().catch(() => {}); // unlock sound on phones while we still hold the tap
    document.querySelectorAll('video').forEach(v => v.pause()); document.dispatchEvent(new Event('ai:ask'));
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); }
    catch { return note('اسمح للموقع باستخدام الميكروفون من إعدادات المتصفح، أو اكتب سؤالك.'); }
    const parts = [], r = rec = new MediaRecorder(stream);
    r.ondataavailable = e => { if (e.data.size) parts.push(e.data); };
    r.onstop = async () => {
      clearTimeout(limit); stream.getTracks().forEach(t => t.stop()); rec = null; mic.classList.remove('on'); mic.setAttribute('aria-label', 'تكلّم بسؤالك');
      const type = (r.mimeType || 'audio/webm').split(';')[0], blob = new Blob(parts, { type });
      if (box.hidden) return;
      if (blob.size < 2000) return note('لم نسمع شيئاً. اضغط الميكروفون وتكلّم.');
      mic.disabled = true; note('نسمع سؤالك…');
      try {
        const res = await fetch('api/listen', { method: 'POST', headers: { 'content-type': 'application/octet-stream', 'x-audio-type': type }, body: blob });
        if (res.status === 429) return note('وصلت إلى حد الأسئلة الصوتية لهذا الوقت. اكتب سؤالك.');
        const out = await res.json().catch(() => ({}));
        if (!res.ok || !out.text) return note('لم نفهم التسجيل. جرّب مرة ثانية أو اكتب سؤالك.');
        note(''); ask(out.text, true);
      } catch { note('انقطع الاتصال. جرّب مرة ثانية.'); }
      finally { mic.disabled = false; }
    };
    r.start(); mic.classList.add('on'); mic.setAttribute('aria-label', 'أوقف التسجيل وأرسل');
    note('نسجّل… اضغط الميكروفون مرة ثانية لترسل سؤالك.');
    limit = setTimeout(() => rec?.stop(), 30000);
  });

  const grow = () => { input.style.height = 'auto'; input.style.height = Math.min(120, input.scrollHeight) + 'px'; };
  input.addEventListener('input', grow);
  input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(pointer: fine)').matches) { e.preventDefault(); form.requestSubmit(); } });
  form.addEventListener('submit', e => { e.preventDefault(); ask(input.value.trim()); });
  ideas.addEventListener('click', e => { const b = e.target.closest('button'); if (b) ask(b.textContent); });

  if (guest) window.Assistant = { fab, box, log, open, close, bubble };
})();

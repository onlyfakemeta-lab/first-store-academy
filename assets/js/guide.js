// Visitor guide: three spoken questions, then an honest answer about whether the course fits.
(() => {
  const A = window.Assistant;
  if (!A) return;
  // Each key is also the name of its recording in assets/audio/guide.
  const SAY = {
    hello: 'أهلاً بك. أنا المساعد الذكي للكورس. سأسألك ثلاثة أسئلة قصيرة، ثم أقول لك بصراحة إن كان الكورس يناسبك.',
    q1: 'أول سؤال: هل عندك متجر على شوبيفاي؟',
    q1a: 'ممتاز، هذا الكورس مصمم لمن يبدأ من الصفر.',
    q1b: 'جيد، قطعت أول خطوة. ستكمل من لوحة التحكم والإعدادات.',
    q1c: 'بصراحة، إن كان متجرك يبيع، فأغلب الدروس ستكون معروفة لك.',
    q2: 'ماذا تريد أن تبيع؟',
    q2a: 'جميل. درس إضافة أول منتج مفتوح لك الآن، من الاسم حتى النشر.',
    q2b: 'عندنا درس قصير يشرح فكرة الدروبشيبينغ، لكن الكورس ليس متخصصاً فيه.',
    q2c: 'لا مشكلة. تتعلم الخطوات الآن، وتختار المنتج عندما تكون جاهزاً.',
    q3: 'آخر سؤال: ما أكثر شيء تفكر فيه قبل الشراء؟',
    q3a: 'أفهمك. كل درس يعرض الشاشة الحقيقية ومكان كل زر، وإن علقت تسأل المساعد.',
    q3b: 'معك حق. لذلك فتحنا لك ثلاثة دروس كاملة بدون تسجيل. شاهدها أولاً، ولا تشترِ إلا إذا أعجبتك.',
    q3c: 'الكورس كله حوالي سبع وثلاثين دقيقة، وأغلب الدروس دقيقة أو أقل.',
    yes: 'رأيي أن الكورس يناسبك. شاهد درساً مفتوحاً الآن، أو اكتب لي أي سؤال.',
    no: 'رأيي ألا تشتري الآن. شاهد الدروس المفتوحة، وإن وجدت فيها جديداً فالقرار لك.',
  };
  const ASK = [
    ['q1', ['لا، أبدأ من الصفر', 'سجّلت ولم أكمل', 'نعم، ومتجري يبيع']],
    ['q2', ['منتجات عندي', 'دروبشيبينغ', 'لم أقرر بعد']],
    ['q3', ['أخاف أن يكون صعباً', 'أخاف أن أدفع بلا فائدة', 'وقتي قليل']],
  ];
  const { fab, box, log } = A, audio = new Audio();
  let run = 0, muted = false, began = false;

  const mute = document.createElement('button');
  mute.type = 'button'; mute.className = 'g-mute';
  mute.innerHTML = '<span class="bars" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span></span>';
  box.querySelector('.ai-x').before(mute);
  const label = () => { mute.lastChild.textContent = muted ? 'شغّل الصوت' : 'أوقف الصوت'; };
  label();
  const hush = () => { audio.pause(); box.classList.remove('talking'); };
  mute.addEventListener('click', () => { muted = !muted; label(); if (muted) audio.dispatchEvent(new Event('ended')); });

  // Shows the line and speaks it; resolves when the recording ends, or after a short pause without sound.
  const say = key => new Promise(done => {
    A.bubble('bot', SAY[key].replace('شوبيفاي', 'Shopify'));
    const finish = () => { hush(); audio.onended = audio.onerror = null; done(); };
    if (muted) return setTimeout(finish, 650);
    audio.onended = audio.onerror = finish;
    audio.src = `assets/audio/guide/${key}.mp3`;
    audio.play().then(() => box.classList.add('talking')).catch(e => { if (e.name !== 'AbortError') setTimeout(finish, 650); });
  });
  const pick = (choices, main) => new Promise(done => {
    const el = document.createElement('div'); el.className = 'g-pick';
    choices.forEach((text, k) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = text;
      if (main && !k) b.className = 'main';
      b.addEventListener('click', () => { if (!main) { el.remove(); A.bubble('me', text); } done(k); });
      el.appendChild(b);
    });
    log.appendChild(el); log.scrollTop = log.scrollHeight;
  });

  const start = async () => {
    began = true;
    const me = ++run, gone = () => me !== run;
    document.querySelectorAll('video').forEach(v => { if (!v.muted) v.pause(); });
    await say('hello'); if (gone()) return;
    let fits = true;
    for (const [q, choices] of ASK) {
      const asked = say(q), k = await pick(choices); // the answer can come before the question is finished
      if (gone()) return;
      hush(); void asked;
      if (q === 'q1' && k === 2) fits = false;
      await say(q + 'abc'[k]); if (gone()) return;
    }
    say(fits ? 'yes' : 'no');
    const k = await pick(fits ? ['شاهد درساً مفتوحاً', 'اشترِ الكورس'] : ['شاهد الدروس المفتوحة'], true);
    hush(); A.close();
    if (k === 0) watchFree('L07'); else document.querySelector('[data-checkout]').click();
  };
  const stop = () => { run++; hush(); log.querySelectorAll('.g-pick').forEach(el => el.remove()); };

  document.addEventListener('ai:open', () => { hello?.remove(); hello = null; if (!began) start(); });
  document.addEventListener('ai:close', () => { if (log.querySelector('.g-pick') || !audio.paused) { stop(); if (!log.querySelector('.me')) { log.querySelectorAll('.ai-msg').forEach(m => m.remove()); began = false; } } });
  document.addEventListener('ai:ask', stop);
  document.addEventListener('play', e => { if (e.target.tagName === 'VIDEO' && !e.target.muted) hush(); }, true);

  // Browsers block sound before a tap, so the visitor is invited first.
  let hello = null;
  const KEY = 'fsa_guide';
  if (!store.get(KEY) && location.hash !== '#join') setTimeout(function invite() {
    if (!box.hidden || began) return;
    const busy = document.querySelector('dialog[open]') || [...document.querySelectorAll('video')].some(v => !v.muted && !v.paused);
    if (busy) return setTimeout(invite, 8000);
    store.set(KEY, '1');
    hello = document.createElement('section'); hello.className = 'g-hello'; hello.setAttribute('aria-label', 'مرشد الكورس');
    hello.innerHTML = '<b><span class="bars" aria-hidden="true"><i></i><i></i><i></i><i></i></span>هل يناسبك الكورس؟</b><p>ثلاثة أسئلة قصيرة بالصوت، وأقول لك بصراحة.</p><div><button type="button" class="btn">ابدأ مع الصوت</button><button type="button" class="later">لا، شكراً</button></div>';
    document.body.appendChild(hello);
    hello.querySelector('.btn').addEventListener('click', A.open);
    hello.querySelector('.later').addEventListener('click', () => { hello.remove(); hello = null; });
  }, 3500);
})();

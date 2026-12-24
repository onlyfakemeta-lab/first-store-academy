(() => {
  const KEY = 'fsa_invoice', ITEM = 'كورس Shopify الكامل', ITEM_SUB = '30 درساً + المساعد الذكي';
  const money = v => `${v} ليرة`, due = d => d.price ?? ACADEMY.price, cut = d => ACADEMY.price - due(d);
  const number = d => 'FSA-' + String(d.no).padStart(5, '0');
  const day = d => new Intl.DateTimeFormat('ar-u-nu-latn', { year: 'numeric', month: 'long', day: 'numeric' }).format(new Date(d.date));

  const load = () => { try { const d = JSON.parse(store.get(KEY)); return d && d.no ? d : null; } catch { return null; } };

  // Draws the invoice to a picture, so it can be kept in the phone's gallery or files.
  async function picture(d) {
    await Promise.all(['700 40px Plex', '400 24px Plex', '600 24px Plex'].flatMap(f => [document.fonts.load(f, 'فاتورة'), document.fonts.load(f, 'FSA 1200')]));
    const c = document.createElement('canvas'), W = 1000, H = 1180, L = 80, R = W - 80;
    c.width = W; c.height = H;
    const x = c.getContext('2d');
    const text = (s, px, y, font, color = '#14211b', align = 'right', dir = 'rtl') => {
      x.font = font; x.fillStyle = color; x.textAlign = align; x.direction = dir; x.fillText(s, px, y, R - L);
    };
    const line = (y, dash, width = 2, color = '#c3c9de') => {
      x.strokeStyle = color; x.lineWidth = width; x.setLineDash(dash); x.beginPath(); x.moveTo(L, y); x.lineTo(R, y); x.stroke();
    };
    x.fillStyle = '#fffdf8'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#2fd08c'; x.fillRect(0, 0, W, 18);

    text('أكاديمية المتجر الأول', R, 120, '700 36px Plex');
    text('كورس شوبيفاي بالعربي', R, 164, '400 24px Plex', '#586184');
    text('فاتورة', L, 126, '700 62px Plex', '#14211b', 'left');
    text(number(d), L, 172, '600 28px Plex', '#586184', 'left', 'ltr');
    line(212, [], 4, '#14211b');

    text('فاتورة إلى', R, 268, '400 22px Plex', '#586184');
    text(d.name, R, 316, '600 36px Plex');
    text(d.email, R, 358, '400 26px Plex', '#14211b', 'right', 'ltr');
    text('التاريخ', L, 268, '400 22px Plex', '#586184', 'left');
    text(day(d), L, 316, '600 28px Plex', '#14211b', 'left');
    line(404, [8, 8]);

    text('البند', R, 462, '400 22px Plex', '#586184');
    text('الكمية', 400, 462, '400 22px Plex', '#586184', 'center');
    text('المبلغ', L, 462, '400 22px Plex', '#586184', 'left');
    line(484, []);
    text(ITEM, R, 540, '600 30px Plex');
    text(ITEM_SUB, R, 582, '400 22px Plex', '#586184');
    text('1', 400, 540, '400 28px Plex', '#14211b', 'center', 'ltr');
    text(money(ACADEMY.price), L, 540, '600 30px Plex', '#14211b', 'left');
    line(622, [8, 8]);
    if (cut(d) > 0) {
      text('خصم', R, 664, '400 26px Plex', '#0c8a55');
      text(d.code, R - 80, 664, '600 26px Plex', '#0c8a55', 'right', 'ltr');
      text('−' + money(cut(d)), L, 664, '600 28px Plex', '#0c8a55', 'left');
      x.translate(0, 56);
    }

    text(d.paid ? 'المجموع المدفوع' : 'المجموع المطلوب', R, 700, '700 36px Plex');
    text(money(due(d)), L, 706, '700 56px Plex', '#14211b', 'left');

    x.save(); x.translate(W / 2, 848); x.rotate(-.1); x.setLineDash([]);
    x.strokeStyle = d.paid ? '#0c8a55' : '#c2571a'; x.lineWidth = 6; x.beginPath(); x.roundRect(-190, -58, 380, 104, 18); x.stroke();
    text(d.paid ? 'تم الدفع' : 'بانتظار الدفع', 0, 12, '700 44px Plex', d.paid ? '#0c8a55' : '#c2571a', 'center');
    x.restore();

    x.setTransform(1, 0, 0, 1, 0, 0);
    line(970, [8, 8]);
    text(d.paid ? 'تم تأكيد وصول المبلغ.' : 'هذه فاتورة طلب، وليست إيصالاً بأن المبلغ دُفع.', W / 2, 1026, '400 24px Plex', '#586184', 'center');
    text('محتوى تعليمي مستقل، غير تابع لشركة Shopify ولا معتمد منها.', W / 2, 1070, '400 22px Plex', '#586184', 'center');
    text(location.host, W / 2, 1122, '600 22px Plex', '#586184', 'center', 'ltr');
    return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error('picture')), 'image/png'));
  }

  async function keep(d, blobPromise) {
    const blob = await blobPromise, name = `invoice-${number(d)}.png`;
    const file = new File([blob], name, { type: 'image/png' });
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
      try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  function render(host, d, { print = false, next = false, done } = {}) {
    host.innerHTML = `<div class="printer ${print ? 'printing' : ''}">
      <div class="slot" role="status"><i></i><span></span></div>
      <div class="feed"><article class="paper" aria-label="الفاتورة">
        <div class="inv-head"><div><b>أكاديمية المتجر الأول</b><small>كورس شوبيفاي بالعربي</small></div><h4>فاتورة<small class="f-no"></small></h4></div>
        <div class="inv-to"><small>فاتورة إلى · <time class="f-date"></time></small><strong class="f-name"></strong><span class="f-email"></span></div>
        <table class="inv-table"><thead><tr><th>البند</th><th>الكمية</th><th>المبلغ</th></tr></thead>
          <tbody><tr><td>${ITEM.replace('Shopify', '<bdi>Shopify</bdi>')}<br><small>${ITEM_SUB}</small></td><td>1</td><td>${money(ACADEMY.price)}</td></tr>${cut(d) > 0 ? `<tr class="cut"><td>خصم <bdi class="f-code"></bdi></td><td></td><td>−${money(cut(d))}</td></tr>` : ''}</tbody></table>
        <div class="inv-total"><span>${d.paid ? 'المجموع المدفوع' : 'المجموع المطلوب'}</span><span>${money(due(d))}</span></div>
        <p class="stamp ${d.paid ? 'paid' : ''}">${d.paid ? 'تم الدفع' : 'بانتظار الدفع'}</p>
        <p class="inv-note">${d.paid ? 'تم تأكيد وصول المبلغ.' : 'هذه فاتورة طلب، وليست إيصالاً بأن المبلغ دُفع.'}</p>
      </article></div>
      <div class="inv-actions">
        <a class="btn pay-link"></a>
        <button type="button" class="btn alt save">احفظ الفاتورة</button>
        ${next ? '<a class="btn alt" href="learn.html">دفعت؟ افتح الدروس</a>' : ''}
      </div>
    </div>`;
    const $ = s => host.querySelector(s), box = $('.printer');
    $('.f-no').textContent = number(d); $('.f-date').textContent = day(d);
    if ($('.f-code')) $('.f-code').textContent = d.code;
    $('.f-name').textContent = d.name; $('.f-email').textContent = d.email;

    const pay = $('.pay-link');
    const link = ACADEMY.payUrls[due(d)];
    if (d.paid) pay.hidden = true;
    else if (link) { pay.href = link; pay.target = '_blank'; pay.rel = 'noopener'; pay.textContent = `ادفع ${money(due(d))}`; }
    else { pay.setAttribute('aria-disabled', 'true'); pay.textContent = 'رابط الدفع قيد التجهيز'; }

    let blob;
    const ready = () => {
      box.classList.remove('printing'); box.classList.add('printed');
      $('.slot span').textContent = `فاتورتك جاهزة`;
      blob = picture(d); blob.catch(() => {});
      done?.();
    };
    $('.save').addEventListener('click', () => keep(d, blob || picture(d)).catch(() => { $('.slot span').textContent = 'لم تُحفظ الفاتورة. صوّر الشاشة.'; }));
    if (!print) return ready();
    $('.slot span').textContent = 'تُطبع فاتورتك…';
    $('.paper').addEventListener('animationend', e => { if (e.animationName === 'print') ready(); });
  }

  window.Invoice = { load, render, save: d => store.set(KEY, JSON.stringify(d)) };
})();

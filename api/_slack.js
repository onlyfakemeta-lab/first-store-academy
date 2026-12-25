// Posts a line to the owner's Slack channel, when a webhook is configured. Never throws.
const regions = new Intl.DisplayNames(['ar'], { type: 'region' });
export const flag = c => /^[A-Z]{2}$/.test(c || '') ? String.fromCodePoint(...[...c].map(x => 127397 + x.charCodeAt(0))) + ' ' : '';
export const place = v => { let name = 'بلد غير معروف'; try { if (v.country) name = regions.of(v.country); } catch { /* unknown code */ } return flag(v.country) + name + (v.city ? '، ' + v.city : ''); };
const plain = s => String(s ?? '').replace(/[<>&*_`~|]/g, ' ').slice(0, 120); // visitors' text must not become Slack markup or links

export async function slack(lines) {
  const url = process.env.SLACK_WEBHOOK_URL;
  if (!url || !url.startsWith('https://hooks.slack.com/')) return;
  try {
    const res = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: lines.filter(Boolean).join('\n') }), signal: AbortSignal.timeout(4000) });
    if (!res.ok) console.error('slack refused', res.status);
  } catch (e) { console.error('slack failed', e.name); }
}

const SECTIONS = { top: 'أعلى الصفحة', lessons: 'قائمة الدروس', price: 'قسم السعر', how: 'شرح طريقة الشراء', faq: 'الأسئلة الشائعة', end: 'آخر الصفحة' };
// Where the visit ended, in words. This is what we saw, not the visitor's reason.
export function stopped(v) {
  const s = v.spot || '';
  if (s === 'form') return 'فتح نموذج الطلب وما كمّله';
  if (s === 'invoice') return 'طلب ووصل للفاتورة، ولسه ما تأكد دفعه';
  if (s === 'wait') return 'واقف على شاشة انتظار تأكيد الدفع';
  if (s === 'agree') return 'دفع، وواقف عند توقيع الإقرار';
  if (/^lesson\d+$/.test(s)) return `داخل الدروس، آخر درس فتحه رقم ${s.slice(6)}`;
  if (s === 'chat') return 'كان عم يحكي مع المساعد';
  const where = SECTIONS[s] ? `طلع وهو عند: ${SECTIONS[s]}` : 'طلع من الصفحة الرئيسية';
  return where + (v.stage & 2 ? '، بعد ما فتح نموذج الطلب وسكّره' : v.stage & 1 ? '، بعد ما شاف درس مجاني' : '، بدون ما يشغّل أي درس');
}
const span = (a, b) => { const s = Math.max(0, Math.round((new Date(b) - new Date(a)) / 1000)); return s < 60 ? `${s} ثانية` : s < 3600 ? `${Math.round(s / 60)} دقيقة` : `${(s / 3600).toFixed(1)} ساعة`; };
const device = v => v.device === 'mobile' ? 'موبايل' : 'كمبيوتر';

export const entered = (v, today) => slack([
  `🟢 *دخل زائر* · ${place(v)} · ${device(v)}`,
  `جاء من: ${plain(v.src) || 'دخول مباشر'} · زيارة رقم ${today} اليوم`,
  v.email && `إيميله: ${plain(v.email)}`,
]);
export const left = v => slack([
  `🔴 *طلع زائر* · ${place(v)} · ${device(v)} · بقي ${span(v.first_at, v.left_at || v.last_at)} · ${v.pages} صفحة`,
  `وين وقف: ${stopped(v)}`,
  v.email && `إيميله: ${plain(v.email)}`,
]);
export const ordered = o => slack([
  `🧾 *طلب جديد رقم ${o.no}* · ${o.price} ليرة${o.code ? ` · كود ${plain(o.code)}` : ''}`,
  `الاسم: ${plain(o.name)} · الإيميل: ${plain(o.email)}`,
  'أكّد الدفع من لوحة الإدارة بعد ما توصلك الدفعة.',
]);

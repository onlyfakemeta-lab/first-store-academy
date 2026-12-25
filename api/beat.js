import postgres from 'postgres';

const sql = process.env.DATABASE_URL ? postgres(process.env.DATABASE_URL, { max: 1, idle_timeout: 20, prepare: false }) : null;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const clip = (v, n) => String(v || '').replace(/\p{C}/gu, '').slice(0, n) || null;

// Heartbeat from an open page: keeps one row per visit for the owner's live view.
export default async function handler(req, res) {
  res.setHeader('cache-control', 'no-store');
  if (req.method !== 'POST') return res.status(405).end();
  let b = req.body || {};
  if (typeof b === 'string' || Buffer.isBuffer(b)) { try { b = JSON.parse(String(b)); } catch { return res.status(400).end(); } }
  const ua = String(req.headers['user-agent'] || '');
  if (!UUID.test(b.sid) || !sql || /bot|crawl|spider|headless/i.test(ua)) return res.status(204).end();
  const page = clip(b.page, 80) || '/', email = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(b.email || '') ? String(b.email).toLowerCase().slice(0, 200) : null;
  const stage = Math.min(4, Math.max(0, Number(b.stage) | 0)), bye = b.bye === true;
  let city = null; try { city = clip(decodeURIComponent(req.headers['x-vercel-ip-city'] || ''), 60); } catch { /* odd header */ }
  try {
    await sql`insert into visits (sid, vid, page, src, country, city, device, email, stage, left_at)
      values (${b.sid}, ${UUID.test(b.vid) ? b.vid : null}, ${page}, ${clip(b.src, 80)}, ${clip(req.headers['x-vercel-ip-country'], 2)}, ${city},
        ${/Mobi|Android|iPhone|iPad/i.test(ua) ? 'mobile' : 'desktop'}, ${email}, ${stage}, ${bye ? sql`now()` : null})
      on conflict (sid) do update set last_at = now(), left_at = ${bye ? sql`now()` : null},
        pages = visits.pages + (visits.page <> excluded.page)::int, page = excluded.page,
        email = coalesce(excluded.email, visits.email), stage = greatest(visits.stage, excluded.stage)`;
  } catch (e) { console.error('beat failed', e.code || e.message); }
  return res.status(204).end();
}

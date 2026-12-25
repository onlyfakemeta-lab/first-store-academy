import postgres from 'postgres';
import { entered, left } from './_slack.js';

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
  const stage = (Number(b.stage) | 0) & 15, bye = b.bye === true, moving = b.moving === true;
  const spot = /^[a-z]{2,10}\d{0,2}$/.test(b.spot || '') ? b.spot : null;
  let city = null; try { city = clip(decodeURIComponent(req.headers['x-vercel-ip-city'] || ''), 60); } catch { /* odd header */ }
  try {
    const [v] = await sql`insert into visits (sid, vid, page, src, country, city, device, email, stage, spot, left_at, told)
      values (${b.sid}, ${UUID.test(b.vid) ? b.vid : null}, ${page}, ${clip(b.src, 80)}, ${clip(req.headers['x-vercel-ip-country'], 2)}, ${city},
        ${/Mobi|Android|iPhone|iPad/i.test(ua) ? 'mobile' : 'desktop'}, ${email}, ${stage}, ${spot}, ${bye ? sql`now()` : null}, 1)
      on conflict (sid) do update set last_at = now(), left_at = ${bye ? sql`now()` : null},
        pages = visits.pages + (visits.page <> excluded.page)::int, page = excluded.page, spot = coalesce(excluded.spot, visits.spot),
        email = coalesce(excluded.email, visits.email), stage = visits.stage | excluded.stage,
        told = ${bye && !moving ? sql`2` : bye ? sql`visits.told` : sql`1`}
      returning *, (xmax = 0) as fresh, (select told from visits where sid = ${b.sid}) as told_before`;
    // Slack: a new visit, this visit ending, and visits that went quiet without saying goodbye
    const notes = [];
    if (v.fresh && !bye) {
      const [n] = await sql`select count(*) filter (where first_at > now() - interval '1 hour')::int as hour,
        count(*) filter (where first_at >= date_trunc('day', now() at time zone 'Europe/Istanbul') at time zone 'Europe/Istanbul')::int as today from visits`;
      if (n.hour <= 80) notes.push(entered(v, n.today)); // a flood of fake visits must not flood the channel
    }
    if (bye && !moving && v.told_before !== 2) notes.push(left(v));
    const quiet = await sql`update visits set told = 2, left_at = last_at where told < 2 and left_at is null and last_at < now() - interval '2 minutes' and last_at > now() - interval '1 day' returning *`;
    quiet.slice(0, 5).forEach(q => notes.push(left(q)));
    await Promise.all(notes);
  } catch (e) { console.error('beat failed', e.code || e.message); }
  return res.status(204).end();
}

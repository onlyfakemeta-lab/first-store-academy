import postgres from 'postgres';
import { createHash, timingSafeEqual } from 'node:crypto';

const sql = process.env.DATABASE_URL ? postgres(process.env.DATABASE_URL, { max: 1, idle_timeout: 20, prepare: false }) : null;
const digest = v => createHash('sha256').update(String(v)).digest();

// The owner's page: lists orders and marks them paid. Needs the ADMIN_KEY set on the server.
export default async function handler(req, res) {
  res.setHeader('cache-control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  const body = req.body || {};
  if (!process.env.ADMIN_KEY || !sql) return res.status(503).json({ error: 'unavailable' });
  if (!timingSafeEqual(digest(body.key), digest(process.env.ADMIN_KEY))) return res.status(401).json({ error: 'key' });
  try {
    if (body.action === 'paid') {
      const email = String(body.email || '').trim().toLowerCase();
      const [row] = body.paid === false
        ? await sql`update students set paid_at = null where email = ${email} returning email`
        : await sql`update students set paid_at = coalesce(paid_at, now()) where email = ${email} returning email`;
      if (!row) return res.status(404).json({ error: 'order' });
    }
    const orders = await sql`select order_no as no, name, email, price, promo_code as code, joined_at as date, paid_at as paid, signed_at as signed
      from students order by order_no desc limit 500`;
    return res.status(200).json({ ok: true, orders: orders.map(o => ({ ...o, no: Number(o.no) })) });
  } catch (e) {
    console.error('admin failed', e.code || e.message);
    return res.status(500).json({ error: 'server' });
  }
}

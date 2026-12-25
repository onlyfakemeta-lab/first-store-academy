import postgres from 'postgres';
import { ordered } from './_slack.js';
import { PRICE, cleanCode, priceWith } from './_price.js';

const sql = process.env.DATABASE_URL ? postgres(process.env.DATABASE_URL, { max: 1, idle_timeout: 20, prepare: false }) : null;

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  let body;
  try { body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {}; }
  catch { return res.status(400).json({ error: 'body' }); }
  if (body.website) return res.status(200).json({ ok: true }); // honeypot
  const email = String(body.email || '').trim().toLowerCase();
  const name = String(body.name || '').replace(/\p{C}/gu, '').replace(/\s+/g, ' ').trim();
  if (email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return res.status(400).json({ error: 'email' });
  if (name.length < 2 || name.length > 60) return res.status(400).json({ error: 'name' });
  const code = cleanCode(body.code);
  if (!sql) return res.status(503).json({ error: 'database' });
  try {
    let price = PRICE;
    if (code) {
      const [promo] = /^[A-Z0-9]{2,24}$/.test(code) ? await sql`select percent, price from promo_codes where code = ${code} and active` : [];
      if (!promo) return res.status(400).json({ error: 'code' });
      price = priceWith(promo);
    }
    // One order per email: ordering again returns the same number, date and price. The stored name is never sent back.
    const [order] = await sql`insert into students (email, name, promo_code, price) values (${email}, ${name}, ${code || null}, ${price})
      on conflict (email) do update set name = coalesce(students.name, excluded.name), price = coalesce(students.price, excluded.price),
        promo_code = case when students.price is null then excluded.promo_code else students.promo_code end
      returning order_no, joined_at, price, promo_code, (xmax = 0) as fresh`;
    if (order.fresh) await ordered({ no: Number(order.order_no), price: order.price, code: order.promo_code, name, email });
    return res.status(200).json({ ok: true, no: Number(order.order_no), date: order.joined_at, price: order.price, code: order.promo_code });
  } catch (e) {
    console.error('join failed', e.code || e.message);
    return res.status(500).json({ error: 'server' });
  }
}

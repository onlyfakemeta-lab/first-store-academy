import postgres from 'postgres';
import { PRICE, cleanCode, priceWith } from './_price.js';

const sql = process.env.DATABASE_URL ? postgres(process.env.DATABASE_URL, { max: 1, idle_timeout: 20, prepare: false }) : null;

// Tells the order form what a promo code is worth before the order is placed.
export default async function handler(req, res) {
  res.setHeader('cache-control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  const code = cleanCode(req.body?.code);
  if (!/^[A-Z0-9]{2,24}$/.test(code)) return res.status(404).json({ error: 'code' });
  if (!sql) return res.status(503).json({ error: 'database' });
  try {
    const [promo] = await sql`select percent from promo_codes where code = ${code} and active`;
    if (!promo) return res.status(404).json({ error: 'code' });
    return res.status(200).json({ ok: true, code, percent: promo.percent, price: priceWith(promo.percent), was: PRICE });
  } catch (e) {
    console.error('promo failed', e.code || e.message);
    return res.status(500).json({ error: 'server' });
  }
}

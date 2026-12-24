import postgres from 'postgres';

const sql = process.env.DATABASE_URL ? postgres(process.env.DATABASE_URL, { max: 1, idle_timeout: 20, prepare: false }) : null;

// Tells the lessons page whether this order is paid and signed.
export default async function handler(req, res) {
  res.setHeader('cache-control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  const email = String(req.body?.email || '').trim().toLowerCase();
  if (email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return res.status(401).json({ error: 'signup' });
  if (!sql) return res.status(503).json({ error: 'database' });
  try {
    const [s] = await sql`select paid_at, signed_at, price from students where email = ${email}`;
    if (!s) return res.status(401).json({ error: 'signup' });
    return res.status(200).json({ ok: true, paid: !!s.paid_at, signed: !!s.signed_at, price: s.price });
  } catch (e) {
    console.error('access failed', e.code || e.message);
    return res.status(500).json({ error: 'server' });
  }
}

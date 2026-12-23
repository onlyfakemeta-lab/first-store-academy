import postgres from 'postgres';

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
  if (!sql) return res.status(503).json({ error: 'database' });
  try {
    // One order per email: ordering again returns the same number and date. The stored name is never sent back.
    const [order] = await sql`insert into students (email, name) values (${email}, ${name})
      on conflict (email) do update set name = coalesce(students.name, excluded.name)
      returning order_no, joined_at`;
    return res.status(200).json({ ok: true, no: Number(order.order_no), date: order.joined_at });
  } catch (e) {
    console.error('join failed', e.code || e.message);
    return res.status(500).json({ error: 'server' });
  }
}

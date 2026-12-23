import postgres from 'postgres';

const sql = process.env.DATABASE_URL ? postgres(process.env.DATABASE_URL, { max: 1, idle_timeout: 20, prepare: false }) : null;

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
  if (body.website) return res.status(200).json({ ok: true }); // honeypot
  const email = String(body.email || '').trim().toLowerCase();
  if (email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return res.status(400).json({ error: 'email' });
  if (!sql) return res.status(503).json({ error: 'database' });
  try {
    await sql`insert into students (email) values (${email}) on conflict (email) do nothing`;
    return res.status(200).json({ ok: true });
  } catch (e) {
    console.error('join failed', e.code || e.message);
    return res.status(500).json({ error: 'server' });
  }
}

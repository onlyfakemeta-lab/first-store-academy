import postgres from 'postgres';

const sql = process.env.DATABASE_URL ? postgres(process.env.DATABASE_URL, { max: 1, idle_timeout: 20, prepare: false }) : null;

// Records a student's signed acknowledgement. The first signature is kept; signing again changes nothing.
export default async function handler(req, res) {
  res.setHeader('cache-control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  let body;
  try { body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {}; }
  catch { return res.status(400).json({ error: 'body' }); }
  const email = String(body.email || '').trim().toLowerCase();
  const name = String(body.name || '').replace(/\p{C}/gu, '').replace(/\s+/g, ' ').trim();
  const signature = String(body.signature || ''), terms = String(body.terms || '').slice(0, 20);
  if (email.length > 200 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return res.status(401).json({ error: 'signup' });
  if (name.length < 2 || name.length > 60) return res.status(400).json({ error: 'name' });
  if (signature.length < 400 || signature.length > 120_000 || !/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(signature)) return res.status(400).json({ error: 'signature' });
  if (!sql) return res.status(503).json({ error: 'database' });
  try {
    const [row] = await sql`update students set
        signed_at = coalesce(signed_at, now()), signed_name = coalesce(signed_name, ${name}),
        signature = coalesce(signature, ${signature}), signed_terms = coalesce(signed_terms, ${terms})
      where email = ${email} returning signed_at`;
    if (!row) return res.status(401).json({ error: 'signup' });
    return res.status(200).json({ ok: true, at: row.signed_at });
  } catch (e) {
    console.error('sign failed', e.code || e.message);
    return res.status(500).json({ error: 'server' });
  }
}

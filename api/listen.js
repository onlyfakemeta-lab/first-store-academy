import postgres from 'postgres';
import { createHash } from 'node:crypto';

const sql = process.env.DATABASE_URL ? postgres(process.env.DATABASE_URL, { max: 1, idle_timeout: 20, prepare: false }) : null;
const LIMITS = { ipHour: 40, allDay: 600 };

// Turns a recorded question into text. The page then sends that text to api/chat like a typed question.
export default async function handler(req, res) {
  res.setHeader('cache-control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  const audio = req.body, type = String(req.headers['x-audio-type'] || '');
  if (!Buffer.isBuffer(audio) || audio.length < 1500 || audio.length > 1_500_000 || !/^audio\/[\w.+-]{2,20}$/.test(type)) return res.status(400).json({ error: 'audio' });
  if (!sql || !process.env.ELEVENLABS_API_KEY) return res.status(503).json({ error: 'unavailable' });
  try {
    const ip = createHash('sha256').update(String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || '')).digest('hex').slice(0, 24);
    await sql`insert into voice_log (kind, ip) values ('listen', ${ip})`;
    const [n] = await sql`select count(*) filter (where ip = ${ip} and at > now() - interval '1 hour')::int as ip_hour, count(*)::int as all_day
      from voice_log where kind = 'listen' and at > now() - interval '1 day'`;
    if (n.ip_hour > LIMITS.ipHour || n.all_day > LIMITS.allDay) return res.status(429).json({ error: 'limit' });

    const form = new FormData();
    form.append('model_id', 'scribe_v2');
    form.append('language_code', 'ar');
    form.append('file', new Blob([audio], { type }), type.includes('mp4') ? 'q.mp4' : 'q.webm');
    const out = await fetch('https://api.elevenlabs.io/v1/speech-to-text', { method: 'POST', headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY }, body: form, signal: AbortSignal.timeout(25_000) });
    if (!out.ok) { console.error('listen: transcription refused', out.status); return res.status(502).json({ error: 'unavailable' }); }
    const text = String((await out.json()).text || '').replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 600);
    return res.status(200).json({ ok: true, text });
  } catch (e) {
    console.error('listen failed', e.code || e.message);
    return res.status(500).json({ error: 'server' });
  }
}

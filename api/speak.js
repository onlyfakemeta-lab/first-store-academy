import postgres from 'postgres';
import { createHash } from 'node:crypto';

const sql = process.env.DATABASE_URL ? postgres(process.env.DATABASE_URL, { max: 1, idle_timeout: 20, prepare: false }) : null;
const VOICE = 'JBFqnCBsd6RMkjVDRZzb', DAY_LIMIT = 400, MAX = 900; // same narrator as the lessons
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// Speaks the latest answer of a chat, once. It never speaks text sent by the page, so it cannot be used as a free voice service.
export default async function handler(req, res) {
  res.setHeader('cache-control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  const chat = String(req.body?.chat || '');
  if (!UUID.test(chat)) return res.status(400).json({ error: 'chat' });
  if (!sql || !process.env.ELEVENLABS_API_KEY) return res.status(503).json({ error: 'unavailable' });
  try {
    let row;
    for (let k = 0; k < 6 && !row?.answer; k++) { // the answer is saved a moment after its last word is sent
      if (k) await new Promise(ok => setTimeout(ok, 500));
      [row] = await sql`select id, answer from chat_log where chat = ${chat} and at > now() - interval '10 minutes' order by id desc limit 1`;
    }
    if (!row?.answer) return res.status(404).json({ error: 'answer' });
    const ip = createHash('sha256').update(String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || '')).digest('hex').slice(0, 24);
    const [first] = await sql`insert into voice_log (kind, ip, ref) values ('speak', ${ip}, ${row.id}) on conflict (ref) do nothing returning id`;
    if (!first) return res.status(409).json({ error: 'spoken' });
    const [n] = await sql`select count(*)::int as day from voice_log where kind = 'speak' and at > now() - interval '1 day'`;
    if (n.day > DAY_LIMIT) return res.status(429).json({ error: 'limit' });

    let text = row.answer.replace(/[*_#`>]+/g, ' ').replace(/^\s*\d+\.\s+/gm, '').replace(/\s*\n+\s*/g, '. ').replace(/\.\s*\./g, '.').replace(/\s+/g, ' ').trim();
    if (text.length > MAX) { const cut = text.slice(0, MAX); text = cut.slice(0, Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('، '), 400) + 1); }
    const out = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE}?output_format=mp3_44100_64`, {
      method: 'POST', headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY, 'content-type': 'application/json' },
      body: JSON.stringify({ text, model_id: 'eleven_v3' }), signal: AbortSignal.timeout(40_000),
    });
    if (!out.ok) { console.error('speak: voice refused', out.status); return res.status(502).json({ error: 'unavailable' }); }
    res.setHeader('content-type', 'audio/mpeg');
    return res.status(200).send(Buffer.from(await out.arrayBuffer()));
  } catch (e) {
    console.error('speak failed', e.code || e.message);
    return res.status(500).json({ error: 'server' });
  }
}

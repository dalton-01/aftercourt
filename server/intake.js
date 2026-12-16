import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, chmodSync } from 'node:fs';
import { dirname, isAbsolute, resolve } from 'node:path';
import { randomUUID, timingSafeEqual, createHash } from 'node:crypto';

export const consentText = 'I agree that AfterCourt may call me at the number provided about this callback request. This is not consent to marketing or automated messages.';
export function createIntake({ dbPath, token, origin, clock = Date.now } = {}) {
  let db;
  const attempts = new Map();
  if (dbPath && isAbsolute(dbPath) && !resolve(dbPath).startsWith(resolve('.') + '/') && token?.length >= 32 && origin) {
    try {
      mkdirSync(dirname(dbPath), { recursive: true, mode: 0o700 });
      db = new DatabaseSync(dbPath);
      chmodSync(dbPath, 0o600);
      db.exec('PRAGMA journal_mode=DELETE; PRAGMA synchronous=FULL; CREATE TABLE IF NOT EXISTS callbacks (id TEXT PRIMARY KEY, created_at TEXT NOT NULL, name TEXT NOT NULL, phone TEXT NOT NULL, consent_version TEXT NOT NULL, consent_text TEXT NOT NULL)');
    } catch { db?.close(); db = undefined; }
  }
  function reply(res, status, body) {
    res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    res.end(JSON.stringify(body));
  }
  return { close: () => db?.close(), handler: async (req, res) => {
    const path = req.url.split('?')[0];
    if (!path.startsWith('/api/')) return false;
    if (!db) { reply(res, 503, { error: 'Callback requests are temporarily unavailable. Please try again later.' }); return true; }
    if (path === '/api/staff/callbacks' && req.method === 'GET') {
      const supplied = createHash('sha256').update(req.headers.authorization || '').digest();
      const expected = createHash('sha256').update(`Bearer ${token}`).digest();
      if (!timingSafeEqual(supplied, expected)) reply(res, 401, { error: 'Unauthorized' });
      else { try { reply(res, 200, { callbacks: db.prepare('SELECT * FROM callbacks ORDER BY created_at DESC LIMIT 100').all() }); } catch { reply(res, 503, { error: 'Receipt access unavailable.' }); } }
      return true;
    }
    if (path !== '/api/callbacks' || req.method !== 'POST') { reply(res, 404, { error: 'Not found' }); return true; }
    if (req.headers.origin !== origin) { reply(res, 403, { error: 'Request origin not allowed.' }); return true; }
    if (req.headers['content-type']?.split(';')[0] !== 'application/json') { reply(res, 415, { error: 'JSON required.' }); return true; }
    // Do not trust forwarded IP headers. Behind a proxy this intentionally limits all traffic together.
    const now = clock();
    for (const [key, value] of attempts) if (value.until <= now) attempts.delete(key);
    const key = req.socket.remoteAddress;
    const entry = attempts.get(key) || { count: 0, until: now + 15 * 60_000 };
    if (entry.count >= 5 || attempts.size >= 10000) { reply(res, 429, { error: 'Too many attempts. Please try again in 15 minutes.' }); return true; }
    entry.count++; attempts.set(key, entry);
    try {
      let raw = ''; let bytes = 0;
      for await (const chunk of req) { bytes += chunk.length; if (bytes > 2048) { reply(res, 413, { error: 'Request too large.' }); return true; } raw += chunk; }
      let data; try { data = JSON.parse(raw); } catch { reply(res, 400, { error: 'Invalid request.' }); return true; }
      if (!data || typeof data !== 'object' || Array.isArray(data) || Object.keys(data).some(k => !['name','phone','consent','website'].includes(k)) || typeof data.name !== 'string' || !data.name.trim() || data.name.trim().length > 80 || /[\p{Cc}\p{Cf}]/u.test(data.name) || typeof data.phone !== 'string' || !/^[+\d() .-]{7,30}$/.test(data.phone) || !/^\d{7,15}$/.test(data.phone.replace(/\D/g,'')) || data.consent !== true || (data.website !== undefined && data.website !== '')) {
        reply(res, 400, { error: 'Enter a valid name and phone number and agree to callback contact. Do not include case details.' }); return true;
      }
      const id = randomUUID();
      db.prepare('INSERT INTO callbacks VALUES (?, ?, ?, ?, ?, ?)').run(id, new Date(now).toISOString(), data.name.trim(), data.phone.trim(), 'callback-v1', consentText);
      reply(res, 201, { received: true, reference: id });
    } catch { reply(res, 503, { error: 'We could not confirm receipt. Please try again later.' }); }
    return true;
  } };
}

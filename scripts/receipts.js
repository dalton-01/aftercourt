// Run only in a private staff terminal; never redirect receipts into public artifacts.
const { INTAKE_STAFF_TOKEN, PUBLIC_ORIGIN } = process.env;
if (!INTAKE_STAFF_TOKEN || !PUBLIC_ORIGIN) throw new Error('Staff token and origin are required.');
const url = new URL(PUBLIC_ORIGIN);
if (url.protocol !== 'https:' && !['localhost','127.0.0.1'].includes(url.hostname)) throw new Error('HTTPS required for remote staff access.');
const response = await fetch(new URL('/api/staff/callbacks', url), { headers: { Authorization: `Bearer ${INTAKE_STAFF_TOKEN}` }, signal: AbortSignal.timeout(15000) });
if (!response.ok) throw new Error(`Receipt retrieval failed (${response.status}).`);
console.log(JSON.stringify(await response.json(), null, 2));

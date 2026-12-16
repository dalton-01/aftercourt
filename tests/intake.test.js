import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { createServer } from 'node:http';
import { createIntake } from '../server/intake.js';
const token = 'test-only-token-not-for-production-123456';
const origin = 'https://example.test';
const valid = { name: 'Synthetic Test', phone: '+1 202 555 0100', consent: true, website: '' };
test('private receipt, validation, rate limit, persistence, unavailable storage', async () => {
 const dir = mkdtempSync(tmpdir()+'/aftercourt-test-');
 const options = { dbPath: dir+'/intake.sqlite', token, origin };
 async function start(config) { const intake = createIntake(config); const server = createServer((q,s)=>intake.handler(q,s)); await new Promise(r=>server.listen(0,'127.0.0.1',r)); return { url:`http://127.0.0.1:${server.address().port}`, close:async()=>{await new Promise(r=>server.close(r));intake.close();} }; }
 let app = await start(options);
 const post = (data, headers={}) => fetch(app.url+'/api/callbacks',{method:'POST',headers:{origin,'content-type':'application/json',...headers},body:JSON.stringify(data)});
 try {
  assert.equal((await post(valid,{origin:'https://evil.test'})).status,403);
  assert.equal((await post({...valid,consent:false})).status,400);
  assert.equal((await post({...valid,phone:'x'})).status,400);
  assert.equal((await post({...valid,website:'bot'})).status,400);
  const response = await post(valid); assert.equal(response.status,201); assert.equal((await response.json()).received,true);
  assert.equal((await fetch(app.url+'/api/staff/callbacks')).status,401);
  assert.equal((await fetch(app.url+'/api/staff/callbacks',{headers:{authorization:'Bearer wrong'}})).status,401);
  let receipt = await fetch(app.url+'/api/staff/callbacks',{headers:{authorization:`Bearer ${token}`}}); assert.equal((await receipt.json()).callbacks[0].name,valid.name);
  assert.equal((await post({...valid,name:'x'.repeat(3000)})).status,413);
  assert.equal((await post(valid)).status,429);
  await app.close(); app = await start(options);
  receipt = await fetch(app.url+'/api/staff/callbacks',{headers:{authorization:`Bearer ${token}`}}); assert.equal((await receipt.json()).callbacks.length,1);
  await app.close(); app = await start({}); assert.equal((await post(valid)).status,503);
 } finally { await app.close(); rmSync(dir,{recursive:true,force:true}); }
});

test('callback phone pattern works with HTML Unicode sets', async () => {
  const { readFile } = await import('node:fs/promises');
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  const [, pattern] = html.match(/<input[^>]*name="phone"[^>]*pattern="([^"]+)"/);
  const phone = new RegExp('^(?:' + pattern + ')$', 'v');
  assert.ok(phone.test('+1 (202) 555-0123'));
  assert.ok(!phone.test('not a phone'));
});

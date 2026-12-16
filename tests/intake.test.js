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

test('staff updates authenticate, validate, filter, migrate and persist', async () => {
 const { DatabaseSync } = await import('node:sqlite');
 const dir=mkdtempSync(tmpdir()+'/aftercourt-staff-'); const dbPath=dir+'/old.sqlite';
 const old=new DatabaseSync(dbPath);old.exec('CREATE TABLE callbacks (id TEXT PRIMARY KEY, created_at TEXT NOT NULL, name TEXT NOT NULL, phone TEXT NOT NULL, consent_version TEXT NOT NULL, consent_text TEXT NOT NULL)');
 const id='00000000-0000-4000-8000-000000000001';old.prepare('INSERT INTO callbacks VALUES (?,?,?,?,?,?)').run(id,new Date().toISOString(),'Migration Example','2025550100','callback-v1','Consent');old.close();
 let intake=createIntake({dbPath,token,origin}); const server=createServer((q,s)=>intake.handler(q,s));await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${server.address().port}/api/staff/callbacks`;
 const headers={authorization:`Bearer ${token}`,origin,'content-type':'application/json'};
 const patch=(body,extra=headers)=>fetch(url+'/'+id,{method:'PATCH',headers:extra,body:JSON.stringify(body)});
 try {
  assert.equal((await patch({status:'closed',follow_up:null},{})).status,401);
  assert.equal((await patch({status:'closed',follow_up:null},{...headers,origin:'https://evil.test'})).status,403);
  for(const data of [{status:'invalid',follow_up:null},{status:'new',follow_up:'2026-02-30'},{status:'new',follow_up:null,name:'changed'}]) assert.equal((await patch(data)).status,400);
  assert.equal((await (await fetch(url,{headers})).json()).callbacks[0].status,'new');
  assert.equal((await patch({status:'contacted',follow_up:'2027-01-15'})).status,200);
  intake.close();intake=createIntake({dbPath,token,origin});
  const row=(await (await fetch(url+'?status=contacted',{headers})).json()).callbacks[0];assert.equal(row.follow_up,'2027-01-15');assert.ok(row.updated_at);
  assert.equal((await patch({status:'closed',follow_up:null})).status,200);
  assert.equal((await (await fetch(url+'?status=new',{headers})).json()).callbacks.length,0);
  assert.equal((await patch({status:'new',follow_up:null})).status,200);
  assert.equal((await fetch(url+'?status=unknown',{headers})).status,400);
 } finally {await new Promise(r=>server.close(r));intake.close();rmSync(dir,{recursive:true,force:true});}
});

test('same-phone submissions retain independent IDs and updates', async () => {
 const dir=mkdtempSync(tmpdir()+'/aftercourt-duplicates-');
 const intake=createIntake({dbPath:dir+'/intake.sqlite',token,origin});
 const server=createServer((q,s)=>intake.handler(q,s));await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const base=`http://127.0.0.1:${server.address().port}`;
 const headers={authorization:`Bearer ${token}`,origin,'content-type':'application/json'};
 try {
  const ids=[];
  for(let i=0;i<2;i++) {
   const response=await fetch(base+'/api/callbacks',{method:'POST',headers,body:JSON.stringify(valid)});
   assert.equal(response.status,201);ids.push((await response.json()).reference);
  }
  assert.notEqual(ids[0],ids[1]);
  for(const [index,status,follow_up] of [[0,'contacted','2027-02-01'],[1,'closed',null]]) {
   assert.equal((await fetch(base+'/api/staff/callbacks/'+ids[index],{method:'PATCH',headers,body:JSON.stringify({status,follow_up})})).status,200);
  }
  const rows=(await (await fetch(base+'/api/staff/callbacks',{headers})).json()).callbacks;
  assert.equal(rows.length,2);
  assert.ok(rows.every(row=>row.name===valid.name && row.phone===valid.phone));
  assert.equal(rows.find(row=>row.id===ids[0]).status,'contacted');
  assert.equal(rows.find(row=>row.id===ids[0]).follow_up,'2027-02-01');
  assert.equal(rows.find(row=>row.id===ids[1]).status,'closed');
  assert.equal(rows.find(row=>row.id===ids[1]).follow_up,null);
 } finally {await new Promise(r=>server.close(r));intake.close();rmSync(dir,{recursive:true,force:true});}
});

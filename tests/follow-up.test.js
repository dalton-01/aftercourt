import { test } from 'node:test';
import assert from 'node:assert/strict';
import { localDate, followUp } from '../src/follow-up.js';
test('follow-up labels use local calendar day and exclude closed requests', () => {
 const today='2026-12-16';
 assert.equal(localDate(new Date(2026,11,16,0,1)),today);
 for(const [date,kind] of [[null,'unscheduled'],['2026-12-15','overdue'],[today,'today'],['2026-12-17','upcoming']]) assert.equal(followUp({status:'new',follow_up:date},today).kind,kind);
 assert.equal(followUp({status:'closed',follow_up:'2026-12-15'},today).kind,'closed');
 assert.equal(followUp({status:'contacted',follow_up:today},today).kind,'today');
});

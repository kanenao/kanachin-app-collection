'use strict';
const assert=require('node:assert/strict'),{nicoGiftIncome201:f}=require('./server.cjs');
const now=Date.parse('2026-11-29T06:00:00Z'),row={nicoGiftOfficialTotal:{status:'observed',point:10000,checkedAt:now},nicoGiftSoldCounts:{status:'observed',checkedAt:now,totalCount:10,items:[{itemId:'a',count:5,catalogPoint:1000},{itemId:'b',count:5,catalogPoint:1000}]},nicoGiftDetails:{source:'official-history',status:'observed',checkedAt:now,recent10mPoints:1000,recent10mCount:2}};
let r=f(row,now);assert.equal(r.jpy,4000);assert.deepEqual(r.scenario,{low:2000,mid:4000,high:6000});assert.equal(r.actualJpy,null);assert.equal(r.paidStatus,'unknown');assert.equal(r.catalogCoverage,100);assert.equal(r.catalogStatus,'matches');assert.equal(r.recent10m.jpy,400);assert.equal(r.recent10m.partial,true);
row.nicoGiftSoldCounts.items[1].catalogPoint=null;r=f(row,now);assert.equal(r.catalogCoverage,50);assert.equal(r.catalogStatus,'partial');
row.nicoGiftSoldCounts.items[1].catalogPoint=100;r=f(row,now);assert.equal(r.catalogStatus,'different');assert.equal(r.jpy,4000);
row.nicoGiftDetails.source='ndgr';assert.equal(f(row,now).recent10m,null);row.nicoGiftSoldCounts.checkedAt=now-100000;assert.equal(f(row,now).count,null);
assert.equal(f(row,now+240001),null);assert.equal(f({nicoGiftOfficialTotal:{status:'observed',point:0,checkedAt:now}},now).jpy,0);assert.equal(f({gift:10000},now),null);
console.log('Official points, hypothetical payout scenarios, count coverage, mismatch and freshness passed');

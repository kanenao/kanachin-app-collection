
const assert=require('node:assert/strict');
const {decodeGift168,observeGiftSegment168,giftDetails168}=require('./live-stats.cjs');
const txt=s=>Buffer.from(s),fld=(n,b)=>Buffer.concat([Buffer.from([n*8+2,b.length]),b]);
const gift=Buffer.concat([fld(1,txt('flower')),Buffer.from([32,100]),fld(6,txt('花束'))]);
const meta=new Map([[1,txt('event-1')]]),data=new Map([[8,gift]]),e=decodeGift168(meta,data,1000);
assert.deepEqual(e,{id:'event-1',itemId:'flower',name:'花束',point:100,at:1000});
assert.equal(decodeGift168(new Map(),data,1000),null);
assert.equal(decodeGift168(meta,new Map(),1000),null);
const state=new Map(),obs={from:990,end:1010,gifts:[e,e],bad:false};
observeGiftSegment168('lv123',obs,1010,state);observeGiftSegment168('lv123',obs,1011,state);
let result=giftDetails168('lv123',1011000,state);
assert.equal(result.observedCount,1);assert.equal(result.observedPoints,100);assert.equal(result.recent10mPoints,100);assert.equal(result.types[0].name,'花束');assert.equal(result.complete,false);
assert.equal(giftDetails168('lv999',1011000,state),null);
observeGiftSegment168('lv999',{...obs,bad:true},1011,state);assert.equal(giftDetails168('lv999',1011000,state),null);
assert.equal(giftDetails168('lv123',1700000,state).recent10mCount,0);
assert.equal(giftDetails168('lv123',1700000,state).status,'stale');
console.log('Nico gift detail decoder/dedup/coverage tests passed');

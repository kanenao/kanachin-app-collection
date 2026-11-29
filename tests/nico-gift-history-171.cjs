'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {giftHistoryRead171:read,giftHistoryWrite171:write,giftTypeRankings171:rank,observeGiftSegment168:observe,giftDetails168:detail}=require('./live-stats.cjs');
const now=200000,store=new Map();
const a={id:'e1',itemId:'flower',name:'花束',point:100,at:now-10},b={id:'e2',itemId:'flower',name:'花束',point:0,at:now-9},c={id:'e3',itemId:'firework',name:'花火',point:500,at:now-1000};
observe('lv123',{from:now-20,end:now,gifts:[a,a,b],bad:false},now,store);
observe('lv456',{from:now-1010,end:now-990,gifts:[c],bad:false},now,store);
const before=rank(now*1000,store);assert.equal(before.events,3);assert.equal(before.byCount[0].itemId,'flower');assert.equal(before.byPoints[0].itemId,'firework');assert.equal(before.byRecent[0].itemId,'flower');assert.equal(before.byMax[0].maxPoint,500);assert.equal(before.complete,false);
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'nico-gift-')),file=path.join(dir,'gifts.json');
try{
 assert.equal(read(file,now).status,'new');write(file,store,now);const r=read(file,now);assert.equal(r.status,'loaded');assert.equal(detail('lv123',now*1000,r.store).observedCount,2);observe('lv123',{from:now-20,end:now,gifts:[a],bad:false},now,r.store);assert.equal(rank(now*1000,r.store).events,3);
 assert.equal(read(file,now+86401).store.size,0);
 fs.writeFileSync(file,'{invalid');assert.equal(read(file,now).status,'read-error');
}finally{fs.rmSync(dir,{recursive:true,force:true});}
console.log('Nico gift persistence, restart deduplication, expiration, and ranking tests passed');

'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'listener-exact-archive-')),now=Date.UTC(2026,11,25,14,0,0),program='lv123456',img='https://ir.cdn.nimg.jp/res/nage/thumbnail/flower.png?updatedAt=123';
const raw=(...histories)=>({meta:{status:200},data:{histories}}),h=(id)=>({nicoadId:String(id),userId:1,advertiserName:'公開テスト',adPoint:10,startedAt:now/1000,item:{name:'同名ギフト'}});
const old=require('../rankings/listener-gifts-377.cjs').createListenerGiftStore375(dir,()=>now);old.nico(program,raw(h(1),h(2),h(3),h(4)));old.close();
const events=[{id:'official:1',name:'同名ギフト',point:10,at:now/1000,thumbnail:img},{id:'official:2',name:'同名ギフト',point:11,at:now/1000,thumbnail:img},{id:'official:3',name:'同名ギフト',point:10,at:now/1000-1,thumbnail:img},{id:'official:4',name:'同名ギフト',point:10,at:now/1000,thumbnail:'https://evil.example/flower.png'},{id:'official:9',name:'同名ギフト',point:10,at:now/1000,thumbnail:img}];
fs.writeFileSync(path.join(dir,'nico-official-gift-history-v1.json'),JSON.stringify({schema:1,programs:[{id:program,events},{id:'lv123457',events:[{...events[0],id:'official:2'}]}]}));
const store=require('../rankings/listener-gifts-379.cjs').createListenerGiftStore375(dir,()=>now);
try{
 const detail=store.detail(store.read('nico',30,'points').rows[0].detailToken,1);
 assert.equal(detail.total,4);assert.equal(detail.detailed,4);
 const exact=detail.rows.find(r=>r.thumbnail===img),unknown=detail.rows.find(r=>!r.thumbnail);assert.equal(exact.count,1);assert.equal(unknown.count,3);assert.equal(exact.points,10);
 console.log('Exact local saved receipt backfill: same program, receipt, timestamp, name, points; misses stay unknown; no new donor data PASS');
}finally{store.close();fs.rmSync(dir,{recursive:true,force:true})}

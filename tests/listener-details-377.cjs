'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict');
const {createListenerGiftStore375}=require('../rankings/listener-gifts-377.cjs');
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'listener-detail-test-')),base=Date.UTC(2026,11,25,12,0,0);let now=base;
 const old=require('../rankings/listener-gifts-375.cjs').createListenerGiftStore375(dir,()=>now);
 const h=(id,userId,advertiserName,adPoint,gift='花束')=>({nicoadId:id,advertiserName,userId,adPoint,startedAt:now/1000,item:{name:gift}});
 const raw=histories=>({meta:{status:200},data:{histories}});
 now+=1000;old.nico('lv123456',raw([h('1',10,'公開名A',100),h('2',10,'公開名A',60)]));old.close();
 const store=createListenerGiftStore375(dir,()=>now);
 try{
  let d=store.read('nico',30,'points'),token=d.rows[0].detailToken,detail=store.detail(token,1);
  assert.equal(detail.total,2);assert.equal(detail.missing,2);assert.equal(detail.rows.length,0);
  store.notePrograms([{id:'lv123456',name:'受取A',title:'番組A'},{id:'lv123457',name:'受取B',title:'番組B'}]);
  // Recent official re-observation matches the historic hashed receipt; not counted twice.
  store.nico('lv123456',raw([h('1',10,'公開名A',100)]));
  now+=1000;store.nico('lv123457',raw([h('3',10,'公開名A',200,'星'),h('4',null,'匿名',999)]));
  d=store.read('nico',30,'points');assert.equal(d.rows[0].points,360);detail=store.detail(d.rows[0].detailToken,1);assert.equal(detail.total,3);assert.equal(detail.missing,1);assert.equal(detail.detailed,2);assert.ok(detail.rows.some(r=>r.gift==='花束'&&r.recipient==='受取A'));assert.ok(detail.rows.some(r=>r.gift==='星'&&r.recipient==='受取B'));
  // A subsequently anonymous receipt is deleted, rather than re-associated.
  store.nico('lv123457',raw([h('3',null,'匿名',200,'星')]));
  d=store.read('nico',30,'points');assert.equal(d.rows[0].points,160);detail=store.detail(d.rows[0].detailToken,1);assert.equal(detail.total,2);assert.equal(detail.rows.length,1);
  const {listenerGiftPublic375,listenerGiftDetailPublic377}=await import('../rankings/listener-gifts-public.mjs');const safe=listenerGiftPublic375(d,{platform:'nico',days:30,sort:'points'},now);assert.match(safe.rows[0].detailToken,/^[a-f0-9]{32}$/);const sanitized=listenerGiftDetailPublic377({...detail,rows:detail.rows.map(r=>({...r,userId:999,receipt:'internal',program:'lv123456'}))},1);assert.deepEqual(Object.keys(sanitized.rows[0]),['gift','recipient','title','count','points']);assert.equal(store.detail('invalid',1).status,'unavailable');
  now+=600001;assert.equal(store.detail(token,1).status,'unavailable');
  now=Math.ceil(now/1000)*1000;const add=Array.from({length:100},(_,i)=>h(String(1000+i),1000+i,'公開テスト'+i,1));store.nico('lv123459',raw(add));
  assert.equal(store.read('nico',30,'points',now,1).rows.length,100);assert.equal(store.read('nico',30,'points',now,1).nextPage,2);assert.equal(store.read('nico',30,'points',now,2).rows.length,1);assert.equal(store.read('nico',30,'points',now,2).nextPage,null);
  console.log('Listener details: old aggregate migration, exact re-observation backfill, unknown details, no duplicate, public names, anonymous removal, expiring detail tokens PASS');
 }finally{store.close();fs.rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exit(1)});

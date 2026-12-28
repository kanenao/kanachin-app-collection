'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const {readNicoAnnualGift627,annualGiftResponse627,annualGiftBounds627}=require('../rankings/gift-usage-338.cjs'),old=require('../rankings/listener-gifts-615.cjs'),next=require('../rankings/listener-gifts-627.cjs');
const base=fs.mkdtempSync(path.join(os.tmpdir(),'annual-627-')),A=path.join(base,'archive'),L=path.join(base,'listener');fs.mkdirSync(A);fs.mkdirSync(L);
const stamp=s=>Date.parse(s),boundary=stamp('2027-01-01T00:00:00+09:00'),DAY=86400000;
const hash=i=>i.toString(16).padStart(24,'0'),program='lv123456',rkey=i=>program+':'+hash(i);
const fixture=(key,creator,points,at)=>({key:rkey(key),programId:program,program:'試験番組',creator,kind:'gift',name:'試験ギフト',points,at});
const h=(id,user,name,point,at)=>({nicoadId:String(id),userId:user,advertiserName:name,adPoint:point,startedAt:at/1000,item:{name:'試験ギフト'}}),raw=x=>({meta:{status:200},data:{histories:x}});
let store=null;
(async()=>{try{
 const archive=new DatabaseSync(path.join(A,'ranking-public-archive-v1.sqlite'));archive.exec('CREATE TABLE archive_records(k TEXT PRIMARY KEY,v TEXT NOT NULL)');
 const insert=archive.prepare('INSERT INTO archive_records VALUES(?,?)');
 const receipts=[fixture(1,'u1',900,boundary-1000),fixture(2,'u1',50,boundary),fixture(3,'u1',150,boundary+1000),fixture(4,'c2',200,boundary+1000),fixture(5,null,90,boundary+1000),fixture(6,'u1',1000,boundary+1000),fixture(7,'u1',9999,boundary+DAY),fixture(8,'u1',100,boundary+1000)];
 for(const r of receipts)insert.run('creator-gift-detail-304:x:gift:'+r.key,JSON.stringify(r));
 insert.run('creator-directory-307:nico:u1',JSON.stringify({name:'試験配信者'}));archive.close();
 const ledger=new DatabaseSync(path.join(A,'nico-gift-lifetime-v1.sqlite'));ledger.exec('CREATE TABLE gift_owner254(owner TEXT PRIMARY KEY,name TEXT NOT NULL,at INTEGER NOT NULL); CREATE TABLE gift_receipt254(key TEXT PRIMARY KEY,owner TEXT NOT NULL,program TEXT NOT NULL,user_id TEXT,name TEXT NOT NULL,point INTEGER NOT NULL,at INTEGER NOT NULL,thumbnail TEXT);');
 ledger.prepare('INSERT INTO gift_owner254 VALUES(?,?,?)').run('user:1','試験配信者',boundary+2000);
 const g=ledger.prepare('INSERT INTO gift_receipt254 VALUES(?,?,?,?,?,?,?,?)');g.run(hash(2),'user:1',program,'1','試験ギフト',50,boundary,null);g.run(hash(6),'user:1',program,'1','試験ギフト',1100,boundary+1000,null);g.run(hash(8),'ch:2',program,null,'試験ギフト',100,boundary+1000,null);ledger.close();
 const now=boundary+5000,snapshot=readNicoAnnualGift627(A,now),past=annualGiftResponse627(snapshot,2026,now),curr=annualGiftResponse627(snapshot,2027,now);
 assert.deepEqual(curr.years,[2027,2026]);assert.equal(past.totalPoints,900);assert.equal(curr.totalPoints,490);assert.equal(curr.receiptCount,4);assert.equal(curr.unknownOwnerReceipts,1);assert.equal(curr.unknownOwnerPoints,90);assert.equal(curr.conflictReceipts,2);assert.deepEqual(curr.rows.map(r=>[r.owner,r.points,r.rank]),[['ch:2',200,1],['user:1',200,1]]);assert.equal(curr.rows[1].name,'試験配信者');
 assert.equal(annualGiftResponse627(snapshot,2025,now).totalPoints,null);assert.equal(annualGiftResponse627(snapshot,2025,now).status,'waiting');assert.equal(annualGiftBounds627(2028,now),null);
 const api=await import('../rankings/annual-support-627.mjs');assert.deepEqual(api.annualSupportPublic627(curr,2027,now).rows,curr.rows);assert.equal(api.annualSupportPublic627({...curr,from:boundary-1},2027,now).status,'waiting');
 // Legacy 30-day DB migration, exact same HMAC key and current receipts.
 let time=stamp('2026-12-01T00:00:00+09:00');store=old.createListenerGiftStore375(L,()=>time);
 time=stamp('2026-12-29T12:00:00+09:00');store.nico(program,raw([h(11,1,'試験名1',500,time),h(12,1,'試験名1',100,time),h(13,2,'試験名2',600,time)]),time);
 const key=fs.readFileSync(path.join(L,'listener-gifts-375.key'));store.close();store=next.createListenerGiftStore375(L,()=>time);
 assert.deepEqual(fs.readFileSync(path.join(L,'listener-gifts-375.key')),key);
 let y=store.read('nico',null,'points',time,1,2026);assert.equal(y.observedReceipts,3);assert.equal(y.rows.length,2);assert.equal(y.rows[0].rank,1);assert.equal(y.rows[1].rank,1);assert.equal(y.rows.find(r=>r.name==='試験名1').points,600);
 store.nico(program,raw([h(11,1,'試験名1',500,time)]),time);assert.equal(store.read('nico',null,'points',time,1,2026).observedReceipts,3);
 store.close();store=next.createListenerGiftStore375(L,()=>time);assert.equal(store.read('nico',null,'points',time,1,2026).observedReceipts,3);
 time=boundary-1000;store.nico(program,raw([h(14,1,'試験名1',20,time)]),time);time=boundary;store.nico(program,raw([h(15,1,'試験名新年',300,time)]),time);
 const yp=store.read('nico',null,'points',time,1,2026),yn=store.read('nico',null,'points',time,1,2027);
 assert.equal(yp.rows.find(r=>r.name==='試験名1').points,620);assert.equal(yn.rows.find(r=>r.name==='試験名新年').points,300);assert.deepEqual(yn.availableYears,[2027,2026]);assert.equal(store.detail(yp.rows.find(r=>r.name==='試験名1').detailToken,1,time).total,3);assert.equal(store.detail(yn.rows[0].detailToken,1,time).total,1);
 const pub=await import('../rankings/listener-gifts-public.mjs'),q=pub.listenerGiftQuery375(new URL('https://example.test/api?platform=nico&year=2027&sort=points&page=1'),time);assert.deepEqual(q,{platform:'nico',days:null,year:2027,sort:'points',page:1});assert.equal(pub.listenerGiftQuery375(new URL('https://example.test/api?platform=nico&year=2027&days=30'),time),null);assert.equal(pub.listenerGiftQuery375(new URL('https://example.test/api?platform=kick&year=2027'),time),null);assert.equal(pub.listenerGiftPublic375(yn,q,time).status,'ok');
 // Old raw donor detail is still removed, yearly aggregate remains. An
 // old receipt later made anonymous reduces the annual sum and cannot keep
 // the evidence for the public display name if no other raw name remains.
 time=stamp('2027-02-15T12:00:00+09:00');let oldYear=store.read('nico',null,'points',time,1,2026);
 assert.equal(oldYear.observedReceipts,4);assert.equal(store.detail(oldYear.rows.find(r=>r.name==='試験名1').detailToken,1,time).total,0);
 store.nico(program,raw([{...h(14,1,'試験名1',20,boundary-1000),isAnonymous:true}]),time);oldYear=store.read('nico',null,'points',time,1,2026);
 assert.equal(oldYear.observedReceipts,3);assert.equal(oldYear.unknownNameReceipts,2);assert(!oldYear.rows.some(r=>r.name==='試験名1'));assert.equal(oldYear.rows.find(r=>r.name==='試験名2').points,600);
 // Atomic rollback if annual update fails; no raw or yearly partial receipt.
 const d=new DatabaseSync(path.join(L,'listener-gifts-375.sqlite'));d.exec("CREATE TRIGGER rollback627 BEFORE INSERT ON listener_annual_total627 BEGIN SELECT RAISE(ABORT,'test rollback'); END");
 const before=d.prepare('SELECT COUNT(*) n FROM listener_gift').get().n,annualBefore=d.prepare('SELECT COUNT(*) n FROM listener_annual_receipt627').get().n;
 assert.throws(()=>store.nico(program,raw([h(16,3,'試験名3',800,time)]),time));
 assert.equal(d.prepare('SELECT COUNT(*) n FROM listener_gift').get().n,before);assert.equal(d.prepare('SELECT COUNT(*) n FROM listener_annual_receipt627').get().n,annualBefore);d.exec('DROP TRIGGER rollback627');store.nico(program,raw([h(16,3,'試験名3',800,time)]),time);
 assert.deepEqual(d.prepare('PRAGMA table_info(listener_annual_receipt627)').all().map(x=>x.name),['receipt','year','listener','day','amount']);
 assert(!d.prepare('SELECT receipt FROM listener_annual_receipt627').all().some(x=>x.receipt==='16'));
 assert.equal(d.prepare('SELECT COUNT(*) n FROM listener_gift WHERE at<?').get(time-31*DAY).n,0);
 time=stamp('2028-01-01T00:00:00+09:00');assert.equal(store.read('nico',null,'points',time,1,2026).status,'error');store.read('nico',null,'points',time,1,2027);assert.equal(d.prepare('SELECT COUNT(*) n FROM listener_annual_receipt627 WHERE year=2026').get().n,0);d.close();
 console.log('JST exact boundaries, receipt dedup/conflicts, yearly migration/coverage, anonymization after raw expiry, rollback, retention, detail boundary, public schema PASS');
 }finally{store?.close();fs.rmSync(base,{recursive:true,force:true});}})().catch(e=>{console.error(e);process.exitCode=1});

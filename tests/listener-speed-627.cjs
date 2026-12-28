'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict'),{DatabaseSync}=require('node:sqlite');
const oldModule=require('../rankings/listener-gifts-379.cjs'),newModule=require('../rankings/listener-gifts-627.cjs');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'listener-speed-615-')),DAY=86400000,base=Date.UTC(2026,11,29,14,59,59);let now=base-29*DAY;
let old=null,store=null;
const h=(receipt,id,name,amount,at)=>({nicoadId:String(receipt),userId:id,advertiserName:name,adPoint:amount,startedAt:at/1000,item:{name:'試験ギフト'}});
const raw=histories=>({meta:{status:200},data:{histories}}),projection=d=>({...d,rows:d.rows.map(({detailToken,...r})=>r)});
try{
 old=oldModule.createListenerGiftStore375(dir,()=>now);now=base;const source=[];
 for(let i=1;i<=600;i++){const id=1+i%137,at=base-(i%30)*DAY-(i%5)*1000;source.push(h(i,id,'試験名'+(id%97),i%31,at));}
 source.push(h(9001,9001,'Z最新名',999,base),h(9002,9001,'A最新名',888,base),h(9003,9001,'古い名',1,base-1000),h(9004,9002,'匿名',99999,base),h(9005,9003,'Zero',0,base));
 for(let i=0;i<source.length;i+=100)old.nico('lv123456',raw(source.slice(i,i+100)),now);
 for(let i=1;i<=350;i++){const id=1+i%133,name='Kick試験'+(id%81),at=base-(i%30)*DAY;let p={sender:{user_id:id,username:name},gift:{amount:i%12+1}},kind='kicks.gifted',amount=p.gift.amount;if(i%2===0){p={gifter:{user_id:id,username:name,is_anonymous:false},giftees:[{}]};kind='channel.subscription.gifts';amount=1;}old.kick(kind,p,String(i).padStart(26,'0'),at,amount,now);}
 const cases=[];for(const p of ['nico','kick'])for(const days of [1,7,30])for(const sort of p==='nico'?['points','count']:['kicks','subs','count'])for(const page of [1,2,999])cases.push({p,days,sort,page,expected:projection(old.read(p,days,sort,now,page))});
 old.close();old=null;
 const key=fs.readFileSync(path.join(dir,'listener-gifts-375.key'));
 store=newModule.createListenerGiftStore375(dir,()=>now);
 assert.deepEqual(fs.readFileSync(path.join(dir,'listener-gifts-375.key')),key);
 for(const c of cases){const d=store.read(c.p,c.days,c.sort,now,c.page);assert.deepEqual(projection(d),c.expected);}
 const n=store.read('nico',30,'points'),d=n.rows.find(r=>r.name==='A最新名');assert.equal(d.points,1888);assert.equal(d.count,3);assert.equal(store.detail(d.detailToken,1).total,3);
 assert(!n.rows.some(r=>r.name==='匿名'));assert(n.observedListeners>100);assert(n.nextPage===2);
 // Duplicate data cannot invalidate unrelated queries or create receipts.
 store.nico('lv123456',raw([source[0]]),now);assert.equal(store.read('nico',30,'points'),n);
 const k=store.read('kick',30,'count');store.kick('kicks.gifted',{sender:{user_id:7000,username:'新規'},gift:{amount:5}},'Z'.repeat(26),now,5,now);assert.equal(store.read('nico',30,'points'),n);assert(store.read('kick',30,'count').observedReceipts>k.observedReceipts);
 // A receipt made anonymous must immediately disappear even from a warm cache.
 store.nico('lv123456',raw([{...h(9001,9001,'Z最新名',999,base),isAnonymous:true}]),now);const removed=store.read('nico',30,'points');assert.equal(removed.observedReceipts,n.observedReceipts-1);assert.equal(removed.rows.find(r=>r.name==='A最新名').points,889);
 // New boundary in JST cannot return yesterday's cached range.
 const newDay=store.read('nico',1,'points',base+1000);assert.equal(newDay.from,base+1000);assert.equal(newDay.rows.length,0);
 store.close();store=null;
 const db=new DatabaseSync(path.join(dir,'listener-gifts-375.sqlite'));try{const names=db.prepare("SELECT name FROM sqlite_master WHERE type='index'").all().map(r=>r.name);assert(names.includes('listener_gift_rank_cover615'));assert(names.includes('listener_gift_latest615'));}finally{db.close();}
 const planDb=new DatabaseSync(':memory:');try{planDb.exec('CREATE TABLE listener_gift(receipt TEXT PRIMARY KEY,platform TEXT NOT NULL,listener TEXT NOT NULL,name TEXT NOT NULL,at INTEGER NOT NULL,kind TEXT NOT NULL,amount INTEGER NOT NULL); CREATE INDEX listener_gift_rank_cover615 ON listener_gift(platform,at,listener,kind,amount); CREATE INDEX listener_gift_latest615 ON listener_gift(platform,listener,at DESC,name)');const sourceText=fs.readFileSync(require.resolve('../rankings/listener-gifts-627.cjs'),'utf8'),sql=sourceText.match(/const records=db\.prepare\(`([\s\S]*?)`\)\.all/)[1].replaceAll('${sort}','points'),plan=planDb.prepare('EXPLAIN QUERY PLAN '+sql).all('nico',0,now,'nico',0).map(x=>x.detail).join(' ');assert.match(plan,/COVERING INDEX listener_gift_rank_cover615/);assert.match(plan,/COVERING INDEX listener_gift_latest615/);assert.doesNotMatch(plan,/SCAN latest/);}finally{planDb.close();}
 console.log('Listener aggregation: legacy DB migration, all periods/sorts/pages and ties identical, immediate anonymity removal, duplicate cache retained, JST boundary, detail and key preserved PASS');
}finally{old?.close();store?.close();fs.rmSync(dir,{recursive:true,force:true});}

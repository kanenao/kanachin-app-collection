'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict');
const {createListenerGiftStore375,nicoNamed375,kickNamed375}=require('../rankings/listener-gifts-375.cjs');
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'listener-test-')),base=Date.UTC(2026,11,25,12,0,0);let now=base;const store=createListenerGiftStore375(dir,()=>now);
 const h=(id,userId,advertiserName,adPoint,at=now)=>({nicoadId:id,advertiserName,userId,adPoint,startedAt:at/1000});
 const raw=histories=>({meta:{status:200},data:{histories}});
 try{
  now+=1000;store.nico('lv123456',raw([h('1',10,'公開名A',100),h('2',null,'匿名',99999),h('3',12,'同名',30),h('4',13,'同名',40),h('5',99,'匿名',99999),{...h('6',50,'非公開情報',99999),isAnonymous:true}]));
  now+=1000;store.nico('lv123457',raw([h('1',10,'公開名A改',200),h('2',10,'公開名A改',50),h('3',null,'別名だけ',99999)]));store.nico('lv123457',raw([h('2',10,'公開名A改',50)]));
  let d=store.read('nico',30,'points');assert.equal(d.rows[0].name,'公開名A改');assert.equal(d.rows[0].points,350);assert.equal(d.rows[0].count,3);assert.equal(d.observedReceipts,5);assert.equal(d.rows.filter(x=>x.sameName).length,2);
  assert.equal(store.read('nico',30,'count').rows[0].rank,1);assert.equal(d.complete,false);
  const pub=JSON.stringify(d);for(const x of ['userId','receiptId','listenerKey','非公開情報','別名だけ','匿名','lv123456','公開名A"'])assert.ok(!pub.includes(x),x);
  const actor={user_id:44,username:'PublicKick',is_anonymous:false};const eventId='01ABCDEFGHIJKLMNOPQRSTUVWXYZ'.slice(0,26);assert.equal(eventId.length,26);
  store.kick('channel.subscription.gifts',{gifter:actor,giftees:[{},{}]},eventId,now,2);store.kick('channel.subscription.gifts',{gifter:actor,giftees:[{},{}]},eventId,now,2);
  store.kick('kicks.gifted',{sender:{user_id:44,username:'PublicKick'},gift:{amount:500}},'11ABCDEFGHIJKLMNOPQRSTUVWXYZ'.slice(0,26),now,500);
  store.kick('channel.subscription.gifts',{gifter:{...actor,is_anonymous:true},giftees:[{}]},'21ABCDEFGHIJKLMNOPQRSTUVWXYZ'.slice(0,26),now,1);
  store.kick('channel.subscription.gifts',{gifter:{user_id:100,username:'missing anonymity'},giftees:[{}]},'31ABCDEFGHIJKLMNOPQRSTUVWXYZ'.slice(0,26),now,1);
  store.kick('kicks.gifted',{sender:{user_id:100,username:'hidden'},gift:{amount:999,anonymous:true}},'41ABCDEFGHIJKLMNOPQRSTUVWXYZ'.slice(0,26),now,999);
  d=store.read('kick',30,'kicks');assert.equal(d.rows.length,1);assert.deepEqual(d.rows[0],{name:'PublicKick',rank:1,count:2,kicks:500,subs:2,sameName:false});assert.equal(store.read('kick',30,'subs').rows[0].subs,2);
  assert.equal(nicoNamed375('lv123456',h('1',0,'public',1),now),null);assert.equal(kickNamed375('kicks.gifted',{sender:actor,gift:{amount:200}},eventId,now,100,now),null);
  const {listenerGiftQuery375,listenerGiftPublic375}=await import('../rankings/listener-gifts-public.mjs');const q=listenerGiftQuery375(new URL('https://fixture/api/listener-gifts?platform=kick&days=30&sort=kicks'));assert.equal(listenerGiftQuery375(new URL('https://fixture/?platform=kick&days=30&sort=points')),null);
  let safe=listenerGiftPublic375({...d,rows:d.rows.map(r=>({...r,userId:999,avatar:'private',receipt:'secret'}))},q,now);assert.equal(safe.rows.length,1);assert.deepEqual(Object.keys(safe.rows[0]),['rank','name','count','kicks','subs','sameName']);
  now+=31*86400000;assert.equal(store.read('nico',30,'points').rows.length,0);assert.equal(store.read('kick',30,'kicks').rows.length,0);
  console.log('Listener gifts: public names only, exact account dedup across broadcasters, anonymous excluded, units isolated, no IDs/receipt leakage, 30-day retention PASS');
 }finally{store.close();fs.rmSync(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});

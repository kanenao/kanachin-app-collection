'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{DatabaseSync}=require('node:sqlite'),{readNicoGiftUsage338,readKickGiftUsage338}=require('../rankings/gift-usage-338.cjs');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'giftusage338-')),now=Date.now(),archive=new DatabaseSync(path.join(dir,'ranking-public-archive-v1.sqlite')),ledger=new DatabaseSync(path.join(dir,'nico-gift-lifetime-v1.sqlite')),kick=new DatabaseSync(':memory:');
try{
 archive.exec('CREATE TABLE archive_records(k TEXT PRIMARY KEY,v TEXT NOT NULL)');ledger.exec('CREATE TABLE gift_receipt254(key TEXT PRIMARY KEY,owner TEXT,program TEXT,user_id TEXT,name TEXT,point INTEGER,at INTEGER,thumbnail TEXT); CREATE TABLE gift_owner254(owner TEXT PRIMARY KEY,name TEXT,at INTEGER)');
 const insert=archive.prepare('INSERT INTO archive_records VALUES(?,?)'),gift=(id,key,name,points,at,kind='gift')=>({key:id+':'+key,kind,programId:id,program:'配信者',name,points,at,thumbnail:null});
 const a=gift('lv123456','a'.repeat(24),'花束',500,now-1000),b=gift('lv123456','b'.repeat(24),'花束',100,now-86400000),c=gift('lv123457','c'.repeat(24),'ハート',50,now-2000),bad={...c,kind:'support',points:999999};
 for(const [i,r] of [a,b,c,bad].entries())insert.run('creator-gift-detail-304:u1:'+r.kind+':'+r.at+':'+i,JSON.stringify(r));
 ledger.prepare('INSERT INTO gift_owner254 VALUES(?,?,?)').run('user:1','配信者',now);
 ledger.prepare('INSERT INTO gift_receipt254 VALUES(?,?,?,?,?,?,?,?)').run('a'.repeat(24),'user:1','lv123456','1','花束',500,now-1000,'https://secure-dcdn.cdn.nimg.jp/nicoad/res/nage/thumbnail/flower.png');
 ledger.prepare('INSERT INTO gift_receipt254 VALUES(?,?,?,?,?,?,?,?)').run('d'.repeat(24),'user:1','lv123456','1','サンタ',3000,now-4000,null);
 let d=readNicoGiftUsage338(dir,now);assert.equal(d.totalCount,4);assert.equal(d.totalPoints,3650);assert.equal(d.rows[0].name,'花束');assert.equal(d.rows[0].count,2);assert.equal(d.recent[0].count,2);assert.match(d.recent[0].thumbnail,/flower/);assert.equal(d.firstAt,now-86400000);assert(!JSON.stringify(d).includes('user:1'));assert.equal(d.recent.length,4);
 kick.exec('CREATE TABLE gift_daily(bid INTEGER,kind TEXT,day TEXT,total INTEGER,events INTEGER)');const k=kick.prepare('INSERT INTO gift_daily VALUES(?,?,?,?,?)');k.run(1,'kicks.gifted','2026-12-01',300,2);k.run(2,'kicks.gifted','2026-12-02',500,3);k.run(1,'channel.subscription.gifts','2026-12-02',7,1);k.run(1,'chat.message.sent','2026-12-02',999,999);
 d=readKickGiftUsage338(kick,{events:[{slug:'fixture',kind:'kicks',at:now-2,amount:100}]},now);assert.equal(d.totalCount,6);assert.equal(d.rows[0].count,5);assert.equal(d.rows[0].amount,800);assert.equal(d.rows[1].amount,7);assert.equal(d.recent[0].count,5);
 console.log('Gift usage: local ledger + archive dedup, old receipts, no advertising or sender, Kick units/events separated PASS');
}finally{archive.close();ledger.close();kick.close();fs.rmSync(dir,{recursive:true,force:true});}

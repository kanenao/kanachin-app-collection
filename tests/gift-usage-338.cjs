'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path'),{DatabaseSync}=require('node:sqlite'),{readNicoGiftUsage338,readKickGiftUsage338,readNicoGiftDetail339,pageGiftUsage339,pageGiftDetail339,giftRankMoves339,readKickGiftUsageFile338,readKickGiftDetail339}=require('../rankings/gift-usage-338.cjs');
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'giftusage338-')),now=Date.now(),archive=new DatabaseSync(path.join(dir,'ranking-public-archive-v1.sqlite')),ledger=new DatabaseSync(path.join(dir,'nico-gift-lifetime-v1.sqlite')),kick=new DatabaseSync(':memory:');
try{
 archive.exec('CREATE TABLE archive_records(k TEXT PRIMARY KEY,v TEXT NOT NULL)');ledger.exec('CREATE TABLE gift_receipt254(key TEXT PRIMARY KEY,owner TEXT,program TEXT,user_id TEXT,name TEXT,point INTEGER,at INTEGER,thumbnail TEXT); CREATE TABLE gift_owner254(owner TEXT PRIMARY KEY,name TEXT,at INTEGER)');
 const insert=archive.prepare('INSERT INTO archive_records VALUES(?,?)'),gift=(id,key,name,points,at,kind='gift')=>({key:id+':'+key,kind,creator:id==='lv123456'?'u1':'u2',programId:id,program:'配信者',name,points,at,thumbnail:null});
 const a=gift('lv123456','a'.repeat(24),'花束',500,now-1000),b=gift('lv123456','b'.repeat(24),'花束',100,now-86400000),c=gift('lv123457','c'.repeat(24),'ハート',50,now-2000),bad={...c,kind:'support',points:999999};
 for(const [i,r] of [a,b,c,bad].entries())insert.run('creator-gift-detail-304:u1:'+r.kind+':'+r.at+':'+i,JSON.stringify(r));
 ledger.prepare('INSERT INTO gift_owner254 VALUES(?,?,?)').run('user:1','配信者',now);
 ledger.prepare('INSERT INTO gift_receipt254 VALUES(?,?,?,?,?,?,?,?)').run('a'.repeat(24),'user:1','lv123456','1','花束',500,now-1000,'https://secure-dcdn.cdn.nimg.jp/nicoad/res/nage/thumbnail/flower.png');
 ledger.prepare('INSERT INTO gift_receipt254 VALUES(?,?,?,?,?,?,?,?)').run('d'.repeat(24),'user:1','lv123456','1','サンタ',3000,now-4000,null);
 let d=readNicoGiftUsage338(dir,now);assert.equal(d.totalCount,4);assert.equal(d.totalPoints,3650);assert.equal(d.rows[0].name,'花束');assert.equal(d.rows[0].count,2);assert.equal(d.recent[0].count,2);assert.equal(d.recent[0].key,a.key);assert.equal(d.recent[0].creatorName,'配信者');assert.equal(d.recent[0].giftTotalPoints,600);assert.match(d.recent[0].thumbnail,/flower/);assert.equal(d.firstAt,now-86400000);assert(!JSON.stringify(d).includes('user:1'));assert.equal(d.recent.length,4);
 insert.run('creator-record-292:nico:u1:000000000123456',JSON.stringify({title:'料理の番組',name:'受取配信者'}));
 let detail=readNicoGiftDetail339(dir,'花束',now);assert.equal(detail.totalCount,2);assert.equal(detail.totalPoints,600);assert.equal(detail.creatorCount,1);assert.equal(detail.creators[0].rank,1);assert.equal(detail.programs[0].title,'料理の番組');assert.equal(detail.programs[0].name,'受取配信者');assert.equal(detail.programs[0].id,'lv123456');
 assert.equal(d.recent[0].rank,1);assert.equal(d.recent[0].received,2);assert.equal(d.rows[0].creatorCount,1);assert.equal(d.rows[0].programCount,1);assert.equal(d.rows[0].unknownCreatorPrograms,0);
 assert.equal(giftRankMoves339(d,{recent:[{creator:'u1',name:'花束',rank:3}]}).recent[0].move,'UP');assert.equal(giftRankMoves339(d,d).recent[0].move,'KEEP');assert.equal(giftRankMoves339(d,null).recent[0].move,null);
 // Count distinct saved programs, not receipts, and deduplicate the same creator
 // across multiple programs. Conflicting or missing IDs cannot create people.
 const extra=[
  {...gift('lv123458','e'.repeat(24),'花束',10,now-2),creator:'u1'},
  {...gift('lv123459','f'.repeat(24),'花束',10,now-3),creator:'u2'},
  {...gift('lv123460','1'.repeat(24),'花束',10,now-4),creator:null},
  {...gift('lv123461','2'.repeat(24),'花束',10,now-5),creator:'u1'},
  {...gift('lv123461','3'.repeat(24),'花束',10,now-6),creator:'u2'},
  {...gift('lv123462','4'.repeat(24),'花束',10,now-7),creator:'u0'}
 ];for(const [i,r] of extra.entries())insert.run('creator-gift-detail-304:u1:gift:extra'+i,JSON.stringify(r));
 const coverage=readNicoGiftUsage338(dir,now).rows.find(r=>r.name==='花束'),full=readNicoGiftDetail339(dir,'花束',now);
 assert.equal(coverage.count,8);assert.equal(coverage.creatorCount,2);assert.equal(coverage.programCount,6);assert.equal(coverage.unknownCreatorPrograms,3);
 for(const key of ['creatorCount','programCount','unknownCreatorPrograms'])assert.equal(coverage[key],full[key]);
 const summon={...gift('lv123456','0'.repeat(24),'クリスマス召喚獣',50000,now-5000)};insert.run('creator-gift-detail-304:u1:gift:summon',JSON.stringify(summon));ledger.prepare('INSERT INTO gift_receipt254 VALUES(?,?,?,?,?,?,?,?)').run('0'.repeat(24),'user:1','lv123456','1','クリスマス召喚獣',50000,now-5000,'https://ir.cdn.nimg.jp/res/nage/thumbnail/bahamut_xmas.png');
 const saved=readNicoGiftUsage338(dir,now);assert.equal(saved.summons342.length,1);assert.equal(saved.summons342[0].key,summon.key);assert.equal(saved.summons342[0].point,50000);assert.equal(saved.summons342[0].status,'observed');assert.match(saved.summons342[0].thumbnail,/bahamut_xmas/);
 const fake={platform:'nico',rows:Array.from({length:1001},(_,i)=>({name:'gift'+i,count:1001-i,points:i===1000?1e8:i})),types:1001};
 assert.equal(pageGiftUsage339(fake,'points',1).rows[0].name,'gift1000');assert.equal(pageGiftUsage339(fake,'count',6).rows.length,1);assert.equal(pageGiftUsage339(fake,'count',6).nextPage,null);
 const before={status:'ok',platform:'nico',checkedAt:now-30000,rows:[{name:'A',count:20,points:200},{name:'B',count:10,points:400},{name:'C',count:1,points:1}],recent:[]};
 const next={status:'ok',platform:'nico',checkedAt:now,rows:[{name:'A',count:21,points:500},{name:'B',count:22,points:420},{name:'C',count:2,points:2}],recent:[{name:'B',rank:99,creator:'u1'}]};
 const moved=giftRankMoves339(next,before),byName=new Map(moved.rows.map(r=>[r.name,r]));
 assert.deepEqual(byName.get('B').typeCountRank350,{rank:1,previousRank:2,move:'UP'});assert.equal(byName.get('A').typeCountRank350.move,'DOWN');assert.equal(byName.get('C').typeCountRank350.move,'KEEP');assert.equal(byName.get('A').typePointsRank350.move,'UP');assert.equal(moved.recent[0].typeCountRank350.rank,1);assert.equal(moved.recent[0].rank,99);
 assert.equal(pageGiftUsage339(moved,'count',2,1).rows[0].typeCountRank350.rank,2);assert.equal(giftRankMoves339(next,null).rows[0].typeCountRank350.move,null);assert.equal(giftRankMoves339(next,{...before,checkedAt:now-700000}).rows[0].typeCountRank350.move,null);
 assert.equal(pageGiftDetail339({creators:[1,2],programs:[1,2]},1,2,1).programs[0],2);
 kick.exec('CREATE TABLE gift_daily(bid INTEGER,kind TEXT,day TEXT,total INTEGER,events INTEGER)');const k=kick.prepare('INSERT INTO gift_daily VALUES(?,?,?,?,?)');k.run(1,'kicks.gifted','2026-12-01',300,2);k.run(2,'kicks.gifted','2026-12-02',500,3);k.run(1,'channel.subscription.gifts','2026-12-02',7,1);k.run(1,'chat.message.sent','2026-12-02',999,999);
 d=readKickGiftUsage338(kick,{events:[{slug:'fixture',kind:'kicks',at:now-2,amount:100}]},now);assert.equal(d.totalCount,6);assert.equal(d.rows[0].count,5);assert.equal(d.rows[0].amount,800);assert.equal(d.rows[1].amount,7);assert.equal(d.recent[0].count,5);
 const scopedDir=path.join(dir,'kick-webhook-'+require('node:crypto').createHash('sha256').update(process.env.KICK_CLIENT_ID||'unset').digest('hex').slice(0,12));fs.mkdirSync(scopedDir);const scoped=new DatabaseSync(path.join(scopedDir,'kick-webhook.sqlite'));scoped.exec('CREATE TABLE gift_daily(bid INTEGER,kind TEXT,day TEXT,total INTEGER,events INTEGER);CREATE TABLE kick_gift_rank_names143(bid INTEGER,slug TEXT)');scoped.prepare('INSERT INTO gift_daily VALUES(?,?,?,?,?)').run(1,'kicks.gifted','2026-12-24',80,3);scoped.prepare('INSERT INTO kick_gift_rank_names143 VALUES(?,?)').run(1,'fixture');scoped.close();assert.equal(readKickGiftUsageFile338(dir,now).totalCount,3);const kd=readKickGiftDetail339(dir,'Kicksギフト',now);assert.equal(kd.creators[0].slug,'fixture');assert.equal(kd.programCount,null);
 console.log('Gift usage: local ledger + archive dedup, old receipts, no advertising or sender, Kick units/events separated PASS');
}finally{archive.close();ledger.close();kick.close();fs.rmSync(dir,{recursive:true,force:true});}

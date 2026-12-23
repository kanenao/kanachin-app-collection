'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {sqliteArchive308}=require('../rankings/home-archive.cjs'),{createRecovery315,giftRecords315}=require('../rankings/downtime-recovery.cjs');
(async()=>{
 const m=Object.assign({},...await Promise.all(['creator-history','creator-search','creator-gift-archive','creator-gifts'].map(n=>import('../rankings/'+n+'.mjs'))));
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'downtime315-')),from=Date.parse('2026-12-23T12:45:00Z'),to=Date.parse('2026-12-23T13:14:00Z'),start=from-3600000;let now=to+600000;
 let db=sqliteArchive308(dir);const p='lv123456',owner='u123',key='creator-record-292:nico:'+owner+':'+p.slice(2).padStart(15,'0');
 await db.storage.put(key,{platform:'nico',creator:owner,program:p,title:'試験公開番組',startedAt:start,lastSeen:from-60000});
 const gift=(id,at,name='公開ギフト')=>({nicoadId:id,startedAt:at/1000,adPoint:500,item:{name,thumbnailUrl:'https://secure-dcdn.cdn.nimg.jp/nicoad/res/nage/thumbnail/sample.png'},privateSender:'not copied'});
 const history={meta:{status:200},data:{nextCount:0,histories:[gift(1,to-1000),gift(2,from-1000),gift(3,to+1000)]}};
 const job={creator:owner,program:p,startedAt:start,from,to,title:'番組'};const actual=giftRecords315(history,job,now);assert.equal(actual.records.length,1);assert.equal(actual.records[0].at,to-1000);assert.equal(actual.records[0].points,500);assert.equal(actual.records[0].privateSender,undefined);assert.equal(actual.partial,false);assert.equal(giftRecords315({...history,data:{nextCount:30,histories:[gift(1,to-1000)]}},job,now).partial,true);
 const official={meta:{status:200},data:{hasNext:false,programsList:[{id:{value:'lv234567'},publicStatus:0,programProvider:{type:'USER',programProviderId:{value:'123'},name:'公開人物'},program:{title:'停止中番組',schedule:{beginTime:{seconds:(from+1000)/1000},endTime:{seconds:(to-1000)/1000},status:'ENDED'}},statistics:{viewers:{value:44},comments:{value:12}}}]}};
 let calls=[];const fetcher=async u=>{calls.push(String(u));assert.ok(!String(u).includes('workers.dev'));if(String(u).includes('user-broadcast-history'))return new Response(JSON.stringify(official));if(String(u).includes('totalGiftPoint')){assert.ok(String(u).includes('/v1/contents/'));return new Response(JSON.stringify({meta:{status:200},data:{totalPoint:900}}));}return new Response(JSON.stringify(history));};
 let r=createRecovery315(db,m,{fetcher,clock:()=>now});await r.observe({});assert.equal(r.health().pending,2);
 await r.pump();assert.equal(r.health().receipts,1);assert.equal(r.health().pending,2);
 let got=await m.readGiftDetails304(db.storage,owner,null,'gift');assert.equal(got.records.length,1);assert.equal(got.records[0].recovered315,true);assert.equal(got.records[0].points,500);assert.equal(got.records[0].at,to-1000);
 // persisted queue resumes after restart; official programme fully within gap is saved without a fabricated ranking.
 db.close();db=sqliteArchive308(dir);r=createRecovery315(db,m,{fetcher,clock:()=>now});await r.observe({});now+=15001;await r.pump();const saved=await r.read('nico',owner);assert.equal(saved.status,'ok');assert.equal(saved.rows[0].program,'lv234567');assert.equal(saved.rows[0].ranking,undefined);assert.equal(saved.rows[0].comments,12);assert.equal(saved.rows[0].visitors,44);
 now+=15001;await r.pump();const support=await m.readGiftDetails304(db.storage,owner,null,'support');assert.equal(support.records[0].points,900);assert.ok(support.records[0].at>to);assert.equal(support.records[0].rank,undefined);
 assert.ok(calls.every(x=>x.startsWith('https://api.gift.nicovideo.jp/')||x.startsWith('https://live.nicovideo.jp/')));assert.equal((await m.readGiftDetails304(db.storage,owner,null,'gift')).records.length,1);
 // future gap is only queued on actual frame resumption, not inferred from a stale reading.
 now+=180001;await r.observe({nico:{entries:[{}],fetchedAt:new Date(now).toISOString()}});now+=360000;await r.observe({nico:{entries:[{}],fetchedAt:new Date(now).toISOString()}});assert.equal(r.health().latestGap.platform,'nico');
 db.close();console.log('Downtime recovery: timestamped official gifts, exact identity, persisted queue restart, official post-recovery total, found ended programme, no fake rank, bounded source queries passed');
})().catch(e=>{console.error(e);process.exitCode=1;});

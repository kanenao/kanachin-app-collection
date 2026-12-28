'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
if(!process.argv[2])throw Error('candidate code directory required');const dir=path.resolve(process.argv[2]);
const data=fs.mkdtempSync(path.join(os.tmpdir(),'still650-'));process.env.RANKING_DATA_DIR=data;process.env.RANKING_OFFLINE_TEST='1';
let now=Date.now();const realNow=Date.now;Date.now=()=>now;const startedAt=new Date(now-120000).toISOString();
const img=require(path.join(dir,'image-relay.cjs'));
const kick={id:'fixturekick',startedAt,kickChannelId:'12345',thumbnail:'https://web.kick.com/api/v1/channels/12345/thumbnail.jpeg?height=360'};
const nico={id:'lv123456',startedAt,thumbnail:'https://asset1.dlive.nicovideo.jp/abcd/0123456789abcdef01234567/screenshot/1/thumbnail-320x180/screenshot.jpg'};
const unsafe={...kick,thumbnail:'https://web.kick.com/api/v1/channels/98765/thumbnail.jpeg?height=360'};
const jpeg=i=>Buffer.from([255,216,255,i,1,2,3,4,5,6,7,8,9,10,255,217]);
(async()=>{try{
 assert.equal(img.officialHistoryCandidate650('kick',kick),kick.thumbnail);assert.equal(img.kickVerifiedStill650(kick,kick.thumbnail),true);assert.equal(img.kickVerifiedStill650(kick,unsafe.thumbnail),false);assert.equal(img.officialHistoryCandidate650('kick',unsafe),'');assert.equal(img.officialHistoryCandidate650('kick',{...kick,kickChannelId:null}),'');assert.equal(img.officialHistoryCandidate650('kick',{...kick,held:true}),'');assert.equal(img.officialHistoryCandidate650('niconico',nico),nico.thumbnail);
 assert.equal(img.previewCacheTtl208(false,true,'kick',kick,{source:kick.thumbnail}),60000);
 let calls=[];const relay=img.createImageRelay(async url=>{calls.push(String(url));return new Response(jpeg(calls.length),{headers:{'Content-Type':'image/jpeg'}})});
 assert.equal(await relay.getOfficialHistory650('kick',unsafe),null);assert.equal(calls.length,0);
 const start=now;await relay.getOfficialHistory650('kick',kick);assert.equal(calls.length,1);assert.equal(img.thumbHistory175.list('kick',kick).frames[0].sourceKind,'official-live-thumbnail');assert.equal(img.thumbHistory175.list('kick',kick).frames[0].at,start);
 now+=59000;await relay.getOfficialHistory650('kick',kick);assert.equal(calls.length,1);assert.equal(img.thumbHistory175.list('kick',kick).total,1);
 now+=1000;await relay.getOfficialHistory650('kick',kick);assert.equal(calls.length,2);assert.equal(img.thumbHistory175.list('kick',kick).total,2);assert.equal(img.thumbHistory175.list('kick',kick).lastAt,now);
 await relay.getOfficialHistory650('niconico',nico);assert.equal(calls.length,3);assert.equal(img.thumbHistory175.list('niconico',nico).frames[0].sourceKind,'official-live-thumbnail');
 let refused=0;const throttle=img.createImageRelay(async()=>{refused++;return new Response(null,{status:429,headers:{'Retry-After':'120'}})});
 await throttle.getOfficialHistory650('kick',kick);assert.equal(refused,1);now+=61000;await throttle.getOfficialHistory650('kick',kick);assert.equal(refused,1);
 const snap={niconicoStale:false,kickStale:false,niconico:Array.from({length:66},(_,i)=>({...nico,id:'lv'+(234000+i)})),kick:Array.from({length:50},(_,i)=>({...kick,id:'stream'+i}))};
 const attempts=[];let state=false,flight=0,peak=0;
 const fakeRelay={officialHistoryCandidate650:()=>true,getOfficialHistory650:async(k,r)=>{flight++;peak=Math.max(peak,flight);attempts.push({k,id:r.id,now});await Promise.resolve();flight--;}};
 const run=img.createWarmOfficial650(()=>snap,fakeRelay,()=>state,()=>now,()=>0);let t0=now;
 for(let i=0;i<40;i++){const delay=await run();assert.ok(delay===1500||delay===2000);now+=delay;}
 assert.equal(new Set(attempts.map(a=>a.k+'|'+a.id)).size,116);assert.equal(peak,3);assert.ok(attempts.every(a=>a.now-t0<60000));
 const prior=attempts.length;snap.kickStale=true;state=true;assert.equal(await run(),10000);assert.equal(attempts.length,prior);state=false;now+=60000;await run();assert.ok(attempts.slice(prior).every(a=>a.k==='niconico'));
 console.log('official still exact verified identity, timestamp, TTL, 429 pause, 116-slot bounded fair sweep PASS');
 }finally{Date.now=realNow;img.thumbHistory175.close();fs.rmSync(data,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1});

'use strict';
// Real loopback HTTP and filesystem; model calls are injected fakes.
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path');
const {createBridgeRunner,fetchSnapshot,writeAtomic,readJson}=require('../ranking-research/home-ai-bridge-runner.cjs');
const {createReviewService}=require('../ranking-research/live-review-service.cjs');
const {createReviewQueue}=require('../ranking-research/live-review-queue.cjs');
(async()=>{
 let now=1800000000000,startedAt=now-600000,reads=0,release,finish;
 const row={id:'slug',kickBroadcasterId:'456',kickStreamId:'1234',startedAt,viewers:50,chatPartial:false,chatWindowSeconds:10,chatCounts:{10:12},chatSampledAt:now,activePartial:false,activeWindowSeconds:600,activeUsers:5,activeSampledAt:now};
 let upstream={status:'ok',kickStale:false,kickFetchedAt:now,kick:[row]};
 const clip={platform:'kick',channelId:'456',streamId:'1234',startedAt,observedAt:now,captureStart:now-10000,captureEnd:now,transcriptAllowed:true,audioPath:'fixture.wav'};
 let policy={schema:1,generatedAt:now,permissions:[{platform:'kick',channelId:'456',editorialAllowed:true,transcriptAllowed:true}],clips:[clip]};
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'live-ai-e2e-')),file=path.join(dir,'input.json');
 const source=http.createServer((req,res)=>{if(req.url!=='/api/rankings'){res.writeHead(404);return res.end();}res.setHeader('Content-Type','application/json');res.end(JSON.stringify(upstream));});
 let service;
 try{
  await new Promise((r,j)=>{source.once('error',j);source.listen(0,'127.0.0.1',r);});
  const bridge=createBridgeRunner({clock:()=>now,loadSnapshot:()=>fetchSnapshot(source.address().port),loadPolicy:async()=>policy,write:x=>writeAtomic(file,x)});
  const entered=new Promise(r=>{finish=r;});
  const queue=createReviewQueue({clock:()=>now,transcribe:async()=>{reads++;await new Promise(r=>{release=r;finish();});return {schema:1,durationMs:10000,segments:[{id:'s1',startMs:0,endMs:5000,text:'private fixture'}]};},analyze:async x=>({status:'review-required',publicationStatus:'review-required',platform:x.platform,channelId:x.channelId,streamId:x.streamId,startedAt:x.startedAt,observedAt:x.observedAt,generatedAt:now,summary:'ゲームの説明。',category:'ゲーム',evidence:[{id:'s1'}]})});
  assert.equal((await bridge.tick()).clips,1);
  service=createReviewService({queue,load:()=>readJson(file),html:'<title>Private review</title>',clock:()=>now,pollMs:60000});
  const base='http://127.0.0.1:'+(await service.start(0));await entered;
  now+=5000;upstream={...upstream,kickFetchedAt:now,kick:[{...row,chatSampledAt:now,activeSampledAt:now}]};
  await bridge.tick();await service.refresh();release();
  let output;for(let i=0;i<100;i++){output=await(await fetch(base+'/api/review')).json();if(output.analyses?.length)break;await new Promise(r=>setTimeout(r,10));}
  assert.equal(output.analyses.length,1);assert.equal(output.analyses[0].observedAt,clip.observedAt);assert.equal(reads,1);assert.ok(!JSON.stringify(output).includes('private fixture'));assert.ok(!JSON.stringify(output).includes('fixture.wav'));
  policy={...policy,permissions:[]};await bridge.tick();await service.refresh();output=await(await fetch(base+'/api/review')).json();assert.equal(output.analyses.length,0);
  now+=60001;assert.equal((await fetch(base+'/api/review')).status,503);
  console.log('End-to-end: upstream HTTP → bridge → atomic input → AI queue → local review HTTP; revocation and expiry PASS');
 }finally{if(release)release();if(service)await service.close();if(source.listening)await new Promise(r=>source.close(r));await fs.rm(dir,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});

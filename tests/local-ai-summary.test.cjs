'use strict';
const assert=require('node:assert/strict');
const {createLocalSummarizer,prepare}=require('../ranking-research/local-ai-summary.cjs');
let now=1800000000000;
const input={platform:'kick',channelId:'123',streamId:'live1',startedAt:now-600000,observedAt:now,editorialAllowed:true,transcriptAllowed:true,segments:[{id:'s1',from:now-10000,to:now,text:'ゲームの攻略方法を説明しています'}]};
const output={summary:'ゲームの攻略方法について話している。',category:'ゲーム',evidenceIds:['s1']};
const response=raw=>({ok:true,body:new ReadableStream({start(c){c.enqueue(Buffer.from(JSON.stringify({done:true,done_reason:'stop',message:{content:JSON.stringify(raw)}})));c.close();}})});
(async()=>{
 let calls=0,mode='ok',release;
 const worker=createLocalSummarizer({model:'test-local:7b',clock:()=>now,fetcher:async(url,opts)=>{
  calls++;assert.equal(url,'http://127.0.0.1:11434/api/chat');assert.equal(opts.redirect,'error');
  const b=JSON.parse(opts.body);assert.equal(b.stream,false);assert.equal(b.options.num_ctx,4096);assert.ok(b.format.properties.evidenceIds);assert.equal(JSON.parse(b.messages[1].content).transcript[0].id,'s1');
  if(mode==='blocked')return {ok:false};
  if(mode==='pending')await new Promise(r=>{release=r;});
  return response(mode==='bad'?{...output,evidenceIds:['fake']}:output);
 }});
 assert.equal((await worker.analyze({...input,editorialAllowed:false})).status,'insufficient-or-not-authorized');assert.equal(calls,0);
 assert.equal(prepare({...input,segments:[{...input.segments[0],from:input.startedAt-1}]},now),null);
 assert.equal(prepare({...input,segments:[...input.segments,...input.segments]},now),null);
 const a=await worker.analyze(input);assert.equal(a.status,'review-required');assert.equal(a.evidence[0].id,'s1');assert.equal(a.publicationStatus,'review-required');
 assert.equal((await worker.analyze(input)).status,'busy-or-paced');
 now+=30000;mode='bad';assert.equal((await worker.analyze(input)).status,'invalid-model-output');
 now+=30000;mode='blocked';assert.equal((await worker.analyze(input)).status,'model-unavailable');
 now+=30000;mode='pending';const p=worker.analyze(input);assert.equal((await worker.analyze(input)).status,'busy-or-paced');now+=180001;release();assert.equal((await p).status,'expired');
 assert.throws(()=>createLocalSummarizer({model:'something-cloud'}));assert.throws(()=>createLocalSummarizer({model:'https://evil.invalid'}));
 console.log('Local AI: authorization, prompt format, evidence IDs, pacing, timeout configuration and expiry PASS');
})().catch(e=>{console.error(e);process.exitCode=1});

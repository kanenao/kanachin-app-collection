'use strict';
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const {createReviewServer,readPrivateView,start}=require('../tools/live-ai-review-server.cjs');
const {evidence,validateDraft}=require('../tools/live-ai-analysis.cjs');
(async()=>{
 const token='test-token-012345678901234567890123456789',auth='Basic '+Buffer.from('admin:'+token).toString('base64'),now=1800000000000;
 const draft=validateDraft({summary:'観測値の要約',reason:'コメント観測',scores:{content:null,comments:12,interaction:null,viewers:null,change:null,support:null},references:['commentDelta']},evidence({platform:'nico',id:'lv12345',title:'試験配信',observedAt:now,startedAt:now-60000,stale:false,metrics:{commentDelta:12}},now),'test',now);
 draft.journalism={coverage:['comments','audio','video'],intervals:Object.fromEntries(['comments','audio','video'].map(k=>[k,{from:now-60000,to:now}])),newspaper:{headline:'新聞確認見出し',body:'新聞確認本文'},news:{category:'視聴者の反応',headline:'速報確認見出し',body:'速報確認本文',reason:'コメント観測',references:['comments']}};const {reviewCandidates}=require('../tools/live-ai-approved-export.cjs');
 let data={schema:1,publication:'review-required',sourceStatus:'ok',checkedAt:now,lastGood:now,model:'test',drafts:[draft]},clock=now,reads=0;
 assert.equal(start({}),null);assert.throws(()=>createReviewServer({dir:'.',token:'short'}));
 const s=createReviewServer({dir:'.',token,clock:()=>clock,read:async()=>{reads++;return data;}});
 await new Promise((resolve,reject)=>{s.once('error',reject);s.listen(0,'127.0.0.1',resolve);});
 try{
  const port=s.address().port,host='127.0.0.1:'+port;
  const req=(headers={},method='GET',url='/')=>new Promise((resolve,reject)=>{const q=http.request({host:'127.0.0.1',port,path:url,method,headers},r=>{let body='';r.setEncoding('utf8');r.on('data',v=>body+=v);r.on('end',()=>resolve({status:r.statusCode,body,headers:r.headers}));});q.on('error',reject);q.end();});
  assert.equal((await req()).status,401);assert.equal((await req({Authorization:'Basic YQ=='})).status,401);
  assert.equal((await req({Host:'evil.example',Authorization:auth})).status,403);
  assert.equal((await req({Authorization:auth,Origin:'https://evil.example'})).status,403);
  assert.equal((await req({Authorization:auth,'Sec-Fetch-Site':'cross-site'})).status,403);
  assert.equal((await req({Authorization:auth},'POST')).status,405);
  assert.equal((await req({Authorization:auth},'GET','/live-ai-drafts.json')).status,404);assert.equal(reads,0);
  const good=await req({Authorization:auth,Host:host});assert.equal(good.status,200);assert.match(good.body,/試験配信/);assert.match(good.body,/新聞確認本文/);assert.match(good.body,/速報確認本文/);assert.ok(good.body.includes(reviewCandidates(data,now)[0].digest));assert.match(good.body,/観測区間・承認対象/);assert.match(good.body,/http-equiv="refresh" content="15"/);assert.match(good.headers['cache-control'],/no-store/);assert.equal(good.headers['x-frame-options'],'DENY');assert.equal(good.headers['access-control-allow-origin'],undefined);
  assert.equal((await req({Authorization:auth},'HEAD')).body,'');
  clock=now+90001;const stale=await req({Authorization:auth});assert.doesNotMatch(stale.body,/試験配信|新聞確認本文|速報確認本文/);
  data=null;assert.match((await req({Authorization:auth})).body,/取得状態：未取得/);
 }finally{await new Promise(resolve=>s.close(resolve));}
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),'live-ai-review-'));
 try{const file=path.join(dir,'live-ai-drafts.json');await fs.writeFile(file,'{"status":"ok"}');assert.deepEqual(await readPrivateView(dir),{status:'ok'});await fs.writeFile(file,Buffer.alloc(8*1024*1024+1));await assert.rejects(()=>readPrivateView(dir));}finally{await fs.rm(dir,{recursive:true,force:true});}
 console.log('Private live AI review: loopback auth, host/origin, no raw API, auto refresh, stale and bounded read passed');
})().catch(e=>{console.error(e);process.exitCode=1;});

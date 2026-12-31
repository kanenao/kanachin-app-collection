import {strict as assert} from 'node:assert';
import fs from 'node:fs';
import editorialEnabledFixture803 from './editorial-enabled-fixture-803.cjs';
import vm from 'node:vm';
import {reportSessions,reportStore,reportRoute,composeReport} from '../rankings/live-reporter.mjs';
import {recentComments,reportComments,readNicoSample} from '../rankings/report-comments.mjs';
const now=Date.now(),start=now-180000,from=now-12000;
const frame={home:true,status:'ok',fetchedAt:new Date(now).toISOString(),entries:[{id:'lv123456',name:'取材テスト',title:'テスト配信',startedAt:new Date(start).toISOString(),visitors:10}]};
const [show]=reportSessions({nico:frame},now);
assert.equal(show.start,start);
assert.deepEqual(reportSessions({nico:{...frame,stale:true}},now),[]);
assert.deepEqual(reportSessions({nico:{...frame,entries:[{...frame.entries[0],held:true}]}},now),[]);
const source=fs.readFileSync('rankings/live-reporter.html','utf8');
const pcm=vm.runInNewContext(source.slice(source.indexOf('function wav('),source.indexOf('function frame('))+';wav',{TextEncoder,btoa});
const wav=pcm(Float32Array.from({length:192000},(_,i)=>.1*Math.sin(i*.1)));
const jpeg=Buffer.concat([Buffer.from([255,216,255]),Buffer.alloc(420),Buffer.from([255,217])]).toString('base64');
assert.equal(Buffer.from(wav,'base64').length,384044);
const sample={...show,from,to:now,wav,jpeg,consent:true,automatic:true,action:'sample'};
const messages=recentComments([{at:now-30000,body:'old'},{at:now-200,body:'@test いいね https://example.com'},{at:now-100,body:'いいね'},{at:now+1,body:'future'}],from,now);
assert.deepEqual(messages,[{at:now-100,body:'いいね'}]);
const kick=await reportComments({...sample,p:'kick',id:'test'},{
 fetchBounded:async()=> '{}',kickVerifiedIdentity:()=>({room:'777'}),kickChatTime:Number,
 readKickHistoryPage:async()=>({data:{messages:[{chatroom_id:777,created_at:now,content:'いいね'},{chatroom_id:999,created_at:now,content:'wrong'},{chatroom_id:777,created_at:now,content:'deleted',deleted_at:now}]}})
});
assert.deepEqual(kick,[{at:now,body:'いいね'}]);
// Parse actual length-delimited Nico chat fields, discarding user identity.
const worker=fs.readFileSync('worker.js','utf8');
const fields=vm.runInNewContext(worker.slice(worker.indexOf('function activityVarint('),worker.indexOf('function contiguousRecentWindow('))+';activityFields',{Uint8Array});
const int=n=>n>127?[n%128+128,...int(Math.floor(n/128))]:[n];
const bytes=(n,b)=>[n*8+2,...int(b.length),...b];
const moment=[8,...int(Math.floor(now/1000))];
const url=Buffer.from('https://mpn.live.nicovideo.jp/api/segment/test');
const view=fields(Uint8Array.from(bytes(3,[...bytes(2,moment),...bytes(3,url)])));
const line=fields(Uint8Array.from([...bytes(1,bytes(2,moment)),...bytes(2,bytes(1,bytes(1,Buffer.from('テスト本文'))))]));
const nico=[];
await readNicoSample({activityFields:fields,activityFeedUrl:v=>new URL(v),activityFrames:async function*(u){yield u.pathname==='/view'?view:line;}},new URL('https://mpn.live.nicovideo.jp/view'),new AbortController().signal,nico,from);
assert.equal(nico[0].body,'テスト本文');

const raw={scene:'game',voice:'explain',chat:'cheer',headline:'ゲームに挑戦',news:'ゲームの説明を行った。',paper:'ルールを説明した。観客は応援した。'};
const scope={...sample,speech:'private transcript',comments:messages};
assert.equal(composeReport({...scope,comments:[]},raw).auto,null);
assert.equal(composeReport({...scope,speech:''},raw).auto,null);
assert.equal(composeReport(scope,{...raw,scene:'unknown'}).auto,null);
assert.equal(composeReport(scope,{...raw,scene:'constructor'}).auto,null);
const storage=new Map();storage.put=(k,v)=>storage.set(k,structuredClone(v));
const store=(action,data)=>reportStore(storage,action,data,now);
const endpoint='https://example.org/admin/live-reporter';
let calls=0;
const io={authorized:async()=>true,reply:(body,status,headers)=>new Response(body,{status,headers}),list:async()=>[show],store,
 comments:async()=>messages,ai:{run:async(name,body)=>{
  calls++;
  if(name.includes('whisper')){assert.equal(body.audio,wav);return {text:'private transcript'};}
  assert.match(name,/scout/);assert.equal(body.messages[1].content[0].image_url.url,'data:image/jpeg;base64,'+jpeg);
  assert.match(body.messages[1].content[1].text,/いいね/);
  return {response:JSON.stringify(raw)};
 }}};
const send=(data,overrides={},origin='https://example.org')=>reportRoute(new Request(endpoint,{method:'POST',body:JSON.stringify(data),headers:{'content-type':'application/json','x-live-reporter':'1',origin}}),{...io,...overrides});
assert.equal((await send(sample,{authorized:async()=>false})).status,401);
assert.equal((await send(sample,{},'https://other.example')).status,403);
assert.equal((await send({...sample,consent:false})).status,409);
assert.equal((await send({...sample,wav:'X'})).status,409);
assert.equal((await send({...sample,start:start+1})).status,409);
assert.equal(calls,0);
const response=await send(sample);assert.equal(response.status,409);assert.equal((await response.json()).error,'authorized-local-material-required');assert.equal(calls,0);
const legacy=composeReport(scope,raw).auto;assert(legacy);assert((await store('local-article',{item:legacy})).published);assert.deepEqual(await store('read'),[]);const management=await store('article-list',{});assert.equal(management.rows.length,1);assert.equal(management.rows[0].public,false);
const core=editorialEnabledFixture803(fs.readFileSync('rankings/v23.html','utf8')).split('<script id="ranking-next-core">')[1].split('</script>')[0];
const reports=vm.runInNewContext(core+';((d,f,t)=>{liveDesk=d;return journalismItems(null,f,"nico",t);})',{URL,Date});
const doc={status:'ok',reports:[legacy],changes:{nico:{home:true,from:now-60000,at:now,rows:[{id:show.id,start,V:30,comments:15,G:null,S:null}]}}};
const shown=reports(doc,frame,now);assert.equal(shown.news.length,1);assert.equal(shown.news[0].fact520,true);assert.match(shown.news[0].body,/コメント累計 \+15件/);assert.equal(shown.papers.length,1);assert.equal(shown.papers[0].paperFact528,true);assert.equal(shown.articles.length,0);assert.match(shown.papers[0].body,/公開番組.*観測/s);assert.equal(reports(doc,{...frame,stale:true},now).news.length,0);assert.equal(reports({...doc,changes:{}},frame,now).news.length,0);
const approval={...show,...raw,action:'approve',confirmed:true,at:now};assert.equal((await send(approval)).status,409);
const {publicEvidence520}=await import('../rankings/editorial-evidence-520.mjs');
const verified={...legacy,mediaSource:'authorized-local-material-v1',rightsVerified:true,approved:true,approvedAt:now,precision:'local-v2',precisionSources:['video'],sampleMs:24000,headline:'映像｜緑色の紙を折り組み立てる',news:'緑色の紙を折り、部品を組み立てる短い映像の観測。',paper:'許可済み素材の観測では紙を折って部品を組み立てました。',expires:now+1800000};
assert(publicEvidence520(verified,now));assert(!publicEvidence520({...verified,rightsVerified:false},now));assert(!publicEvidence520({...verified,headline:'ゲーム画面が映っている'},now));assert(!publicEvidence520({...verified,intervals:{video:{from:now-50000,to:now}}},now));assert(!publicEvidence520(legacy,now));
await send({...show,action:'remove'});assert.deepEqual(await store('read'),[]);
// Legacy runners authenticate but receive no outside-media capture targets or raw text.
const {agentRoute}=await import('../rankings/live-reporter.mjs');const issued=await (await send({action:'agent-issue'})).json();assert.match(issued.token,/^[a-f0-9]{64}$/);
const runner=async (data,token=issued.token)=>agentRoute(new Request('https://example.org/api/live-reporter-agent',{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify(data)}),io);
assert.equal((await runner({action:'list'},'0'.repeat(64))).status,401);const listed=await (await runner({action:'list'})).json();assert.deepEqual(listed.sessions,[]);assert.equal(listed.observedPrograms,1);assert.equal(listed.mediaStatus,'authorized-local-material-required');
for(const action of ['report','comments'])assert.equal((await runner({...show,action,to:now,codes:raw})).status,409);assert.equal(calls,0);await send({action:'agent-revoke'});assert.equal((await runner({action:'list'})).status,401);
console.log('Editorial evidence: legacy private, observed changes only, authorized-material gate, no outside media or raw comment calls PASS');

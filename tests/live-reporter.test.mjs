import {strict as assert} from 'node:assert';
import fs from 'node:fs';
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
assert.equal((await send({...sample,consent:false})).status,400);
assert.equal((await send({...sample,wav:'X'})).status,400);
assert.equal((await send({...sample,start:start+1})).status,409);
assert.equal(calls,0);
const result=await (await send(sample)).json();
assert.equal(calls,2);assert.equal(result.published,true);assert.equal(result.draft.paper,raw.paper);
assert.equal((await send(sample)).status,429);
assert.doesNotMatch(JSON.stringify([...storage.values()]),/private transcript|テスト本文|いいね|ルールを説明|UklGR|\/9j\//);
const doc={status:'ok',reports:await store('read')};
const core=fs.readFileSync('rankings/v23.html','utf8').split('<script id="ranking-next-core">')[1].split('</script>')[0];
const reports=vm.runInNewContext(core+';((d,f,t)=>{liveDesk=d;return journalismItems(null,f,"nico",t);})',{URL,Date});
const shown=reports(doc,frame,now);
assert.equal(shown.news[0].media,true);assert.match(shown.papers[0].body,/ゲーム画面/);assert.equal(shown.papers[0].evidence.length,3);
const staleReports=reports(doc,{...frame,stale:true},now).papers;
assert.equal(staleReports.length,1);assert.notEqual(staleReports[0].media,true);assert.match(staleReports[0].body,/現在の配信状態・順位は未確認/);assert.match(staleReports[0].body,/映像・音声・コメント本文は未分析/);
assert.equal(reports(doc,{...frame,entries:[{...frame.entries[0],startedAt:start+1}]},now).papers.some(x=>x.media),false);
const approval={...show,...result.draft,action:'approve',confirmed:true,at:now};
assert.equal((await (await send({...approval,at:now-1})).json()).error,'expired');
assert.equal((await (await send(approval)).json()).published,true);
assert.equal((await store('read'))[0].paper,raw.paper);
assert.equal((await reportStore(storage,'read',{},now+300001)).length,0);
await send({...show,action:'remove'});assert.deepEqual(await store('read'),[]);
console.log('Live reporter passed: verified sessions, public chat, private capture, automatic summaries, review, expiry, removal');

// Automatic local capture uses a revocable, publication-only device credential.
const {agentRoute}=await import('../rankings/live-reporter.mjs');
const issued=await (await send({action:'agent-issue'})).json();
assert.match(issued.token,/^[a-f0-9]{64}$/);
assert.ok(!JSON.stringify([...storage.values()]).includes(issued.token));
const runner=async (data,token=issued.token)=>agentRoute(new Request('https://example.org/api/live-reporter-agent',{
 method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify(data)
}),io);
assert.equal((await runner({action:'list'},'0'.repeat(64))).status,401);
assert.deepEqual((await (await runner({action:'list'})).json()).sessions,[{id:show.id,p:show.p,start}]);
const req={p:show.p,id:show.id,start,to:now+1};
assert.equal((await runner({...req,action:'report',codes:raw})).status,409);
assert.deepEqual((await (await runner({...req,action:'comments'})).json()).texts,['いいね']);
assert.equal((await runner({...req,action:'comments'})).status,429);
assert.equal((await runner({...req,action:'report',codes:{...raw,scene:'untrusted text'}})).status,409);
assert.ok((await (await runner({...req,action:'report',codes:raw})).json()).published);
const autoItems=await store('read');
assert.equal(autoItems.length,1);
assert.match(autoItems[0].model,/Ollama/);
assert.equal(autoItems[0].approved,false);
assert.doesNotMatch(JSON.stringify([...storage.values()]),/untrusted text|いいね|ルールを説明|private transcript/);
const replay=await runner({...req,action:'report',codes:raw});assert.equal(replay.status,200);assert.equal((await replay.json()).replayed,true);
await send({action:'agent-revoke'});
assert.equal((await runner({action:'list'})).status,401);
console.log('Automatic operator connection, session-bound comments, classification-only publication and revoke passed');

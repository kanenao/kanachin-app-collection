import {strict as assert} from 'node:assert';
import fs from 'node:fs';
import editorialEnabledFixture803 from './editorial-enabled-fixture-803.cjs';
import {roster729,wireStorage729,refresh729,source729} from '../rankings/auto-news-729.mjs';
const now=Date.now(),start=now-800000;
const frame=(p,at,n)=>({status:'ok',home:true,fetchedAt:new Date(at).toISOString(),entries:Array.from({length:n},(_,i)=>({
 id:p==='nico'?'lv12345'+i:'c'+i,startedAt:start,providerKind:p==='nico'?'user':undefined,name:'NAME',title:'TITLE',visitors:100,viewers:40,comments:14,advertising:90,gift:12,kicksGift:1,giftedSubscriptions:2,
 editorialThumb551:{source:'official-saved-static-v1',start,lastAt:now-15000}
}))});
export const frames={nico:frame('nico',now-2000,100),kick:frame('kick',now-2000,50)};
const store=new Map();
store.put=(k,v)=>store.set(k,structuredClone(v));
const dispatch=(op,d,at)=>wireStorage729(store,op,d,at);
const hub={fetch:async(url,init)=>Response.json(await dispatch(new URL(url).pathname.split('/').pop(),JSON.parse(init.body),Date.now()))};
const counts={ai:0,read:0};
const history=async req=>{
 const u=new URL(req.url);assert.equal(u.searchParams.get('start'),String(start));assert.equal(u.hostname,'internal');
 return u.pathname.endsWith('-image')?new Response(new Uint8Array(500),{headers:{'content-type':'image/jpeg'}}):Response.json({startedAt:start,frames:[{id:'a'.repeat(32),at:now-15000,sourceKind:'official-live-thumbnail'}]});
};
const comments=async({from,to})=>{
 counts.read++;
 return Array.from({length:10},(_,i)=>({at:from+100+i*100,body:i<5?'それはどうですか'+'あ'.repeat(i)+'？':'private message'+i}));
};
const ai={run:async(m,d)=>{
 counts.ai++;
 if(m.includes('whisper'))return {segments:[{text:'野菜をゆでる手順を説明します',no_speech_prob:.01,compression_ratio:1,avg_logprob:-.2}]};
 const q=JSON.stringify(d);assert.ok(!/private message|それはどう/.test(q));
 return {response:q.includes('再判定')?'yes':m.includes('scout')?'pan':'recipe'};
}};
const rows=roster729(frames,now);assert.equal(rows.length,150);
const f=frame('nico',now,1),r=f.entries[0];
for(const patch of [{stale:true},{held:true},{live:false},{isPrivate:true},{startedAt:now+1}]){
 assert.equal(roster729({nico:{...f,entries:[{...r,...patch}]}},now).length,0);
}
assert.equal(roster729({nico:{...f,entries:[r,r]}},now).length,0);
assert.equal(roster729({nico:{...f,entries:[{...r,providerKind:'official'}]}},now)[0].permitted,false);
store.set('publication',{topics:[{...rows[1],genre:1,at:now-1000}]});
await refresh729(hub,frames,{ai,comments,history});
export const wire=await dispatch('read');
assert.equal(wire.items.length,150);
assert.match(wire.items[0].article,/調理器具/);
assert.match(wire.items[0].paper,/質問を表す投稿/);
assert.match(wire.items[1].heading,/ゲーム実況/);
assert.ok(wire.items[0].breaking);assert.equal(wire.items[0].voice,false);
assert.equal(wire.items[2].ai,false);
assert.equal(wire.mode,'thumbnail-comments');assert.equal(wire.evidence.photoResults.classified,1);assert.equal(wire.evidence.commentResults.sampled,2);assert.ok(wire.items[0].sources.includes('公式サムネイル履歴'));assert.ok(wire.items[0].sources.includes('公開コメント集計'));assert.match(wire.items[2].scope,/資料不足/);assert.equal(wire.items[0].thumbnailAvailable,true);
assert.ok(Buffer.byteLength(JSON.stringify(store.get('wire729')))<128*1024);
await refresh729(hub,frames,{ai,comments,history});
assert.deepEqual(counts,{ai:2,read:2});
assert.equal((await dispatch('read',{},now+480000)).items.length,0);
const env={NEWSROOM_SOURCE_KEY:'e'.repeat(64),NEWSROOM_MEDIA_OPT_IN:'1',AI:ai};
const wav=Buffer.alloc(384044);wav.write('RIFF');wav.write('WAVEfmt ',8);wav.write('data',36);
wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22);wav.writeUInt32LE(16000,24);wav.writeUInt16LE(16,34);wav.writeUInt32LE(384000,40);
const input={p:'kick',id:'c0',sig:rows.find(r=>r.p==='kick'&&r.id==='c0').sig,start,from:now-16000,to:now-4000,wav:wav.toString('base64'),jpeg:Buffer.concat([Buffer.from([255,216,255]),Buffer.alloc(500),Buffer.from([255,217])]).toString('base64'),speechOnly:true,authorized:true};
const send=(patch={},token=env.NEWSROOM_SOURCE_KEY,e=env)=>{
 const body=JSON.stringify({...input,...patch});
 return source729(new Request('https://fixture.local/api/ai-broadcast-source',{method:'POST',body,headers:{'content-type':'application/json','content-length':String(body.length),authorization:'Bearer '+token}}),e,hub,comments);
};
assert.equal((await send({},'x')).status,403);
assert.equal((await send({},env.NEWSROOM_SOURCE_KEY,{...env,NEWSROOM_MEDIA_OPT_IN:undefined})).status,403);
assert.equal((await send({speechOnly:false})).status,400);
assert.equal((await send({start:start+1})).status,409);
assert.equal((await send({sig:input.sig+1})).status,409);
assert.equal((await send({sig:null})).status,400);
assert.equal((await send()).status,200);
assert.equal((await send()).status,409);
assert.equal((await dispatch('read')).items.find(x=>x.id==='c0').voice,false);
const both=(await dispatch('read',{mediaOptIn:true})).items.find(x=>x.id==='c0');
assert.match(both.article,/調理の手順/);
assert.equal(both.voice,true);
assert.doesNotMatch(JSON.stringify(store.get('wire729')),/private|それはどう|野菜をゆでる|NAME|TITLE|base64|jpeg|wav|https:/);
const t=now+180000,second=rows.map(x=>({...x,at:t,comments:x.p==='nico'?x.comments+80:null,V:x.V-3}));
const work=await dispatch('begin',{rows:second},t);
assert.ok(work.work.every(w=>w.id!=='c0'&&w.id!=='lv123450'));
assert.match((await dispatch('read',{},t)).items[0].article,/80件増加/);
assert.equal((await dispatch('finish',{lease:now,...rows[0],scene:'code',at:t},t)).ok,undefined);
await dispatch('begin',{rows:[{...second[0],at:t+180000,start:t+5000}]},t+180000);
const reset=(await dispatch('read',{},t+180000)).items[0];
assert.ok(!reset.scene&&!reset.voice&&!reset.comment&&!reset.breaking);
const markup=editorialEnabledFixture803(fs.readFileSync('rankings/v23.html','utf8'));
const core=markup.split('<script id="ranking-next-core">')[1].split('</script>')[0],ui=markup.split('<script id="ranking-next-ui">')[1].split('</script>')[0];
new Function(ui);
const desktop=new Function(core+';\n'+ui.slice(ui.indexOf('const NEWS_CATEGORIES='),ui.indexOf('function paintEditorial('))+';return (d,f,p,t)=>{liveDesk={autoNews729:d};return editions729(f,p,t)}')();
assert.equal(desktop(wire,frames.nico,'nico',now+1000).size,100);
assert.equal(desktop(wire,frames.kick,'kick',now+1000).size,50);
for(const change of [{startedAt:start+1},{live:false},{title:'changed'},{providerKind:'official'}])
 assert.equal(desktop(wire,{...f,entries:[{...r,...change}]},'nico',now+1000).size,0);
assert.equal(desktop(wire,{...f,stale:true},'nico',now+1000).size,0);
store.delete('wire729');
await dispatch('begin',{rows:second.map(x=>({...x,at:t+180000,comments:x.p==='nico'?x.comments:null}))},t+180000);
const third=(await dispatch('read',{},t+180000)).items[0];
assert.ok(!third.article.includes('2区間'));
const series=second.slice(0,1).map(x=>({...x,at:t+360000,comments:x.comments+20}));
await dispatch('begin',{rows:series},t+360000);
await dispatch('begin',{rows:series.map(x=>({...x,at:x.at+180000,comments:x.comments+63}))},t+540000);
const consecutive=(await dispatch('read',{},t+540000)).items[0];
assert.match(consecutive.article,/2区間でコメントは計83件/);
assert.match(consecutive.paper,/2区間でコメントは計83件/);
assert.match(consecutive.flash,/63件増加/);
// The backup may publish metrics only and must not infer a change across primary and backup feeds.
store.delete('wire729');
const fallbacks=[];
await refresh729(hub,{nico:{...f,stale:true}},{ai,history,comments,backup:async p=>{
 fallbacks.push(p);if(p==='kick')throw Error('offline');return f;
}});
const fallback=await dispatch('read');
assert.equal(fallback.items.length,1);
assert.deepEqual(fallbacks,['nico','kick']);
assert.ok(fallback.items[0].simple&&!fallback.items[0].scene&&!fallback.items[0].comment);
assert.deepEqual(counts,{ai:7,read:3});
assert.equal(desktop(fallback,{...f,simple316:true},'nico',Date.now()).size,1);
assert.equal(desktop(wire,{...f,simple316:true},'nico',Date.now()).size,0);
await dispatch('begin',{rows:[{...rows[0],at:t,comments:10000}]},t);
assert.equal((await dispatch('read',{},t)).items[0].breaking,false);

store.delete('wire729');
const base=Date.now(),freshRows=roster729({nico:frame('nico',base,2)},base),makeCache=(r,at,from=at-10000,source='public-comment-expression-sample-v1')=>({p:r.p,id:r.id,start:r.start,n:12,from,to:at-100,at,counts:{question:4},source});
const cached=makeCache(freshRows[0],base-1000);
const cachedWork=await dispatch('begin',{rows:freshRows,commentSamples:[cached,{...cached,id:'lv999999999'},{...cached,start:start+1}]},base);
assert.equal(cachedWork.work[0].chat,false);
const cacheArticle=(await dispatch('read',{},base)).items[0];
assert.ok(cacheArticle.comment&&cacheArticle.breaking);assert.match(cacheArticle.article,/質問を表す投稿/);assert.equal(cacheArticle.scene,false);
const next=base+180000,changed={...freshRows[0],sig:freshRows[0].sig+1,at:next};
const beforeTitle=makeCache(changed,next-1000);
await dispatch('begin',{rows:[changed],commentSamples:[beforeTitle]},next);
assert.equal((await dispatch('read',{},next)).items[0].comment,false);
await dispatch('begin',{rows:[{...changed,at:next+146000}],commentSamples:[beforeTitle]},next+146000);
assert.equal((await dispatch('read',{},next+146000)).items[0].comment,false);
store.delete('wire729');
let fetchedUnknown=0,ranUnknown=0;
await refresh729(hub,{nico:frame('nico',Date.now(),1)},{comments,history:async req=>{
 if(req.url.includes('-image')){fetchedUnknown++;throw Error('unverified image must never be fetched');}
 return Response.json({startedAt:start,frames:[{id:'b'.repeat(32),at:Date.now()-15000}]});
},ai:{run:async()=>{ranUnknown++;throw Error('unverified image');}}});
assert.equal(fetchedUnknown,0);assert.equal(ranUnknown,0);const unknownEdition=await dispatch('read');assert.equal(unknownEdition.items[0].scene,false);assert.equal(unknownEdition.evidence.photoResults['no-verified-frame'],1);
store.delete('wire729');
const local=Date.now(),one=roster729({nico:frame('nico',local,1)},local)[0];
const lease=(await dispatch('begin',{rows:[one]},local)).lease;
await dispatch('finish',{...one,lease,scene:'pan',at:one.photoLatestAt,photoCheckedAt:one.photoLatestAt},local);
const repeat=await dispatch('begin',{rows:[{...one,at:local+540000}]},local+540000);
assert.equal(repeat.work[0].image,false);
assert.equal(roster729({nico:{...f,entries:[{...r,editorialThumb551:{...r.editorialThumb551,source:'unknown'}}]}},now)[0].hasPhoto,false);
// Common visual scenes remain descriptive, never person identity, emotion, speech or location inference.
for(const [first,second,expected] of [
 ['indoor','indoor','室内の様子'],['outdoor','outdoor','屋外の風景'],['interface','interface','アプリなどの操作画面'],
 ['textcard','textcard','文字を中心とした画面'],['multiframe','multiframe','複数の映像枠'],['person','person','人物の姿'],
 ['person','indoor',null],['unknown','person',null],['person is happy','person',null]
]){
 store.delete('wire729');let calls=0,prompts=[];
 await refresh729(hub,{nico:frame('nico',Date.now(),1)},{comments:async()=>[],history,ai:{run:async(model,input)=>{
  assert.ok(model.includes('scout'));const prompt=input.messages[0].content[1].text;prompts.push(prompt);assert.match(prompt,/人物の識別、容姿・感情・意図、発話、文字の内容、位置や私的な情報は推測・記述しない/);
  return {response:++calls===1?first:second};
 }}});
 const edition=await dispatch('read');
 assert.equal(edition.items[0].scene,!!expected);
 if(expected){assert.ok(edition.items[0].article.includes(expected));assert.equal(edition.evidence.photoResults.classified,1);}
 else assert.equal(edition.evidence.photoResults['ai-unconfirmed'],1);
 assert.equal(calls,first==='unknown'||first==='person is happy'?1:2);
 if(calls===2){assert.match(prompts[1],/独立した画像確認/);assert.ok(prompts[0].indexOf('"map"')<prompts[0].indexOf('"person"'));assert.ok(prompts[1].indexOf('"map"')>prompts[1].indexOf('"person"'));}
 assert.ok(!edition.items[0].voice);
}
console.log('Autopublish for 100 Nico and 50 Kick broadcasts, cached comments, verified official thumbnails, independent neutral scene agreement, unknown rejected, opt-in voice, exact sessions, privacy and UI PASS');

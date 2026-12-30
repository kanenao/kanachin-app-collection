import assert from 'node:assert/strict';
import {renderQualityPreview804} from '../rankings/newsroom-preview-804.mjs';
import {roster729,wireStorage729,refresh729} from '../rankings/auto-news-729.mjs';
import {commentSample804,qualityPreview804} from '../rankings/newsroom-quality-804.mjs';
import {EDITORIAL_PAUSED803} from '../rankings/editorial-pause-803.mjs';
assert.equal(EDITORIAL_PAUSED803,true);
const now=Date.now(),start=now-15*60000;
const entries=(p)=>Array.from({length:p==='nico'?100:50},(_,i)=>({
 id:p==='nico'?'lv12345'+i:'channel'+i,start,startedAt:start,providerKind:p==='nico'?'user':undefined,name:'NAME',title:'TITLE',visitors:100,viewers:40,comments:14,advertising:90,gift:12,kicksGift:1,giftedSubscriptions:2,
 editorialThumb551:{source:'official-saved-static-v1',start,lastAt:now-15000}
}));
const frame=p=>({status:'ok',home:true,fetchedAt:new Date(now-2000).toISOString(),entries:entries(p)});
const frames={nico:frame('nico'),kick:frame('kick')};
frames.nico.entries[2].providerKind='official'; delete frames.nico.entries[3].providerKind;
const stored=new Map();stored.put=(k,v)=>stored.set(k,structuredClone(v));
const dispatch=(op,d={},at=Date.now())=>wireStorage729(stored,op,d,at);
const hub={fetch:async(url,init)=>Response.json(await dispatch(new URL(url).pathname.split('/').pop(),JSON.parse(init.body)))};
const rows=roster729(frames,now);
assert.equal(rows.length,150);
await dispatch('begin',{rows},now);
export let preview=await dispatch('quality-preview804',{},now);
assert.deepEqual(preview.coverage,{observed:150,excluded:2,awaitingEvidence:148,article:0,paper:0,breaking:0,numericOnly:0});
stored.delete('wire729');
let modelCalls=0,commentReads=0;
const history=async request=>new URL(request.url).pathname.endsWith('-image')?new Response(new Uint8Array(500),{headers:{'content-type':'image/jpeg'}}):Response.json({startedAt:start,frames:[{id:'a'.repeat(32),at:now-15000,sourceKind:'official-live-thumbnail'}]});
const comments=async({from,to})=>{commentReads++;return Array.from({length:12},(_,i)=>({at:from+100+i*100,body:i<3?'がんばれ':i<6?'頑張って':i<9?'質問ですか？':'fixture private message '+i}));};
const ai={run:async()=>{modelCalls++;return {response:'pan'}}};
await refresh729(hub,frames,{ai,history,comments});
preview=await dispatch('quality-preview804');
assert.equal(preview.coverage.article,2);assert.equal(preview.coverage.paper,1);
assert.equal(preview.breaking.length,2);
assert.match(preview.articles[0].body,/調理器具と食材/);
assert.match(preview.articles[0].body,/応援 6件/);
assert.match(preview.papers[0].body,/【取材資料】/);
assert.notEqual(preview.articles[0].body,preview.papers[0].body);
assert.equal(modelCalls,2);assert.equal(commentReads,2);
assert.doesNotMatch(JSON.stringify(stored.get('wire729')),/fixture private|質問ですか|がんばれ|頑張って|data:image|NAME|TITLE/);
const duplicates=Array.from({length:20},(_,i)=>({at:now-1000+i,body:'がんばれ'}));
assert.equal(commentSample804([...duplicates,duplicates[0]],now-2000,now).length,3);
const state=stored.get('wire729'),first=state.rows[0],plain=state.rows[4];
for(const patch of [{titleChangedAt:now},{seen:{...first.seen,frameKind:'official-channel-thumbnail'},comment:null},{seen:{...first.seen,scene:'person'},comment:null},{seen:{...first.seen,source:'clip'},comment:null},{comment:{...first.comment,id:'lv999999'},seen:null}]){
 const x=qualityPreview804([{...first,...patch}],now);assert.equal(x.articles.length,0);
}
const t=now+180000;
const numeric=qualityPreview804([{...plain,at:t,detail:{from:now,significant:true,main:'コメントが80件増加'}}],t);
assert.equal(numeric.articles.length,0);assert.equal(numeric.papers.length,0);assert.equal(numeric.breaking.length,1);assert.equal(numeric.breaking[0].numericOnly,true);
assert.equal(qualityPreview804([{...plain,at:t,detail:{from:now,significant:true,main:'unverified claim'}}],t).breaking.length,0);
assert.equal(qualityPreview804([first],now+8*60000).articles.length,0);
console.log('PASS: quality preview separate outputs, 150 observed / zero unsupported stories, exact static and aggregate evidence, duplicate cap, title/session/freshness, no raw data, gate paused');

const html=renderQualityPreview804(preview);
assert.match(html,/記事 2件｜新聞 1件｜速報 2件/);
assert.match(html,/公式保存静止画 1枚/);
assert.match(html,/公開コメントの匿名集計 12件/);
assert.match(html,/非公開開発プレビュー/);
const blank=renderQualityPreview804({at:now,mode:'offline-quality-preview',coverage:{observed:150,awaitingEvidence:150,excluded:0},articles:[{...first,heading:'Fake',body:'Fake',evidence:{}}],papers:[],breaking:[]});
assert.match(blank,/記事 0件｜新聞 0件｜速報 0件/);
assert.doesNotMatch(blank,/Fake/);
const encoded=renderQualityPreview804({...preview,articles:[{...preview.articles[0],heading:'<script>alert(1)</script>'}]});
assert.doesNotMatch(encoded,/<script>/);
assert.match(encoded,/&lt;script&gt;/);
assert.match(renderQualityPreview804(numeric),/速報 1件（数値速報のみ 1件）/);
stored.delete('wire729');
const chosen=[];
for(let cycle=0;cycle<13;cycle++){
 const at=now+cycle*150000;
 const work=await dispatch('begin',{rows:rows.map(r=>({...r,at,photoLatestAt:at-1000}))},at);
 assert.ok(work.work.filter(w=>w.image).length<=1);
 assert.ok(work.work.filter(w=>w.chat).length<=2);
 const image=work.work.find(w=>w.image);if(image)chosen.push(image.p);
}
assert.deepEqual(chosen,['nico','kick','nico','kick']);
console.log('PASS: image platform alternation across even cooldown cycles, no increased work budget, evidence-qualified presentation, unknown/empty excluded, escaped text');

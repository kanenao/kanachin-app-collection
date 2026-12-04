'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {buildReviewEdition}=require('../ranking-research/live-review-edition.cjs');
let now=1800000000000;
function pair(id,n){
 const previous={platform:'kick',channelId:id,streamId:'s-'+id,startedAt:now-600000,at:now-60000,commentTotal:100};
 return {previous,current:{...previous,at:now,commentTotal:100+n,concurrentViewers:n*100,activeCount:n,activeDefinition:'chat-unique-10m',title:'ゲーム'},editorialAllowed:true};
}
const a=pair('a',1),b=pair('b',2),c=pair('c',3),observations=[a,b,c];
const transcript={platform:'kick',channelId:'c',streamId:c.current.streamId,startedAt:c.current.startedAt,observedAt:now,editorialAllowed:true,transcriptAllowed:true,segments:[{id:'s1',from:now-10000,to:now,text:'非公開の検証用文字起こし'}]};
const input={observations,transcripts:[transcript],selection:{platform:'kick',channelId:'c'}};
const result={status:'review-required',publicationStatus:'review-required',platform:'kick',channelId:'c',streamId:transcript.streamId,startedAt:transcript.startedAt,observedAt:now,generatedAt:now,summary:'ゲームについて説明。',category:'ゲーム',evidence:[{id:'s1'}]};
(async()=>{
 let calls=0;const analyze=async()=>{calls++;return result;},opts={analyze,clock:()=>now};
 const edition=await buildReviewEdition(input,opts);
 assert.equal(edition.analysisStatus,'review-required');assert.equal(edition.items[0].contentSummary,result.summary);assert.equal(edition.items[1].contentSummary,null);assert.equal(calls,1);
 assert.ok(!JSON.stringify(edition).includes(transcript.segments[0].text));
 const denied=await buildReviewEdition({...input,observations:[a,b,{...c,editorialAllowed:false}]},opts);assert.equal(denied.analysis,null);assert.equal(calls,1);
 const ambiguous=await buildReviewEdition({...input,observations:[a,b,c,c]},opts);assert.equal(ambiguous.analysis,null);assert.equal(calls,1);
 const wrong=await buildReviewEdition({...input,transcripts:[{...transcript,streamId:'other'}]},opts);assert.equal(wrong.analysis,null);assert.equal(calls,1);
 const fake=await buildReviewEdition(input,{...opts,analyze:async()=>({...result,evidence:[{id:'fake'}]})});assert.equal(fake.analysis,null);
 const single=await buildReviewEdition({...input,observations:[c]},opts);assert.equal(single.items.length,0);assert.equal(single.analysis.summary,result.summary);
 const expired=await buildReviewEdition(input,{...opts,analyze:async()=>{now+=180001;return result;}});assert.equal(expired.analysis,null);assert.equal(expired.items.length,0);
 now=1800000000000;
 const html=fs.readFileSync(path.join(__dirname,'../ranking-research/live-review-edition.html'),'utf8');
 const nodes=new Map();function node(){return {children:[],value:'',append(...v){this.children.push(...v)},replaceChildren(){this.children=[]},addEventListener(k,v){this[k]=v;}}}
 for(const k of ['file','platform','search','status','list'])nodes.set(k,node());nodes.get('platform').value='all';
 const date=class extends Date{static now(){return now;}};
 new Function('document','Date','setInterval',html.match(/<script>([\s\S]*?)<\/script>/)[1])({getElementById:k=>nodes.get(k),createElement:node},date,()=>{});
 await nodes.get('file').change({target:{files:[{size:100,text:async()=>JSON.stringify(edition)}]}});
 assert.equal(nodes.get('list').children.length,3);nodes.get('search').value='ゲームについて説明';nodes.get('search').input();assert.equal(nodes.get('list').children.length,1);
 nodes.get('platform').value='niconico';nodes.get('platform').change();assert.equal(nodes.get('list').children[0].textContent,'表示できる新しい下書きがありません。');
 console.log('Review edition: transcript join, permission, stale output, no raw transcript export, local review UI and search PASS');
})().catch(e=>{console.error(e);process.exitCode=1;});

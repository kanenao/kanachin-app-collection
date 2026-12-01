'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict'),{chromium}=require('playwright');
const html=fs.readFileSync('rankings/index.html','utf8'),worker=fs.readFileSync('worker.js','utf8');
function extract(a,b){const i=html.indexOf(a),j=html.indexOf(b,i+1);assert.ok(i>=0&&j>i,a);return html.slice(i,j);}
const liveSource=extract('function gnLiveEventAllowed298(','function gnEventTickerLinked274(');
const allowed=new Function(liveSource+';return gnLiveEventAllowed298;')();
const now=Date.parse('2026-12-01T06:00:00+09:00');
const safe=new Function('validGiftImage184',worker.slice(worker.indexOf('function safeGiftNews180('),worker.indexOf('function giftArchiveRecords291('))+';return safeGiftNews180;')(()=>null);
const event=(key,extra={})=>({key,id:key,title:key,userId:'123',name:'fixture',rank:3,points:100,at:now-1000,period:'active',previousRank:4,priorRank:4,priorPoints:50,priorAt:now-2000,...extra});
const events=[event('202612-giftevent-new'),event('202612-giftevent-ended'),event('202611-kohaku-aka'),event('202612-nicoadevent-test'),event('202612-giftevent-ad',{metric:'advertising'})];
const input={status:'ok',checkedAt:now,events:[],rows:[],eventNews:{events:[{key:'202612-giftevent-new',period:'active'},{key:'202612-giftevent-ended',period:'ended'}],standings:events,latestStandings:events,changes:events}};
const result=safe(input,now);
assert.deepEqual(result.eventNews.standings.map(e=>e.key),['202612-giftevent-new']);
assert.deepEqual(result.eventNews.changes.map(e=>e.key),['202612-giftevent-new']);
assert.equal(result.eventNews.latestStandings[0].priorRank,4);
assert.equal(result.eventNews.events.find(e=>e.key==='202612-giftevent-ended').period,'ended');

assert.equal(allowed({key:'202611-kohaku-aka',period:'active'},{},now),false);
assert.equal(allowed({key:'new',period:'active'},{events:[{key:'new',period:'ended'}]},now),false);
assert.equal(allowed({key:'new',period:'active'},{events:[{key:'new',endsAt:now}]},now),false);
assert.equal(allowed({key:'new',period:'active'},{events:[{key:'new',endsAt:now+1000}]},now),true);
assert.equal(allowed({key:'unknown',period:'unknown'},{},now),true);
for(const m of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g))new Function(m[1]);
new Function(worker.replace(/^import[^\n]*\n/gm,'').replace(/export default /,'const workerDefault = ').replace(/export class /g,'class '));
(async()=>{const browser=await chromium.launch({headless:true});try{
const p=await browser.newPage({viewport:{width:1280,height:800}}),css=[...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join('\n');
await p.setContent('<style>'+css+' #scrolltest{height:120px!important;overflow:auto!important;display:block!important}#scrolltest>div{height:28px;box-sizing:border-box}</style><section class="rankings"><section id="nico-gift-details-168"><div class="gn-box272"><div id="scrolltest" class="gn-scroll185"></div></div></section></section>');
await p.addScriptTag({content:extract('var gnScrollLocks297=','function gnCompact272(')});
for(const width of [1280,390]){
 await p.setViewportSize({width,height:800});
 const result=await p.evaluate(async()=>{
  const root=document.querySelector('#scrolltest');
  const make=key=>{const n=document.createElement('div');n.dataset.gnKey185=key;n.dataset.gnValue185=key;n.textContent=key;return n;};
  root.replaceChildren(...Array.from({length:30},(_,i)=>make('row'+i)));
  gnBindScroll297(root);root.scrollTop=140;
  const anchor=root.children[5],offset=anchor.getBoundingClientRect().top-root.getBoundingClientRect().top;
  const fresh=document.createElement('div');fresh.append(make('new'),...Array.from({length:30},(_,i)=>make('row'+i)));
  root.dispatchEvent(new WheelEvent('wheel',{deltaY:20}));
  const held=gnUpdateScroll185(root,fresh)===false&&root.scrollTop===140;
  await new Promise(r=>setTimeout(r,950));
  const updated=gnUpdateScroll185(root,fresh),same=root.children[6]===anchor,drift=Math.abs(anchor.getBoundingClientRect().top-root.getBoundingClientRect().top-offset);
  return {held,updated,same,drift};
 });
 assert.ok(result.held&&result.updated&&result.same&&result.drift<=1,JSON.stringify({width,...result}));
}
await p.close();console.log('Current ranking candidate: ended event filter, JS syntax, desktop/mobile scroll anchor passed');
}finally{await browser.close();}})().catch(e=>{console.error(e);process.exitCode=1;});

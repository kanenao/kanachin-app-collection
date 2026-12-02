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
{
 const part=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);assert.ok(i>=0&&j>i);return s.slice(i,j);};
 const api=new Function(part(worker,'function giftPeriods293(','function giftPeriodRows293(')+part(worker,'function kickPeriodCounter302(','function kickLedgerChanges296(')+';return kickRevenueRows295;')();
 const at=Date.parse('2026-12-01T00:02:00+09:00'),old=at-240000;
 const ledger=(total,checkedAt)=>({total,today:total,week:total,month:total,since:checkedAt-86400000,checkedAt});
 const rows=[{owner:'id:1',id:'abc',at,fx:{rate:150,rateDate:'2026-11-30'},ledger:{kicks:ledger(100,at),subscriptions:ledger(20,old)}}];
 assert.equal(api(rows,'day',at).rows[0].subscriptions,null);
 assert.equal(api(rows,'day',at).rows[0].partial,true);
 assert.equal(api(rows,'month',at).rows[0].subscriptions,null);
 assert.equal(api(rows,'week',at).rows[0].subscriptions,20);
 assert.equal(api(rows,'all',at).rows[0].stale,true);
 const store=new Map(),fn=new Function('localStorage',part(html,'function kickComparable302(','function kickRankChart296(')+';return {kickRevenueMoves295,kickRankTrend296};')({getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)});
 const snapshot=(t,ranks)=>({period:'day',start:at-120000,end:t,rate:150,rows:ranks.map((rank,i)=>({owner:'id:'+i,rank,kicks:100,subscriptions:2,kicksAt:t,subscriptionsAt:t,at:t,partial:false,stale:false}))});
 const first=snapshot(at,[2,1]),second=snapshot(at+60000,[1,2]);
 fn.kickRevenueMoves295(first);fn.kickRankTrend296(first);
 assert.equal(fn.kickRevenueMoves295(second).get('id:0'),2);fn.kickRankTrend296(second);
 const repeated={...second,end:second.end+30000};
 assert.equal(fn.kickRevenueMoves295(repeated).get('id:0'),2);
 assert.equal(fn.kickRankTrend296(repeated).length,2);
 assert.equal(fn.kickRevenueMoves295({...second,rows:[{...second.rows[0],partial:true},second.rows[1]]}).size,0);
}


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

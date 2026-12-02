'use strict';
const a=require('node:assert/strict'),fs=require('node:fs'),{SOURCE,ALL,validateListing,reconcileListing,channelEvents}=require('../tools/kick-event-catalog.cjs');
const t=1800000000000,e={id:'fixture',title:'テストイベント',organizerSlug:'host',phase:'upcoming',startsAt:t+3600000,language:'ja',participants:['guest']},s={schema:1,source:SOURCE,checkedAt:t,verified:true,events:[e]};
const v=reconcileListing(null,s,t);a.equal(v.status,'observed');a.equal(channelEvents(v,'host',t)[0].role,'organizer');a.equal(channelEvents(v,'guest',t)[0].role,'participant');a.equal(channelEvents(v,'host',t)[0].phase,'upcoming');a.deepEqual(channelEvents(v,'unrelated',t),[]);
a.equal(reconcileListing(v,null,t+1000).status,'stale');a.deepEqual(channelEvents(reconcileListing(v,null,t+1000),'host',t+1000),[]);a.equal(reconcileListing(v,null,t+3600001).status,'unavailable');
for(const bad of [{...s,verified:false},{...s,source:'https://example.org'},{...s,checkedAt:t+1},{...s,events:[e,e]},{...s,events:[{...e,organizerSlug:'../host'}]},{...s,events:[{...e,endsAt:t}]},{...s,events:[{...e,title:'<script>'}]}])a.equal(validateListing(bad,t),null);
const unknown=reconcileListing(null,{...s,source:ALL,events:[{...e,phase:'unknown',startsAt:null,participants:null}]},t);a.deepEqual(channelEvents(unknown,'host',t),[]);
const empty=reconcileListing(v,{...s,checkedAt:t+1000,events:[]},t+1000);a.equal(empty.status,'observed');a.deepEqual(empty.events,[]);
const html=fs.readFileSync('index.html','utf8');a.equal((html.match(/id="kick-official-events-guide"/g)||[]).length,1);a.ok(html.includes('href="'+SOURCE+'"'));a.ok(html.includes('href="'+ALL+'"'));a.ok(html.includes('href="/api/ranking-page"'));
for(const m of html.matchAll(/<script(?:\s[^>]*)?>([^]*?)<\/script>/gi))new Function(m[1]);
console.log('Kick event catalog: source, role, phase, stale, invalid input and navigation passed');

;{
 const {LIVE_SOURCE,liveEventLinks,attachLiveEventLinks}=require('../tools/kick-event-catalog.cjs');
 const snapshot={schema:1,source:LIVE_SOURCE,verified:true,checkedAt:t,events:[{id:'event1',title:'公式イベント',organizerSlug:'host',phase:'live',url:'https://kick.com/events/fixture',liveChannels:['guest']}]};
 const frame={source:'Kick公式API',fetchedAt:new Date(t).toISOString(),entries:[{id:'host',viewers:10,startedAt:t-60000},{id:'guest',viewers:20,startedAt:t-60000}]};
 const joined=attachLiveEventLinks(frame,JSON.stringify(snapshot),t);
 a.equal(joined.entries[0].kickLiveEvents,undefined);a.equal(joined.entries[1].kickLiveEvents[0].role,'participant');a.equal(joined.entries[1].viewers,20);
 a.equal(frame.entries[1].kickLiveEvents,undefined);
 a.deepEqual(liveEventLinks(snapshot,{...frame,stale:true},t),[]);
 a.deepEqual(liveEventLinks(snapshot,{...frame,source:'reference'},t),[]);
 a.deepEqual(liveEventLinks(snapshot,frame,t+120001),[]);
 a.deepEqual(liveEventLinks(snapshot,{...frame,entries:[{...frame.entries[1],startedAt:t+1}]},t),[]);
 a.deepEqual(liveEventLinks({...snapshot,events:[{...snapshot.events[0],phase:'upcoming'}]},frame,t),[]);
 a.deepEqual(liveEventLinks({...snapshot,events:[{...snapshot.events[0],url:'https://other.example/events/fixture'}]},frame,t),[]);
 a.equal(attachLiveEventLinks(joined,'invalid',t).entries[1].kickLiveEvents,undefined);
 const h=fs.readFileSync('rankings/index.html','utf8'),w=fs.readFileSync('worker.js','utf8');
 const fn=new Function('element',h.slice(h.indexOf('function kickLiveEventBadges('),h.indexOf('function renderRanking('))+';return kickLiveEventBadges')((tag,cls,text)=>({tag,cls,text,style:{},dataset:{}}));
 a.equal(fn(joined.entries[1],t)[0].href,'https://kick.com/events/fixture');a.equal(fn(joined.entries[1],t+120000).length,0);
 a.ok(w.includes('kickEventCatalog.attachLiveEventLinks('));a.ok(h.includes('for(const tag of kickLiveEventBadges(row))heading.append(tag)'));
 for(const m of h.matchAll(/<script(?:\s[^>]*)?>([^]*?)<\/script>/gi))new Function(m[1]);
 console.log('Live event channel evidence, freshness, restart, non-live organizer and badge checks passed');
}

;(async()=>{
 const {createLiveListingCollector,extractLiveEventCards,LIVE_SOURCE}=require('../tools/kick-event-catalog.cjs');
 const html='<html><head><link rel="canonical" href="https://kick.com/events/browse/live"></head><body><article class="group/live-event"><span data-testid="live-status-dot"></span><a href="/events/fixture">Test event</a><a href="/events/fixture?no-embedded-player=1&amp;c=guest" aria-label="guest">guest</a></article></body></html>';
 let now=t,calls=0,mode='ok';
 const collector=createLiveListingCollector(async url=>{
  a.equal(url,LIVE_SOURCE);calls++;
  if(mode==='fail')throw Error('HTTP 403');
  return mode==='empty'?'<html><head><link rel="canonical" href="'+LIVE_SOURCE+'"></head><body></body></html>':html;
 },()=>now);
 const results=await Promise.all([collector.read(),collector.read()]);a.equal(calls,1);a.equal(results[0],results[1]);
 a.equal(JSON.parse(results[0]).events[0].liveChannels[0],'guest');a.equal(collector.status().events,1);
 await collector.read();a.equal(calls,1);
 now+=60001;mode='fail';a.equal(await collector.read(),null);a.equal(collector.status().stage,'unavailable');a.equal(await collector.read(),null);a.equal(calls,2);
 now+=180001;mode='empty';a.equal(await collector.read(),null);a.equal(calls,3);
 now+=180001;mode='ok';a.ok(await collector.read());a.equal(calls,4);
 a.equal(extractLiveEventCards(html.replace('kick.com/events/browse/live','example.org/events/browse/live')),null);
 a.deepEqual(extractLiveEventCards(html.replace('aria-label="guest"','aria-label="other"')).events,[]);
 console.log('Automatic official event collector: source, single-flight, cache, backoff, empty and channel identity checks passed');
})().catch(e=>{console.error(e);process.exitCode=1;});

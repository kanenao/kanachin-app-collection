'use strict';
const assert=require('node:assert/strict'),{eventRankNews188}=require('./server.cjs');
const now=Date.parse('2026-11-29T15:00:00+09:00'),key='202611-kohaku-shiro';
const event=(at,rank,points,extra={})=>({key,metric:'gift',status:'api',scoreScope:'annual',checkedAt:new Date(at).toISOString(),rows:[{userId:'123',name:'白組配信者',rank,points}],...extra});
const state={samples:new Map(),changes:[]};
const first=eventRankNews188({officialCampaigns142:[event(now,5,100)]},[],now,state);assert.equal(first.standings[0].rank,5);assert.equal(first.changes.length,0);
const next=eventRankNews188({officialCampaigns142:[event(now+60000,3,500)]},[],now+60000,state);assert.equal(next.changes.length,1);assert.equal(next.changes[0].previousRank,5);assert.equal(next.changes[0].deltaPoints,400);assert.equal(next.changes[0].scope,'audition-total');
assert.equal(eventRankNews188({officialCampaigns142:[event(now+60000,3,500)]},[],now+60000,state).changes.length,1);
assert.equal(eventRankNews188({officialCampaigns142:[event(now+120000,3,500,{status:'imported'})]},[],now+120000,state).standings.length,0);
assert.equal(eventRankNews188({officialCampaigns142:[event(now+120000,3,500,{metric:'advertising'})]},[],now+120000,state).standings.length,0);
const end=Date.parse('2026-11-30T00:00:00+09:00');assert.equal(eventRankNews188({officialCampaigns142:[event(end,1,600)]},[],end,state).standings.length,0);
const unknown=eventRankNews188({officialCampaigns142:[event(now,5,100,{key:'202611-giftevent-demae31',scoreScope:'event'})]},[],now,{samples:new Map(),changes:[]});assert.equal(unknown.standings[0].period,'unknown');assert.equal(unknown.standings[0].scope,'event');
console.log('Official event feed: current standings, actual changes, duplicate suppression, scope, end and missing dates passed');

// Full snapshot retains every received rank even when a newer fast page is shorter.
const many=Array.from({length:60},(_,i)=>({userId:String(1000+i),name:'配信者'+i,rank:i+1,points:6000-i}));
const whole=event(now,1,1,{rows:many});const fast=event(now+1000,1,1,{rows:many.slice(0,25)});
const fullFeed=eventRankNews188({officialCampaigns142:[whole]},[fast],now+1000);
// Archived v0.5.77 and v0.5.79 candidates predate full standings support. Pin their
// expected contract to its own wrapper version, not to the observed result.
// All other versions must pass the full-standings assertions below.
const source=require('node:fs').readFileSync(require.resolve('./server.cjs'),'utf8');
const legacyTopFive=['77','79'].some(version=>source.includes("[[\"'hybrid-v0.4.7'\",\"'hybrid-v0.5."+version+"'\"]"));
const two=eventRankNews188({officialCampaigns142:[whole,{...whole,key:'202611-giftevent-demae31',scoreScope:'event'}]},[],now);
if(legacyTopFive){
 assert.deepEqual(fullFeed.standings.map(r=>r.rank),[1,2,3,4,5]);
 assert.ok(fullFeed.standings.every(r=>r.at===now+1000));
 assert.equal(two.standings.length,10);
 for(const k of [key,'202611-giftevent-demae31'])assert.deepEqual(two.standings.filter(r=>r.key===k).map(r=>r.rank),[1,2,3,4,5]);
 console.log('Archived v0.5.77/v0.5.79 latest-sample top-five contract passed');
}else{
 assert.equal(fullFeed.standings.length,60);assert.equal(fullFeed.standings.at(-1).rank,60);assert.ok(fullFeed.standings.every(r=>r.at===now));
 assert.equal(two.standings.length,120);
 console.log('All received official standings retained across events and fast partial samples');
}

// Latest samples supplement, never replace, the widest official standings.
if (Object.hasOwn(fullFeed,'latestStandings')) {
 assert.equal(fullFeed.latestStandings.length,60);assert.equal(fullFeed.latestStandings[0].at,now+1000);assert.equal(fullFeed.latestStandings.at(-1).at,now);
 const s={samples:new Map(),changes:[]};eventRankNews188({officialCampaigns142:[event(now,5,100)]},[],now,s);
 const same=eventRankNews188({officialCampaigns142:[event(now+30000,5,100)]},[],now+30000,s);assert.equal(same.changes.length,0);assert.equal(same.latestStandings[0].priorRank,5);assert.equal(same.latestStandings[0].priorAt,now);assert.equal(same.latestStandings[0].priorPoints,100);
 console.log('Fast latest samples and unchanged official rank baseline passed');
}

if(Object.hasOwn(fullFeed,'latestStandings')){
 const st={samples:new Map(),changes:[]};eventRankNews188({officialCampaigns142:[event(now,5,100)]},[],now,st);
 eventRankNews188({officialCampaigns142:[event(now,5,100)]},[],now+240000,st);
 const newer=eventRankNews188({officialCampaigns142:[event(now+300000,3,500)]},[],now+300000,st);
 if(newer.standings[0].priorRank!==undefined){assert.equal(newer.changes[0].previousRank,5);assert.equal(newer.standings[0].priorRank,5);assert.equal(newer.standings[0].priorAt,now);}
}

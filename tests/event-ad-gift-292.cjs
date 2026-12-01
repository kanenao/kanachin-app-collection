'use strict';
const a=require('node:assert/strict'),{eventRankNews188,eventCatalog142}=require('./server.cjs'),{eventArchive287}=require('./details.cjs'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const now=Date.parse('2026-12-02T00:00:00+09:00'),state={samples:new Map(),changes:[]};
const key='202611-nicoadevent-christmasbanner',gift='202611-giftevent-demae31';
a.equal(eventCatalog142().find(e=>e.key===key).metric,'advertising');
const event=(key,metric,at,rank,points,extra={})=>({key,metric,status:'api',scoreScope:'event',checkedAt:new Date(at).toISOString(),rows:[{userId:'123',name:'配信者',rank,points}],...extra});
const run=(rows,at,fast=[])=>eventRankNews188({officialCampaigns142:rows},fast,at,state);
a.equal(run([event(key,'advertising',now,3,100),event(gift,'gift',now,5,200)],now).changes.length,0);
const next=run([event(key,'advertising',now,3,100),event(gift,'gift',now+1000,5,250)],now+1000,[event(key,'advertising',now+1000,2,150)]);
a.equal(next.changes.length,2);a.equal(next.changes.find(e=>e.key===key).metric,'advertising');a.equal(next.changes.find(e=>e.key===key).previousRank,3);a.equal(next.changes.find(e=>e.key===gift).deltaPoints,50);
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'event-292-'));try{const archive=eventArchive287(next,now+1000,dir);a.equal(archive.history.find(e=>e.key===key).metric,'advertising');a.equal(archive.history.find(e=>e.key===gift).metric,'gift');}finally{fs.rmSync(dir,{recursive:true,force:true});}
a.equal(run([event(key,'gift',now+2000,1,999)],now+2000).standings.length,0);
a.equal(run([event(key,'advertising',now+3000,1,200,{end:now+3000})],now+3000).standings.length,0);
const gap={samples:new Map(),changes:[]};const runGap=(rows,at)=>eventRankNews188({officialCampaigns142:rows},[],at,gap);
runGap([event(key,'advertising',now,4,100)],now);
a.equal(runGap([],now+1000).standings.length,0);a.equal(gap.samples.size,1);
const restored=runGap([event(key,'advertising',now+2000,3,200)],now+2000);a.equal(restored.changes[0].previousRank,4);a.equal(restored.changes[0].deltaPoints,100);
const ended=runGap([event(key,'advertising',now+3000,3,200,{end:now+3000})],now+3000);a.ok(ended.endedKeys.includes(key));a.equal(gap.samples.size,0);
console.log('Shared advertising and gift event standings, fast update, KEEP, archive, metric separation, short outage recovery and end guard passed');

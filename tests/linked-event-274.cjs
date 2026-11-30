'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
for(const file of ['rankings/index.html','/tmp/safe-gift-home184.html']){
 const html=fs.readFileSync(file,'utf8'),i=html.indexOf('function gnEventHistory275('),j=html.indexOf('function gnLinkedLine274(',i);assert.ok(i>0&&j>i,file);
 const ctx={gnMergeRevenue262:d=>d.events,gnNum180:n=>String(n),Date,Map,Set};const fn=vm.runInNewContext(html.slice(i,j)+'\ngnLinkedEvent274',ctx);
 const now=Date.now(),s={key:'gift-event',title:'開催中',period:'active',userId:'123',name:'配信者',rank:3,points:1000,at:now-10000},upper={...s,userId:'456',rank:2,points:1200},gift={key:'receipt',userId:'123',point:250,name:'花束',at:now-5000,status:'observed'};
 const d={status:'ok',events:[gift,{...gift}],eventNews:{events:[{key:s.key,period:'active'}],standings:[s,upper],changes:[]}};
 let rows=fn(d,now);assert.equal(rows.length,1);assert.equal(rows[0].points,1000);assert.match(rows[0].outlook,/逆転圏内/);assert.match(rows[0].move,/反映待ち/);
 d.eventNews.standings=[{...s,at:now},{...upper,at:now}];d.eventNews.changes=[];rows=fn(d,now);assert.match(rows[0].move,/KEEP（順位維持）/);assert.equal(rows[0].officialDelta,0);assert.doesNotMatch(rows[0].outlook,/逆転圏内/);
 const independent={...d,eventNews:{...d.eventNews,latestStandings:[{...s,at:now,priorAt:now-10000,priorRank:3,priorPoints:1000},{...upper,at:now}]}};if(html.includes('f.latestStandings')){rows=fn(independent,now,new Map());assert.match(rows[0].move,/KEEP（順位維持）/);assert.equal(rows[0].officialDelta,0);}
 d.eventNews.events[0].period='ended';assert.equal(fn(d,now).length,0);d.eventNews.events[0].period='active';d.eventNews.standings=[{...s,stale:true}];assert.equal(fn(d,now).length,0);
}
console.log('Linked gift event news: identity, deduplication, conditional estimate, KEEP, ended/stale exclusion');

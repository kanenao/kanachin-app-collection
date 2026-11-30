'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const worker=fs.readFileSync('worker.js','utf8'),i=worker.indexOf('function validGiftImage184('),j=worker.indexOf('async function cfGiftNews180(',i);
assert.ok(i>=0&&j>i);const safe=vm.runInNewContext(worker.slice(i,j)+';safeGiftNews180',{URL});
const now=Date.parse('2026-11-30T13:00:00Z'),key='202611-giftevent-demae31',gift={id:'lv123456',key:'a'.repeat(24),userId:'123',program:'fixture',name:'挨拶',point:100,at:now-1000,status:'observed',eventRanks:[{key,title:'出前館',source:'official-api',scope:'event',rank:30,points:15780,checkedAt:new Date(now-2000).toISOString()}]};
const standing={id:key+':123',key,title:'出前館',userId:'123',name:'fixture',rank:30,points:15780,at:now-2000,period:'active'};
const d={status:'ok',checkedAt:now,events:[gift],rows:[],eventNews:{events:[{key,title:'出前館',period:'active'},{key,title:'duplicate',period:'active'},{key:'202611-kohaku-aka',period:'active'},{key:'fake',period:'active'}],standings:[standing],changes:[]},revenueCoverage:{since:now-86400000,programs:5}};
const out=safe(d,now);assert.equal(out.eventNews.events.length,1);assert.equal(out.eventNews.events[0].key,key);assert.equal(out.events[0].eventRanks[0].rank,30);assert.equal(out.revenueCoverage.programs,5);
for(const path of ['index.html','rankings/index.html']){const h=fs.readFileSync(path,'utf8'),a=h.indexOf('function gnEventRows267('),b=h.indexOf('function gnEventTicker192(){',a);assert.ok(a>=0&&b>a);const news=vm.runInNewContext(h.slice(a,b)+';gnEventRows267');const result=news(out,now);assert.equal(result.length,1,path);assert.equal(result[0].giftPoint,100);assert.equal(result[0].points,15780);assert.equal(result[0].giftPending,true);}
assert.equal(safe({...d,eventNews:{...d.eventNews,standings:[]}},now).eventNews.events.length,0);
assert.equal(safe({...d,eventNews:{...d.eventNews,events:[{key,period:'ended'}]}},now).eventNews.events.length,0);
console.log('Cloudflare relay preserves active event gift metadata and KEEP news; excludes ended and unverified events');

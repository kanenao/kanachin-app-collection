'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),w=fs.readFileSync('worker.js','utf8'),h=fs.readFileSync('rankings/index.html','utf8');
const f=new Function(w.slice(w.indexOf('function enhancedHomeFrames('),w.indexOf('function homeThumbnailTarget('))+';return enhancedHomeFrames')();
const now=Date.parse('2026-11-29T06:00:00Z'),stamp=new Date(now).toISOString(),r={id:'lv123456',nicoGiftIncomeEstimate:{model:'gift-scenarios-201',points:10000,at:now,jpy:999999,actualJpy:999999,count:10,catalogMatchedCount:5,catalogPointSum:5000,catalogCoverage:100,recent10m:{points:1000,count:1,at:now,partial:true,jpy:9999}}};
const d={server:'LIVE Ranking Server',mode:'hybrid-v0.5.83',status:'OK',updatedAt:stamp,niconicoSource:'ニコニコ生放送・公式直接取得',niconicoFetchedAt:stamp,kickFetchedAt:stamp,niconicoStale:false,kickStale:false,niconico:[r],kick:[]};
const read=()=>f(d,now).frames.nico.entries[0].nicoGiftIncomeEstimate;
assert.equal(read().jpy,4000);assert.equal(read().actualJpy,null);assert.equal(read().catalogCoverage,50);assert.equal(read().recent10m.jpy,400);r.nicoGiftIncomeEstimate.at=now-240001;assert.equal(read(),undefined);assert.ok(h.includes('全pt有償と仮定・実収益不明'));for(const m of h.matchAll(/<script[^>]*>([^]*?)<[/]script>/gi))new Function(m[1]);

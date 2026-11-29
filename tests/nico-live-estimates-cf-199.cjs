'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),w=fs.readFileSync('worker.js','utf8'),h=fs.readFileSync('rankings/index.html','utf8');
const f=new Function(w.slice(w.indexOf('function enhancedHomeFrames('),w.indexOf('function homeThumbnailTarget('))+';return enhancedHomeFrames')();
const now=Date.parse('2026-11-29T06:00:00Z'),stamp=new Date(now).toISOString(),r={id:'lv123456',activeEstimate:15,activeEstimateAt:now,activeEstimateSeconds:600,nicoConcurrentEstimate:{low:30,value:50,high:100,at:now,model:'arrival-stay-3-5-10-v1'},nicoGiftIncomeEstimate:{points:10000,jpy:9999,at:now,model:'hypothetical-40pct-v1'}};
const d={server:'LIVE Ranking Server',mode:'hybrid-v0.5.82',status:'OK',updatedAt:stamp,niconicoSource:'ニコニコ生放送・公式直接取得',niconicoFetchedAt:stamp,kickFetchedAt:stamp,niconicoStale:false,kickStale:false,niconico:[r],kick:[]};
const read=()=>f(d,now).frames.nico.entries[0];assert.equal(read().activeEstimate,15);assert.equal(read().nicoConcurrentEstimate.value,50);assert.equal(read().nicoGiftIncomeEstimate.jpy,4000);r.active10m=5;assert.equal(read().activeEstimate,undefined);r.nicoGiftIncomeEstimate.at=now-180001;assert.equal(read().nicoGiftIncomeEstimate,undefined);
assert.ok(h.includes('同時視聴者（試算）'));assert.ok(h.includes('ギフト収益試算（仮40%）'));for(const m of h.matchAll(/<script[^>]*>([^]*?)<[/]script>/gi))new Function(m[1]);

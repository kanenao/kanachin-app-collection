'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),w=fs.readFileSync('worker.js','utf8'),h=fs.readFileSync('rankings/index.html','utf8');
const f=new Function(w.slice(w.indexOf('function enhancedHomeFrames('),w.indexOf('function homeThumbnailTarget('))+';return enhancedHomeFrames')();
const now=Date.parse('2026-11-29T06:00:00Z'),stamp=new Date(now).toISOString(),r={id:'lv123456',visitors:1000,nicoConcurrentEstimate:{low:30,value:50,high:95,at:now,seconds:1800,samples:31,model:'arrival-cohort-exp-3-5-10-v2'}};
const d={server:'LIVE Ranking Server',mode:'hybrid-v0.5.83',status:'OK',updatedAt:stamp,niconicoSource:'ニコニコ生放送・公式直接取得',niconicoFetchedAt:stamp,kickFetchedAt:stamp,niconicoStale:false,kickStale:false,niconico:[r],kick:[]};
const read=()=>f(d,now).frames.nico.entries[0].nicoConcurrentEstimate;
assert.equal(read().value,50);assert.equal(read().coverage,'extended');assert.equal(read().partial,true);r.nicoConcurrentEstimate.seconds=120;assert.equal(read().coverage,'warming');r.nicoConcurrentEstimate.seconds=1;assert.equal(read(),undefined);r.nicoConcurrentEstimate.seconds=600;r.nicoConcurrentEstimate.high=1001;assert.equal(read(),undefined);r.nicoConcurrentEstimate.high=95;r.nicoConcurrentEstimate.at=now-180001;assert.equal(read(),undefined);
assert.ok(h.includes('同時視聴者（試算）'));assert.ok(h.includes('観測待ち・更新待ち'));for(const m of h.matchAll(/<script[^>]*>([^]*?)<[/]script>/gi))new Function(m[1]);

'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),w=fs.readFileSync('worker.js','utf8'),h=fs.readFileSync('rankings/index.html','utf8');
const f=new Function(w.slice(w.indexOf('function kickJapaneseDisplay197('),w.indexOf('function kickPage(payload)'))+'\n'+w.slice(w.indexOf('function enhancedHomeFrames('),w.indexOf('function homeThumbnailTarget('))+';return enhancedHomeFrames')();
const now=Date.parse('2026-11-29T06:00:00Z'),stamp=new Date(now).toISOString(),k={id:'example',kickKppEstimate:{status:'estimated',jpy:25,observedSeconds:60,participation:'confirmed',participationCheckedAt:now}};
const d={server:'LIVE Ranking Server',mode:'hybrid-v0.5.82',status:'OK',updatedAt:stamp,niconicoSource:'ニコニコ生放送・公式直接取得',niconicoFetchedAt:stamp,kickFetchedAt:stamp,niconicoStale:false,kickStale:false,niconico:[],kick:[k]};
const read=()=>f(d,now).frames.kick.entries[0].kickKppEstimate;
assert.equal(read().jpy,25);k.kickKppEstimate.participation='verified-only';assert.equal(read().jpy,null);k.kickKppEstimate.participation='confirmed';k.kickKppEstimate.participationCheckedAt=now-31*86400000;assert.equal(read().participation,'expired');assert.equal(read().jpy,null);
assert.ok(h.includes('認証済み・参加未確認'));assert.ok(h.includes('ID再確認待ち'));for(const m of h.matchAll(/<script[^>]*>([^]*?)<[/]script>/gi))new Function(m[1]);
console.log('KPP evidence display and stale/unknown amount suppression passed');

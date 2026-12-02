'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),w=fs.readFileSync('worker.js','utf8'),h=fs.readFileSync('rankings/index.html','utf8');
const f=new Function(w.slice(w.indexOf('function kickJapaneseDisplay197('),w.indexOf('function kickPage(payload)'))+'\n'+w.slice(w.indexOf('function enhancedHomeFrames('),w.indexOf('function homeThumbnailTarget('))+';return enhancedHomeFrames')();
const now=Date.parse('2026-11-29T06:00:00Z'),stamp=new Date(now).toISOString(),k={id:'example',kickVerified:true,kickVerifiedAt:now};
const d={server:'LIVE Ranking Server',mode:'hybrid-v0.5.80',status:'OK',updatedAt:stamp,niconicoSource:'ニコニコ生放送・公式直接取得',niconicoFetchedAt:stamp,kickFetchedAt:stamp,niconicoStale:false,kickStale:false,niconico:[],kick:[k]};
const read=()=>f(d,now).frames.kick.entries[0];
assert.equal(read().kickVerified,true);k.kickVerified=false;assert.equal(read().kickVerified,false);k.kickVerified='true';assert.equal(read().kickVerified,null);k.kickVerified=true;k.kickVerifiedAt=now-86400001;assert.equal(read().kickVerified,null);
assert.ok(h.includes('if(row.kickVerified===true)'));assert.ok(h.includes('background:#53fc18'));assert.ok(h.includes('Kick認証済み（KPP参加とは別）'));for(const m of h.matchAll(/<script[^>]*>([^]*?)<[/]script>/gi))new Function(m[1]);
console.log('Verified badge Cloudflare parity and script syntax passed');

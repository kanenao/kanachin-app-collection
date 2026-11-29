'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),w=fs.readFileSync('worker.js','utf8'),h=fs.readFileSync('rankings/index.html','utf8');
const f=new Function(w.slice(w.indexOf('function kickJapaneseDisplay197('),w.indexOf(' if(!Array.isArray(payload?.data))throw Error("Kick応答形式が不正");',w.indexOf('function kickJapaneseDisplay197(')))+';return kickJapaneseDisplay197')();
assert.equal(f(58262995,'pokekamen'),'ポケカメン');assert.equal(f('59161152','teamtemaki'),'テマキ');assert.equal(f('86860872','abzou'),'海老蔵🦐');assert.equal(f('56511144','yokoyamamidori'),'横山緑');assert.equal(f('58262995','本人の日本語名'),'本人の日本語名');assert.equal(f('99999999','unknown'),'unknown');assert.equal(f('constructor','unknown'),'unknown');
assert.ok(h.includes('kick-original-id-197'));assert.ok(h.includes('encodeURIComponent(row.id)'));for(const m of h.matchAll(/<script[^>]*>([^]*?)<[/]script>/gi))new Function(m[1]);
console.log('Cloudflare Japanese name dictionary and original link passed');

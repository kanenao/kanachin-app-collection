import fs from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {walkingTvHtml753} from '../rankings/walking-tv-753.mjs';
const raw=fs.readFileSync('rankings/kick-walking-2026.html','utf8');
for(const page of [raw,walkingTvHtml753(raw)]){
 for(const m of page.matchAll(/<script(?: [^>]*)?>([\s\S]*?)<\/script>/g))new vm.Script(m[1]);
 assert.ok(page.includes('#walkMultiGrid719>.walk-multi-card719:not([data-live=true]){display:none!important}'));
 assert.ok(page.includes('providedParticipants824'));
 const start=page.indexOf('function syncSelectedLive899('),end=page.indexOf('function paintMulti719(',start);
 const ctx={multiAll719:false,multiOpen719:new Set(['a']),autoResume899:new Set(),resumeWanted806:new Set(),selectedStart806:new Map([['a',1]]),rowStart719:r=>r.start};
 ctx.openSelection806=(id,r)=>{ctx.autoResume899.delete(id);ctx.resumeWanted806.delete(id);ctx.multiOpen719.add(id);ctx.selectedStart806.set(id,r.start);};
 vm.createContext(ctx);vm.runInContext(page.slice(start,end),ctx);
 ctx.syncSelectedLive899(new Map(),{partial:true});assert.ok(ctx.multiOpen719.has('a'));
 ctx.syncSelectedLive899(new Map(),{partial:false});assert.equal(ctx.multiOpen719.has('a'),false);assert.ok(ctx.autoResume899.has('a'));
 ctx.syncSelectedLive899(new Map([['a',{start:2}],['b',{start:3}]]),{partial:false});assert.ok(ctx.multiOpen719.has('a'));assert.equal(ctx.multiOpen719.has('b'),false);assert.equal(ctx.selectedStart806.get('a'),2);
 ctx.multiAll719=true;ctx.syncSelectedLive899(new Map([['a',{start:2}],['b',{start:3}]]),{partial:false});assert.ok(ctx.multiOpen719.has('b'));
 ctx.syncSelectedLive899(new Map(),{partial:false});assert.equal(ctx.multiOpen719.size,0);
 ctx.syncSelectedLive899(new Map([['b',{start:4}]]),{partial:false});assert.ok(ctx.multiOpen719.has('b'));assert.equal(ctx.selectedStart806.get('b'),4);
 assert.ok(page.includes('autoResume899.clear();'));
 assert.ok(page.includes("const reserve854=p.slug==='gorori3737'&&inEvent&&!!r&&!open&&!videoOnly724;"));
}
console.log('PASS: both entry points, confirmed/unknown transitions, selected auto-resume, all-view new LIVE, roster retention');

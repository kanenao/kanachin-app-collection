'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const manifest=JSON.parse(fs.readFileSync('live-ranking-updates/manifest.json','utf8'));
const bundle=JSON.parse(fs.readFileSync('live-ranking-updates/'+manifest.bundle,'utf8'));
const src=bundle.files['details.cjs'],server=bundle.files['server.cjs'];
const start=src.indexOf('function nicoAudience318('),end=src.indexOf('module.exports.nicoAudience318=',start);
assert.ok(start>=0&&end>start);
const estimate=vm.runInNewContext(src.slice(start,end)+';nicoAudience318');
const now=1800000000000,base={id:'lv123456789',startedAt:now-600000,visitorsAt:now,visitors:100};
const first=estimate(base,[],now);assert.equal(first.initial,true);assert.equal(first.at,now);assert.ok(first.value>0);
const points=[{t:now-180000,n:70},{t:now-120000,n:80},{t:now-60000,n:90},{t:now,n:100}];
const stable=estimate(base,points,now);assert.equal(stable.initial,false);assert.equal(stable.samples,4);assert.equal(stable.coverage,100);assert.equal(stable.model,'arrival-cohort-survival-v3');
for(const n of [first,stable,estimate({...base,visitors:0},[],now),estimate({...base,visitors:5},points,now)]){
 assert.ok(Number.isSafeInteger(n.low)&&Number.isSafeInteger(n.value)&&Number.isSafeInteger(n.high));assert.ok(0<=n.low&&n.low<=n.value&&n.value<=n.high);assert.ok(n.high<=100);
}
assert.equal(estimate({...base,visitors:0},[],now).value,0);
assert.equal(estimate({...base,visitors:5},points,now).initial,true);
assert.equal(estimate({...base,visitorsAt:now-180001},[],now),null);
assert.equal(estimate({...base,visitorsAt:now+30001},[],now),null);
assert.equal(estimate({...base,visitorsAt:undefined},[],now),null);
assert.equal(estimate({...base,visitors:null},[],now),null);
assert.equal(estimate({...base,startedAt:now+1},[],now),null);
const m=server.match(/function nicoConcurrentFresh319\(cv,now=Date\.now\(\)\)\{[^}]+\}/);
assert.ok(m,'freshness guard exists in shipped server');
const fresh=vm.runInNewContext(m[0]+';nicoConcurrentFresh319');
assert.equal(fresh(stable,now),true);assert.equal(fresh({...stable,at:now-180000},now),true);
assert.equal(fresh({...stable,at:now-180001},now),false);assert.equal(fresh({...stable,at:now+30001},now),false);
assert.equal(fresh({...stable,at:undefined},now),false);assert.equal(fresh({...stable,low:stable.value+1},now),false);
assert.equal(fresh({...stable,low:0,value:0,high:0},now),true);
console.log('Nico audience: first estimate, observed history, reset, valid zero, missing and expired values, display freshness guard passed');

// The Worker once compared the model name exactly, so a home update that renamed
// the model silently hid the number. Follow the shipped estimate to the public page.
const worker=fs.readFileSync('worker.js','utf8'),page=fs.readFileSync('rankings/v23.html','utf8');
const {publicIndependentEvents625}=require('../rankings/independent-event-observations-625.mjs');
const {legacyTeamReference538}=require('../rankings/kick-team-roster.mjs');
const toFrames=new Function('publicIndependentEvents625','legacyTeamReference538',worker.slice(worker.indexOf('function enhancedHomeFrames('),worker.indexOf('function homeThumbnailTarget('))+';return enhancedHomeFrames')(publicIndependentEvents625,legacyTeamReference538);
const rankingLite=new Function(worker.slice(worker.indexOf('function rankingLite('),worker.indexOf('async function rankingBriefResponse('))+';return rankingLite')();
const {value,rankRows}=new Function(page.match(/<script id="ranking-next-core">([^]*?)<\/script>/)[1]+';return {value,rankRows}')();
const stamp=new Date(now).toISOString();
const shown=cv=>{
 const home={server:'LIVE Ranking Server',mode:'hybrid-v'+manifest.version,status:'OK',updatedAt:stamp,niconicoSource:'ニコニコ生放送・公式直接取得',niconicoFetchedAt:stamp,kickFetchedAt:stamp,niconicoStale:false,kickStale:false,niconico:[{...base,nicoConcurrentEstimate:cv}],kick:[]};
 const full=toFrames(JSON.parse(JSON.stringify(home)),now),frames=[full,rankingLite(full,'nico')].map(d=>d.frames.nico);
 for(const frame of frames)assert.equal(rankRows(frame,'nico','viewers',now).length,value('nico','viewers',frame.entries[0],now)===null?0:1);
 return frames.map(frame=>value('nico','viewers',frame.entries[0],now));
};
for(const cv of [stable,first,{...stable,low:0,value:0,high:0},{...stable,model:'renamed-by-a-later-home-update'}])assert.deepEqual(shown(cv),[cv.value,cv.value],cv.model);
for(const cv of [undefined,null,{...stable,at:now-180001},{...stable,at:now+30001},{...stable,low:stable.value+1},{...stable,high:stable.value-1},{...stable,value:-1},{...stable,value:null}])assert.deepEqual(shown(cv),[null,null]);
console.log('Nico audience: shipped estimate reaches the desktop and mobile ranking through the Worker; expired and malformed values stay hidden');

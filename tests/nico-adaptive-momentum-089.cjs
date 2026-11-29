'use strict';
const assert=require('node:assert/strict'),{createNicoMomentum212,unlimitedMomentum175}=require('./server.cjs');
const t=1800000000000, start=t-7200000;
const row=(id,n,at,extra={})=>({id,startedAt:start,comments:n,visitors:n,advertising:n*10,gift:n*10,commentsAt:at,visitorsAt:at,advertisingAt:at,giftAt:at,...extra});
const f=createNicoMomentum212();
for(let i=0;i<=10;i++){const at=t+i*60000;f([row('old',100000+i,at),row('new',100+i*20,at)],at,'official');}
let at=t+660000;let r=f([row('old',100011,at),row('new',400,at)],at,'official');
assert.equal(r.rows[0].id,'new');assert.ok(r.rows[0].scoreContributions.commentsRate.boost>1);assert.equal(r.rows[0].scoreModel,'nico-adaptive-momentum-v2');
assert.equal(f([row('old',100011,at),row('new',400,at)],at,'official').rows[0].momentumScore,r.rows[0].momentumScore);
const g=createNicoMomentum212(),a={id:'a',startedAt:start,active10m:100,activitySampleEnd:at/1000,activeEstimate:1000,activeEstimateAt:at};
assert.equal(g([a],at).rows[0].scoreContributions.active10m.value,100);
assert.equal(g([{...a,activitySampleEnd:(at-300000)/1000}],at).rows[0].scoreContributions.active10m.value,1000);
assert.equal(g([{...a,activitySampleEnd:(at-300000)/1000,activeEstimateAt:at-300000}],at).rows[0].momentumScore,null);
assert.equal(g([{id:'x'}],at).rows[0].momentumScore,null);
assert.equal(g([row('x',1,at-500000)],at).rows[0].momentumScore,null);
const h=createNicoMomentum212();h([row('x',100,at-120000)],at-120000,'a');assert.equal(h([row('x',1,at)],at,'a').rows[0].scoreContributions.commentsRate.points,null);
h([row('x',2,at+60000)],at+60000,'a');assert.equal(h([row('x',50,at+120000)],at+120000,'b').rows[0].scoreContributions.commentsRate.points,null);
assert.equal(unlimitedMomentum175([{id:'k',viewers:100}],'kick',at).rows[0].momentumScore,1000);
console.log('Nico adaptive momentum: live growth outranks old totals, adaptive boost, stale/missing and measured priority, source/counter reset, Kick unchanged passed');

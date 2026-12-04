'use strict';
const assert=require('node:assert/strict'),{summarizeViewerSamples:summary}=require('../tools/kick-viewer-summary.cjs');
const t=1800000000000,M=60000,fixture=()=>({streamKey:"fixture",startedAt:t,now:t+5*M,samples:[{at:t+M,viewers:100},{at:t+2*M,viewers:200},{at:t+3*M,viewers:300},{at:t+4*M,viewers:100},{at:t+5*M,viewers:100}].map(x=>({...x,streamKey:"fixture",startedAt:t,official:true,stale:false}))});
const cases=[["no synthetic zero",x=>x,{"average":175,"peak":300,"coverage":80,"current":100,"observedSeconds":240,"viewerHours":11.67}],
["irregular sample",x=>{x.samples[1].at=t+M+30000;return x},{"average":187.5,"coverage":80}],
["missing point",x=>{x.samples.splice(2,1);return x},{"average":125,"coverage":40,"observedSeconds":120}],
["explicit stale",x=>{x.samples[2].stale=true;return x},{"average":125,"coverage":40}],
["ended",x=>{x.endedAt=t+5*M;return x},{"current":null,"average":175}],
["old last",x=>{x.now=t+8*M;return x},{"current":null,"coverage":50}],
["wrong broadcast",x=>{x.samples[2].streamKey="other";return x},{"average":125,"coverage":40}],
["duplicate identical",x=>{x.samples.push({...x.samples[2]});return x},{"sampleCount":5,"average":175}],
["duplicate conflict",x=>{x.samples.push({...x.samples[2],viewers:500});return x},{"status":"insufficient","reason":"conflicting-sample"}],
["single observation",x=>{x.samples=x.samples.slice(-1);return x},{"status":"point-only","average":null,"peak":100,"current":100,"coverage":0}],
["zero observations",x=>{x.samples=[];return x},{"status":"insufficient","peak":null}],
["actual zero",x=>{x.samples[0].viewers=0;return x},{"average":162.5,"peak":300}],
["future sample",x=>{x.samples.push({...x.samples[0],at:t+7*M,viewers:999});return x},{"peak":300}],
["invalid final sample",x=>{x.samples[4].official=false;return x},{"current":null,"coverage":60}]];
for(const [name,edit,want] of cases){const x=edit(fixture()),before=JSON.stringify(x),actual=summary(x);for(const [k,v] of Object.entries(want))assert.equal(actual[k],v,name+': '+k);assert.equal(JSON.stringify(x),before);assert.ok(!Object.hasOwn(actual,'correctedViewers'));}
console.log('Kick official viewer summary: 14 cases passed');

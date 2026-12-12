'use strict';
const assert=require('node:assert/strict'),{analyzeViewerObservation:analyze}=require('../tools/kick-viewer-observation.cjs');
const now=1800000000000,fixture=()=>Array.from({length:16},(_,i)=>({streamKey:"fixture@1",startedAt:now-40*60000,at:now-(15-i)*60000,official:true,stale:false,viewers:i<5?100:240,chatUsers:12,chatWindowSeconds:600,chatComplete:true,chatSource:"official-received",chatAt:now-(15-i)*60000,raidStatus:"none-confirmed"}));
const cases=[["step",x=>x,"review"],
["raid",x=>{x[6].raidStatus="observed";return x},"context"],
["unknown raid",x=>{x[6].raidStatus="unknown";return x},"context"],
["organic",x=>{x.slice(5).forEach(p=>p.chatUsers=25);return x},"no-pattern"],
["restart",x=>{x[8].streamKey="other";return x},"insufficient"],
["stale",x=>{x[9].stale=true;return x},"insufficient"],
["no chat",x=>{x[8].chatComplete=false;return x},"insufficient"],
["gap",x=>{x[7].at-=30000;return x},"insufficient"],
["transient",x=>{x.slice(7).forEach(p=>p.viewers=100);return x},"no-pattern"],
["startup",x=>{x.forEach(p=>p.startedAt=now-16*60000);return x},"insufficient"]];
for(const [name,edit,want] of cases){const input=edit(fixture()),before=JSON.stringify(input),result=analyze(input,now);assert.equal(result.status,want,name);assert.equal(JSON.stringify(input),before,name+' must not mutate official data');assert.ok(!Object.hasOwn(result,'correctedViewers'));} 
assert.equal(analyze([],now).status,'insufficient');
console.log('Kick viewer observation: 11 fixtures passed; official values untouched');

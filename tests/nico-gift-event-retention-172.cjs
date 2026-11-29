'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {createGiftEventArchive172:create}=require('./live-stats.cjs');
const root=fs.mkdtempSync(path.join(os.tmpdir(),'nico-event-archive-'));
const t=Date.parse('2026-11-01T00:00:00Z'),day=86400000;
const row={id:'lv123',userId:'11',providerKind:'user'},row2={...row,id:'lv456'};
const ev=(key,start,end,checkedAt,opts={})=>({key,title:key,metric:'gift',status:'api',start,end,checkedAt,rows:[{userId:'11'}],...opts});
const gift=(id,time)=>({id,itemId:'flower',name:'花束',point:100,at:time/1000});
const load=(key,id,time)=>JSON.parse(fs.readFileSync(path.join(root,key,id,new Date(time).toISOString().slice(0,10)+'.json'),'utf8')).events;
try{
 let a=create(root);const g=gift('one',t+1000),late=gift('late',t+3*day+1000);
 let events=[ev('first',t,t+3*day,t+2000),ev('second',t,t+7*day,t+2000),ev('unknown',null,null,t+2000),ev('ad',t,t+7*day,t+2000,{metric:'advertising'})];
 a.sync([row],events,[],t+2000,new Map([['lv123',{events:new Map([[g.id,g]])}]]));a.save(row.id,[g,g,gift('before',t-1000)],(t+2000)/1000);
 assert.equal(load('first',row.id,t).length,1);assert.equal(load('second',row.id,t).length,1);assert.equal(fs.existsSync(path.join(root,'ad')),false);
 a.save(row.id,[gift('unknown1',t+3000)],(t+4000)/1000);assert.equal(load('unknown',row.id,t).length,1);
 a.sync([row2],events.map(x=>({...x,checkedAt:t+3*day+2000})),[],t+3*day+2000);a.save(row2.id,[late],(t+3*day+2000)/1000);
 assert.equal(load('second',row2.id,t+3*day).length,1);assert.equal(fs.existsSync(path.join(root,'first',row2.id)),false);
 assert.equal(load('first',row.id,t).length,2);assert.equal(a.status(t+3*day+2000).events.find(x=>x.key==='first').status,'ended');
 a=create(root);a.sync([row],events.map(x=>({...x,checkedAt:t+4*day})),[],t+4*day);a.save(row.id,[g],(t+4*day)/1000);assert.equal(load('second',row.id,t).length,2);
 assert.equal(load('first',row.id,t).length,2);
 a.sync([row], [ev('dateonly',t,t+day,t+4*day,{calendarBounds:true})],[],t+4*day);assert.equal(a.status(t+4*day).events.find(x=>x.key==='dateonly').status,'end-unconfirmed');
}finally{fs.rmSync(root,{recursive:true,force:true});}
console.log('Event-specific retention, overlap, next program, unknown end, restart dedup passed');

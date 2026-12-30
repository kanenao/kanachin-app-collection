import assert from 'node:assert/strict';
import {KICK_NAMES720,kickNameRow720,kickFrameNames720,kickDirectoryNames720,exactKickAlias720,verifiedKickName720,kickGiftNames720} from '../rankings/kick-display-names-720.mjs';
assert.equal(KICK_NAMES720.length,24);
assert.equal(new Set(KICK_NAMES720.map(x=>x.slug)).size,24);
assert.equal(new Set(KICK_NAMES720.map(x=>x.id)).size,24);
for(const v of KICK_NAMES720){
 const row={id:v.slug,viewerBroadcasterId288:Number(v.id),name:v.slug,title:'fixture',viewers:50};
 const result=kickNameRow720(row);assert.equal(result.name,v.name);assert.equal(result.kickOriginalName,v.slug);assert.equal(result.kickNameReference720.url,'https://kick.com/'+v.slug);assert.equal(row.name,v.slug);assert.equal(result.viewers,row.viewers);
 assert.equal(kickNameRow720({...row,viewerBroadcasterId288:1}).name,v.slug);
 assert.equal(kickNameRow720({...row,kickOfficialId:1}).name,v.slug);
 assert.equal(kickNameRow720({...row,viewerBroadcasterId288:null}).name,v.slug);
 assert.equal(kickNameRow720({...row,platform:'nico'}).name,v.slug);
 const d=kickDirectoryNames720({status:'ok',platform:'kick',rows:[{id:'u'+v.id,slug:v.slug,name:v.slug}]},'kick');assert.equal(d.rows[0].name,v.name);
}
const doku=KICK_NAMES720.find(x=>x.slug==='doku_m');
const ref=kickNameRow720({id:'doku_m',viewerBroadcasterId288:57834074,name:'doku_M'});assert.equal(ref.name,'どくＭ');
assert.equal(kickNameRow720({id:'koiwaiking',viewerBroadcasterId288:131890019,name:'小岩井温汁せろり'}).name,'小岩井温汁せろり');
assert.equal(kickNameRow720({id:'u57834074',slug:'other',name:'doku_M'}).name,'doku_M');
assert.equal(kickNameRow720({id:'doku_m',viewerBroadcasterId288:57834074,name:'doku_M',profilePicture:'https://files.kick.com/images/user/123/profile_image/foo.webp'}).name,'doku_M');
assert.equal(exactKickAlias720('どくM').id,doku.id);assert.equal(exactKickAlias720('山田'),null);assert.equal(exactKickAlias720('だーやま'),null);
const nico={entries:[{id:'doku_m',name:'Nico'}]},kick={entries:[{id:'doku_m',name:'doku_M',viewerBroadcasterId288:57834074}]},frames=kickFrameNames720({frames:{nico,kick}});
assert.equal(frames.frames.nico,nico);assert.equal(frames.frames.kick.entries[0].name,'どくＭ');
const detail=kickDirectoryNames720({status:'ok',platform:'kick',profile:{slug:'doku_m',name:'doku_M'},rows:[]},'kick','u57834074');assert.equal(detail.profile.name,'どくＭ');assert.equal(detail.profile.id,'u57834074');
console.log('PASS 24 independently account-bound display references, historical original/IDs, conflict/unknown/Nico guards');

const event={id:'event-identity',slug:'doku_m',channelId:'57834074',amount:99};const eventDisplay=kickGiftNames720({events:[event]},true).events[0];assert.equal(eventDisplay.name,'どくＭ');assert.equal(eventDisplay.id,event.id);assert.equal(eventDisplay.amount,99);assert.equal(event.name,undefined);assert.equal(kickGiftNames720({events:[{...event,channelId:'1'}]},true).events[0].name,undefined);assert.equal(kickGiftNames720({rows:[{id:'57834074',slug:'doku_m',rank:1}]},false).rows[0].name,'どくＭ');

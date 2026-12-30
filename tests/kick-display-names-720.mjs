import assert from 'node:assert/strict';
import {KICK_NAMES720,kickNameRow720,kickFrameNames720,kickDirectoryNames720,exactKickAlias720,verifiedKickName720,kickGiftNames720} from '../rankings/kick-display-names-720.mjs';
assert.equal(KICK_NAMES720.length,36);
assert.equal(new Set(KICK_NAMES720.map(x=>x.slug)).size,36);
assert.equal(new Set(KICK_NAMES720.map(x=>x.id)).size,36);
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
console.log('PASS 36 independently account-bound display references, historical original/IDs, conflict/unknown/Nico guards');

const event={id:'event-identity',slug:'doku_m',channelId:'57834074',amount:99};const eventDisplay=kickGiftNames720({events:[event]},true).events[0];assert.equal(eventDisplay.name,'どくＭ');assert.equal(eventDisplay.id,event.id);assert.equal(eventDisplay.amount,99);assert.equal(event.name,undefined);assert.equal(kickGiftNames720({events:[{...event,channelId:'1'}]},true).events[0].name,undefined);assert.equal(kickGiftNames720({rows:[{id:'57834074',slug:'doku_m',rank:1}]},false).rows[0].name,'どくＭ');

import {kickViewerMeta748} from '../rankings/viewer-meta-748.mjs';
import {kickCreatorLive741} from '../rankings/watch-creator-741.mjs';
import fs from 'node:fs';
const now=Date.now(),start=now-1000,raw={slug:'una_0_0',user_id:63878617,user:{id:63878617,username:'UNa_0_0',profile_pic:'https://files.kick.com/images/user/63878617/profile_image/fixture.webp'},livestream:{start_time:new Date(start).toISOString(),viewer_count:10}};
assert.equal(exactKickAlias720('うなぁ').id,'63878617');
assert.equal(exactKickAlias720('コレコレ').evidenceUrl,'https://www.koretan.com/');
assert.equal(kickViewerMeta748(raw,'una_0_0',start,now).name,'うなぁ');
assert.equal(kickViewerMeta748({...raw,user_id:99,user:{id:99,username:'UNa_0_0'}},'una_0_0',start,now).name,'UNa_0_0');
const fixed=kickCreatorLive741(raw,'una_0_0',now);assert.equal(fixed.name,'うなぁ');assert.equal(fixed.rows[0].name,'うなぁ');assert.equal(fixed.kickOriginalName,'UNa_0_0');assert.equal(fixed.rows[0].kickNameReference720.evidenceUrl,'https://twitcasting.tv/una_0_0_');assert.equal(fixed.rows[0].viewers,10);assert.equal(kickCreatorLive741({...raw,livestream:null},'una_0_0',now).name,'うなぁ');
const source=fs.readFileSync('worker.js','utf8'),a=source.indexOf('async function emergencyOfficialRanking316'),b=source.indexOf('function creatorGiftHub302',a);const f=new Function('emergencyOfficialFrame316','kickRankingNames720','json',source.slice(a,b)+';return emergencyOfficialRanking316;')(async(req,env,p)=>({entries:[{id:'una_0_0',viewerBroadcasterId288:63878617,name:'UNa_0_0'}]}),d=>({ ...d,entries:d.entries.map(kickNameRow720)}),x=>x);const fallback=await f(new Request('https://fixture.test/api/ranking-fallback?service=kick'),{});assert.equal(fallback.kick.entries[0].name,'うなぁ');console.log('PASS exact new display names, source evidence, selected metadata/fixed creator/official fallback, no identity guessing');

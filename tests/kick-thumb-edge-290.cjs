'use strict';
const a=require('node:assert/strict'),fs=require('node:fs'),w=fs.readFileSync('worker.js','utf8');
const source=w.slice(w.indexOf('function kickStreamIdentity289('),w.indexOf('function kickPage(payload)'))+w.slice(w.indexOf('function homeKickThumbnailRows261('),w.indexOf('async function liveThumbnail('));
const now=Date.now();let frame={status:'ok',checkedAt:now,frames:{kick:{status:'ok',fetchedAt:new Date(now).toISOString(),entries:[{id:'first'},{id:'second'}]}}};
let calls=0;
const upstream=async req=>{calls++;a.equal(req.url,'https://fixture.example/api/home-ranking-data');return {ok:true,json:async()=>frame};};
const {kickThumbHomeRows290,kickThumbIdentity290}=new Function('enhancedHomeRanking',source+';return {kickThumbHomeRows290,kickThumbIdentity290}')(upstream);
(async()=>{
 const req=new Request('https://fixture.example/api/live-thumbnail'),ctx={},env={};
 a.equal((await kickThumbHomeRows290(req,'first',ctx,env)).length,2);
 a.deepEqual(await kickThumbHomeRows290(req,'unknown',ctx,env),[]);
 a.deepEqual(await kickThumbHomeRows290(req,'first',null,null),[]);a.equal(calls,2);
 frame={...frame,checkedAt:now-300000};a.deepEqual(await kickThumbHomeRows290(req,'first',ctx,env),[]);
 a.notEqual(kickThumbIdentity290({kickStreamId:'123'}),kickThumbIdentity290({kickStreamId:'124'}));
 a.equal(kickThumbIdentity290({}),'');
 console.log('Cold-edge home membership and stream-specific cache identity passed');
})().catch(e=>{console.error(e);process.exitCode=1;});

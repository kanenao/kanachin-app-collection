'use strict';
const assert=require('node:assert/strict'),crypto=require('node:crypto');
const {canonical,SignedFeedsProof,BASE,INTERVAL}=require('../feeds/signed-feeds.cjs');
process.env.RANKING_OFFLINE_TEST='1';
const core=crypto.generateKeyPairSync('ed25519'),board=crypto.generateKeyPairSync('ed25519');
const pub=x=>x.publicKey.export({type:'spki',format:'pem'});
let now=1000,manifest,candidate,downloads=0,stages=0,failStage=true;
const pkg=(seq,to)=>{candidate=Buffer.from('inert '+to);manifest={service:'core',abi:1,sequence:seq,from:'1.4.3',to,sha256:crypto.createHash('sha256').update(candidate).digest('hex')};manifest.signature=crypto.sign(null,canonical(manifest),core.privateKey).toString('base64')};
const ctor=()=>new SignedFeedsProof({boardKey:pub(board),coreKey:pub(core),now:()=>now,compatPolicy:{coreCheckMs:60000,coreFirstDelayMs:5000,coreCooldownMs:3600000},readBoardState:()=>({floor:1}),readCoreState:()=>({floor:1,version:'1.4.3'}),stageBoard:()=>{throw Error('unused')},stageCore:()=>{stages++;if(failStage)throw Error('fixture stage failure')},fetcher:async target=>{
 if(target===BASE+'core-manifest.json')return new Response(JSON.stringify(manifest));
 if(target===BASE+'core-v'+manifest.to+'.json'){downloads++;return new Response(candidate)}return new Response('',{status:404});
}});
(async()=>{
 pkg(2,'1.4.4');const feeds=ctor();assert.equal(feeds.next.core,6000);assert.equal(feeds.next.board,0);
 now=5999;assert.equal((await feeds.check('core')).state,'waiting');assert.equal(downloads,0);
 now=6000;assert.equal((await feeds.check('core')).state,'unavailable');assert.equal(downloads,1);assert.equal(stages,1);assert.equal(feeds.next.core,66000);
 now=66000;assert.equal((await feeds.check('core')).state,'unavailable');assert.equal(downloads,1);assert.equal(stages,1);
 now=3605999;assert.equal((await feeds.check('core')).state,'unavailable');assert.equal(downloads,1);
 // The next 60-second poll after expiry may retry; it never retries earlier.
 now=3665999;failStage=false;assert.equal((await feeds.check('core')).state,'pending');assert.equal(downloads,2);assert.equal(stages,2);
 now=1000;pkg(2,'1.4.4');const other=ctor();now=6000;failStage=true;await other.check('core');pkg(3,'1.4.5');now=66000;failStage=false;assert.equal((await other.check('core')).state,'pending');
 assert.equal(other.next.board,0);assert.equal(INTERVAL,900000);
 console.log('PASS actual signed-feed fixture schedule, one-hour stage-failure cooldown, newer release not blocked, independent board clock');
})().catch(e=>{console.error(e.message);process.exitCode=1});

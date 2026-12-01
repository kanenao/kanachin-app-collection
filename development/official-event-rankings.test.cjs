'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {parseRankingPage,collectRanking,compareRankings}=require('./official-event-rankings.cjs');
const {createEventUpdater}=require('./official-event-updater.cjs');
const event={id:'202611-nicoadevent-osechi',listed:true,status:'open',metric:'advertising',key:'202611-nicoadevent-osechi',rankingCandidate:'yes'};
const mock=(n,page)=>({meta:{status:200},data:{total_count:n,entry_items:Array.from({length:Math.min(24,n-(page-1)*24)},(_,i)=>{const id=(page-1)*24+i+1;return {item_type:'user',status:'enable',item_id:String(id),name:'user'+id,rank:id,total_score:1000-id}})}});
(async()=>{
 let calls=0;
 const result=await collectRanking(event,async u=>{calls++;return mock(322,Number(u.match(/&page=(\d+)/)[1]))},()=>1000);
 assert.equal(calls,14);assert.equal(result.rows.length,322);assert.equal(compareRankings(null,result)[0].movement,'WAIT');
 const next={...result,checkedAt:2000,rows:[{...result.rows[0],rank:2,points:2000},{...result.rows[1],rank:1},{...result.rows[2]},{userId:'999',rank:4,points:5}]};
 const dif=compareRankings(result,next);assert.equal(dif[0].movement,'DOWN');assert.equal(dif[0].deltaPoints,1001);assert.equal(dif[1].movement,'UP');assert.equal(dif[2].movement,'KEEP');assert.equal(dif[3].movement,'NEW');assert.equal(compareRankings(result,{...next,metric:'gift'})[0].movement,'WAIT');
 await assert.rejects(collectRanking({...event,status:'ended'},async()=>mock(1,1)));
 await assert.rejects(collectRanking(event,async u=>mock(u.includes('page=1&')?52:53,Number(u.match(/&page=(\d+)/)[1]))));
 await assert.rejects(collectRanking(event,async()=>mock(52,1)));
 let now=1000,stored=null,fail=false,list=[event];
 const u=createEventUpdater({readText:async()=>list,readJson:async()=>{if(fail)throw Error('failed');return 1},load:async()=>stored,save:async x=>{stored=x},parseList:x=>x,mergeList:(_p,x)=>x,collect:async(e,r,c)=>{await r('x');return {key:e.key,checkedAt:c(),rows:[],complete:true}},compare:()=>[],clock:()=>now,sleep:async()=>{}});
 assert.equal((await u.tick()).status,'ok');assert.equal((await u.tick()).status,'waiting');now+=60000;fail=true;const old=stored;assert.equal((await u.tick()).status,'ranking-error');assert.equal(stored,old);now+=300000;list=[{...event,status:'ended'}];assert.equal((await u.tick()).status,'no-active');assert.equal(stored.rankings[event.key].complete,true);
 for(const filename of process.argv.slice(2)){const raw=fs.readFileSync(filename,'utf8').trim().replace(/^\x60\x60\x60[^\n]*\n/,'').replace(/\n\x60\x60\x60$/,'');const p=parseRankingPage(raw);console.log(JSON.stringify({total:p.total,rows:p.rows.length,firstRank:p.rows[0]?.rank,firstScore:p.rows[0]?.points}));}
 console.log('official event ranking and updater checks passed');
})().catch(e=>{console.error(e);process.exitCode=1;});

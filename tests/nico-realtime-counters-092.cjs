'use strict';
const assert=require('node:assert/strict'),{mergeRealtimeStats216:merge,observeRollingStats216:observe,realtimeTargets216:targets,sampleCombined130:sample,createGiftScheduler196:create}=require('./live-stats.cjs'),{nicoRealtimeState216:state}=require('./server.cjs');
(async()=>{
 const now=1800000000,ms=now*1000,old={visitors:99,visitorsSampleAt:ms-20000,comments:10,commentsSampleAt:ms-20000},next={visitors:100,visitorsSampleAt:ms,gift:0,giftSampleAt:ms,advertising:200,advertisingSampleAt:ms};
 assert.deepEqual(merge(null,[old,next],now),{visitors:100,visitorsSampleAt:ms,comments:10,commentsSampleAt:ms-20000,advertising:200,advertisingSampleAt:ms,gift:0,giftSampleAt:ms});
 assert.equal(merge(null,[{gift:100,giftSampleAt:ms-181000}],now),null);
 const s={};observe(s,{giftForeign:true,stats:{gift:{value:999,at:now}}},now);assert.equal(s.realtimeStats216,undefined);observe(s,{stats:{gift:{value:0,at:now}}},now);assert.equal(s.realtimeStats216.gift,0);
 const x=await sample('',{},'lv12345',now,null,{rolling:async()=>next,history:async()=>({...old,activeRecent:5,activityRecentEnd:now,activityRecentSeconds:60})});assert.equal(x.visitors,100);assert.equal(x.gift,0);assert.equal(x.activeRecent,5);
 const y=await sample('',{},'lv12345',now,null,{rolling:async()=>next,history:async()=>null});assert.equal(y.advertising,200);
 const rows=Array.from({length:100},(_,i)=>({id:'lv'+(10000+i)})),a=targets(rows,24,ms),b=targets(rows,24,ms+120000);assert.equal(a.length,24);assert.equal(new Set(a.map(r=>r.id)).size,24);assert.deepEqual(a.slice(0,12),b.slice(0,12));assert.notDeepEqual(a.slice(12),b.slice(12));
 const st=state({visitors:0,visitorsAt:ms,visitorsSource:'公式リアルタイム統計',comments:5,commentsAt:ms-45000,commentsSource:'公式一覧',gift:100,giftAt:ms,giftSource:'公式ギフト累計API',nicoAdvertisingEnabled:false},ms);assert.equal(st.visitors.status,'live');assert.equal(st.comments.status,'cached');assert.equal(st.gift.status,'live');assert.equal(st.advertising.status,'off');
 let clock=ms,totals=[],meta=[],hist=[];const p=create({clock:()=>clock,total:async id=>totals.push(id),metadata:async id=>meta.push(id),history:async id=>hist.push(id)});p.update([{...rows[0],nicoGiftEnabled:false},...rows.slice(1)],clock);await Promise.all(p.pump(clock));assert.equal(totals.length,1);assert.notEqual(totals[0],rows[0].id);clock+=5000;await Promise.all(p.pump(clock));assert.equal(totals.length,2);assert.equal(meta.length,1);assert.notEqual(totals[0],totals[1]);
 console.log('Nico realtime counters: NDGR statistics independent of activity, original timestamps, rotation, freshness, separate gift total lane and OFF exclusion passed');
})().catch(e=>{console.error(e);process.exitCode=1;});

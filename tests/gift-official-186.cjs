'use strict';
const assert=require('node:assert/strict');
const {giftNews180}=require('./server.cjs');const now=Date.now(),key='202611-kohaku-shiro',id='lv123456';
const official={key,metric:'gift',status:'api',scoreScope:'annual',checkedAt:new Date(now).toISOString(),rows:[{userId:'123',rank:13,points:1663816}]};
const rows=[{id,userId:'123',name:'white'},...Array.from({length:60},(_,i)=>({id:'lv'+(200000+i),userId:String(i+1000),rank:i+1,nicoGiftDetails:{status:'observed',recent10mCount:1,recent10mPoints:100-i,recent:[]}}))];
const d=giftNews180({niconico:rows,officialCampaigns142:[official]},now);
assert.equal(d.rows.find(r=>r.id===id).eventRanks[0].rank,13);assert.equal(d.rows.find(r=>r.id===id).status,'stale');assert.equal(d.observed,60);assert.equal(d.rankings.length,50);assert.equal(d.rankings[49].giftRank,50);assert.equal(d.complete,false);
assert.equal(giftNews180({niconico:[{id,userId:'999'}],officialCampaigns142:[official]},now).rows.length,0);
console.log('Official event rank without gift history, exact ID, 50 ranks and partial coverage passed');

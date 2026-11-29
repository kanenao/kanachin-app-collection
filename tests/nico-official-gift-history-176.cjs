'use strict';
const assert=require('node:assert/strict');
const {officialGiftParse176:parse,officialGiftFetch176:fetchPage,officialGiftAccept176:accept,giftDetails168:details}=require('./live-stats.cjs');
const now=1795913812,id='lv351910120',red='https://secure-dcdn.cdn.nimg.jp/nicoad/res/nage/thumbnail/nicolive_audition_red.png?updatedAt=1733820873',yellow='https://secure-dcdn.cdn.nimg.jp/nicoad/res/nage/thumbnail/nicolive_audition_yellow.png?updatedAt=1733820899',ebi='https://ir.cdn.nimg.jp/res/nage/thumbnail/202408unei_niconico_26.png?updatedAt=1723602379';
const row=(nicoadId,name,thumbnailUrl,adPoint,contribution,startedAt)=>({nicoadId,item:{name,thumbnailUrl},adPoint,contribution,startedAt});
const raw={meta:{status:200},data:{nextCount:30,serverTime:now,histories:[row(273815461,'エビのにぎり（わさび多め）',ebi,100,1000,1795913426),row(273815421,'応援メガホン 黄',yellow,10,10,1795913380),row(273815109,'応援メガホン 赤',red,30,30,1795912996),row(273815099,'応援メガホン 赤',red,30,30,1795912986)]}};
const page=parse(raw,now),store=new Map();
assert.equal(page.events.length,4);assert.equal(page.nextCount,30);assert.equal(page.events[0].point,100);assert.equal(page.events[0].contribution,1000);assert.equal(page.events[2].thumbnail,red);assert.equal(page.events[2].itemId,page.events[3].itemId);
assert.equal(parse({meta:{status:200},data:{histories:[row(1,'花','https://evil.example/nage/thumbnail/x.png',10,10,now-1)]}},now).events[0].thumbnail,null);
accept(id,page,now,store);accept(id,page,now,store);
const d=details(id,now*1000,store);assert.equal(d.observedCount,4);assert.equal(d.observedPoints,170);assert.equal(d.megaphones.length,2);assert.equal(d.megaphones.find(x=>x.name==='応援メガホン 赤').count,2);
(async()=>{let n=0;const p=await fetchPage(id,now,async(url,opt)=>{n++;assert.equal(url,'https://api.gift.nicovideo.jp/v3/contents/nage_agv/lv351910120/histories?limit=30');assert.equal(opt.redirect,'error');return new Response(JSON.stringify(raw));});assert.equal(n,1);assert.equal(p.events.length,4);await assert.rejects(fetchPage(id,now,async()=>new Response('',{status:429})),/429/);await assert.rejects(fetchPage('../other',now,async()=>{throw Error('unexpected fetch');}),/program id/);console.log('Official gift history fixture, separate contribution, thumbnails, request URL and duplicate IDs passed');})().catch(e=>{console.error(e);process.exitCode=1;});


const {parseSold177,parseTotal178,parseCatalog178,enrichSold178,giftJson178}=require('./live-stats.cjs');
const counts=parseSold177({meta:{status:200},data:{totalSoldCounts:[
{itemId:'nicolive_audition_red',itemName:'応援メガホン 赤',thumbnailUrl:red,totalSoldCount:12},
{itemId:'nicolive_audition_yellow',itemName:'応援メガホン 黄',thumbnailUrl:yellow,totalSoldCount:26},
{itemId:'nicolive_audition_blue',itemName:'応援メガホン 青',totalSoldCount:25},
{itemId:'user137883301_2509_300_2',itemName:'おはようゆきみ',totalSoldCount:2},
{itemId:'premiumticket_30',itemName:'プレミアム会員権（30日）',totalSoldCount:1},
{itemId:'202408unei_niconico_26',itemName:'エビのにぎり（わさび多め）',totalSoldCount:1},
{itemId:'ball_baseball',itemName:'野球ボール',totalSoldCount:3},
{itemId:'wakotsucha2',itemName:'わこつ茶',totalSoldCount:1},
{itemId:'ball_football',itemName:'サッカーボール',totalSoldCount:1},
{itemId:'ball_basketball',itemName:'バスケットボール',totalSoldCount:1}],hasReceivedPremiumTickets:true}},now);
assert.equal(counts.totalCount,73);assert.equal(counts.megaphoneCount,63);assert.equal(counts.typeCount,10);
const totalRaw={meta:{status:200},data:{totalPoint:3045}},catRaw={meta:{status:200},data:{itemGroups:[{itemGroupName:'ゆきみギフトshop',items:[{id:'user137883301_2509_300_2',name:'おはようゆきみ',point:300,price:330}]},{itemGroupName:'ボールギフト',items:[{id:'ball_baseball',name:'野球ボール',point:30,price:33}]},{itemGroupName:'ニコ生ゲーム',items:[{id:'perfectbattingball',name:'野球ボール',point:100,price:110}]}]}};
assert.equal(parseTotal178(totalRaw,now).point,3045);assert.equal(parseTotal178({meta:{status:200},data:{totalPoint:0}},now).point,0);assert.throws(()=>parseTotal178({meta:{status:200},data:{}},now),/invalid/);
const cat=parseCatalog178(catRaw,now),merged=enrichSold178(counts,cat);assert.equal(cat.items.size,3);assert.equal(merged.items.find(x=>x.itemId==='ball_baseball').catalogPoint,30);assert.equal(merged.items.find(x=>x.itemId==='nicolive_audition_red').catalogPoint,null);assert.equal(merged.totalCount,73);
(async()=>{const t=await giftJson178(id,'total',now,async url=>{assert.ok(url.endsWith('/totalGiftPoint'));return new Response(JSON.stringify(totalRaw));});assert.equal(t.point,3045);const c=await giftJson178(id,'catalog',now,async url=>{assert.ok(url.endsWith('/itemgroups'));return new Response(JSON.stringify(catRaw));});assert.equal(c.items.size,3);console.log('Official counts, exact total, distinct IDs and catalog prices passed');})().catch(e=>{console.error(e);process.exitCode=1;});

const {compareGift179}=require('./live-stats.cjs');
const ms=now*1000,h={checkedAt:ms,observedCount:30,observedPoints:495},sold={checkedAt:ms,totalCount:73},t={checkedAt:ms,point:3045};
let cmp=compareGift179(h,sold,t,ms);assert.equal(cmp.status,'history-smaller');assert.equal(cmp.countDifference,43);assert.equal(cmp.pointDifference,2550);assert.equal(cmp.complete,false);
assert.equal(compareGift179({...h,observedCount:73,observedPoints:3045},sold,t,ms).status,'consistent');
assert.equal(compareGift179(h,sold,{...t,checkedAt:ms-100000},ms).status,'different-sample-times');
assert.equal(compareGift179(h,sold,{...t,checkedAt:ms-400000},ms).status,'stale');
assert.equal(compareGift179(null,sold,t,ms).status,'pending');
console.log('Coverage reconciliation: missing data, matching snapshots, stale samples, no invented events passed');

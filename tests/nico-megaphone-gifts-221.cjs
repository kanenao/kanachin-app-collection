'use strict';
const assert=require('node:assert/strict');
const {decodeGift168:decode,observeGiftSegment168:observe,giftDetails168:details,giftTypeRankings171:rank,rememberGiftName174:remember,giftDisplayName174:display,isMegaphone174:isMega}=require('./live-stats.cjs');
const now=200000,id='lv123',store=new Map(),table=new Map();
assert.equal(isMega('超応援メガホン ブロンズ'),true);assert.equal(isMega('超応援ﾒｶﾞﾎﾝ　レインボー'),true);assert.equal(isMega('花束'),false);
remember('a','超応援メガホン ゴールド',table);assert.equal(display({itemId:'a',name:null},table),'超応援メガホン ゴールド');remember('a','別のギフト',table);assert.equal(display({itemId:'a',name:null},table),null);
function v(n){n=BigInt(n);const b=[];while(n>=128n){b.push(Number(n&127n)|128);n>>=7n;}return Buffer.from([...b,Number(n)]);}
const cat=(...b)=>Buffer.concat(b),f=(n,b)=>cat(v(n*8+2),v(b.length),b),num=(n,x)=>cat(v(n*8),v(x)),str=(n,s)=>f(n,Buffer.from(s));
function gift(eid,itemId,name,point){const raw=cat(str(1,itemId),num(4,point),...(name?[str(6,name)]:[]));return decode(new Map([[1,Buffer.from(eid)]]),new Map([[8,raw]]),now-5);}
const bronze=gift('m1','test-bronze','超応援メガホン ブロンズ',100),silver=gift('m2','test-silver','超応援メガホン シルバー',500),gold=gift('m3','test-gold','超応援メガホン ゴールド',1000),rainbow=gift('m4','test-rainbow','超応援メガホン レインボー',5000),unknown=gift('m5','test-unknown',null,50),missing=gift('m6','test-bronze',null,100);
const others=Array.from({length:15},(_,i)=>gift('o'+i,'test-other'+i,'その他'+i,6000+i));
observe(id,{from:now-10,end:now,gifts:[bronze,silver,gold,rainbow,unknown,missing,...others,bronze],bad:false},now,store);
const d=details(id,now*1000,store),r=rank(now*1000,store);
assert.equal(d.observedCount,21);assert.equal(d.megaphones.length,4);assert.equal(d.megaphones.find(x=>x.itemId==='test-bronze').count,2);assert.equal(d.unknownNames,1);assert.equal(d.types.some(x=>x.itemId==='test-bronze'),true);assert.equal(d.types.length,20,'All observed gift types retained');assert.equal(r.megaphones.length,4);assert.equal(r.unknownNames,1);assert.equal(r.megaphones[0].name,'超応援メガホン レインボー');
assert.equal(r.megaphones[0].points,5000);
console.log('Megaphone variants, observed names, missing-name fallback, deduplication and independent ranking passed');

'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const {parseOfficialEventList,mergeOfficialEventList}=require('./official-event-discovery.cjs');
const card=(key,status,title)=>`<li class="event-EventList_Item" data-status="${status}"><a class="event-Card" href="https://koken.nicovideo.jp/campaign/event/${key}"><span class="event-Card_Title">${title}</span></a></li>`;
const wrap=s=>`<ul class="event-EventList_Grid" id="event-list">${s}</ul>`;
const rows=parseOfficialEventList(wrap(card('202611-nicoadevent-christmasbanner','open','X &amp; Y')+card('202611-nicoadevent-osechi','open','おせち')+card('202611-kohaku-aka','ended','紅組')+card('202611-giftevent-ccvtuber','open','Vチャレ')));
assert.equal(rows.length,4);
assert.equal(rows[0].title,'X & Y');
assert.equal(rows[0].metric,'advertising');
assert.equal(rows[1].metric,'advertising');
assert.equal(rows[2].metric,'gift');
assert.equal(rows[2].status,'ended');
assert.equal(rows[3].metric,'gift');
assert.match(rows[0].rankingCandidate,/related_items=owned_contents$/);
const merged=mergeOfficialEventList(rows,rows.slice(0,2),123);
assert.equal(merged.length,4);
assert.equal(merged[2].listed,false);
assert.equal(merged[2].status,'ended');
assert.equal(merged[0].listed,true);
assert.equal(merged[0].lastSeenAt,123);
for(const input of ['<html/>',wrap(''),wrap(card('202611-nicoadevent-osechi','invalid','X')),wrap(card('202611-nicoadevent-osechi','open','X')+card('202611-nicoadevent-osechi','open','X'))])assert.throws(()=>parseOfficialEventList(input));
if(process.argv[2]){
  const actual=parseOfficialEventList(fs.readFileSync(process.argv[2],'utf8'));
  const counts=Object.fromEntries(['open','entry','preparing','ended'].map(s=>[s,actual.filter(x=>x.status===s).length]));
  console.log(JSON.stringify({count:actual.length,counts,rankingCandidates:actual.filter(x=>x.rankingCandidate).map(({key,status,metric})=>({key,status,metric}))},null,2));
}
console.log('official event discovery checks passed');

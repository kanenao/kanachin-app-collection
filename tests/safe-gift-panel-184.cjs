'use strict';
const assert=require('node:assert/strict');
module.exports=(server,html)=>{
const url='https://secure-dcdn.cdn.nimg.jp/nicoad/res/nage/thumbnail/premiumticket_30.png?updatedAt=1785826391';
const {giftNews180,validGiftImage184}=server,now=Date.now();
assert.equal(validGiftImage184(url),url);
assert.equal(validGiftImage184(url+'&token=private'),url);
for(const x of [null,{},'javascript:alert(1)','https://evil.example/res/nage/thumbnail/test.png','https://ir.cdn.nimg.jp/res/nage/thumbnail/test.svg'])assert.equal(validGiftImage184(x),null);
const r={id:'lv123456',name:'test',userId:'1',nicoGiftDetails:{status:'observed',recent:[{id:'a',itemId:'a',name:'gift',point:20,at:now-1000,thumbnail:url},{id:'b',itemId:'b',name:'gift',point:10,at:now-2000}]},nicoGiftSoldCounts:{items:[{itemId:'b',thumbnail:url}]}};
const d=giftNews180({niconico:[r],nicoGiftTypeRankings171:{byPoints:[{itemId:'b',name:'gift',points:10}]}},now);
assert.equal(d.events[0].thumbnail,url);assert.equal(d.events[1].thumbnail,url);assert.equal(d.types.byPoints[0].thumbnail,url);
r.nicoGiftSoldCounts.items={invalid:true};assert.equal(giftNews180({niconico:[r]},now).events[1].thumbnail,null);
assert.ok(!html.includes('gnPlaceUnderScore182'));assert.ok(html.includes('Math.min(5,Math.max(1,r.recent?.length||0))'));
console.log('Safe gift feed, image allowlist, missing data and no relocation checks passed');
};
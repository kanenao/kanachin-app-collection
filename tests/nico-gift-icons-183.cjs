'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm');
module.exports=(server,home,standby,index,worker)=>{
 const {giftIconUrl183,giftIconMap183,giftNews180}=server;
 const image='https://secure-dcdn.cdn.nimg.jp/nicoad/res/nage/thumbnail/premiumticket_30.png?updatedAt=1785826391';
 const image2='https://ir.cdn.nimg.jp/res/nage/thumbnail/example_2.png?updatedAt=12345';
 assert.equal(giftIconUrl183(image),image);
 assert.equal(giftIconUrl183(image2),image2);
 assert.equal(giftIconUrl183(image+'&secret=test'),image);
 for(const u of ['https://example.org/res/nage/thumbnail/test.png','http://ir.cdn.nimg.jp/res/nage/thumbnail/test.png','https://ir.cdn.nimg.jp.evil.test/res/nage/thumbnail/test.png','https://ir.cdn.nimg.jp/res/nage/thumbnail/test.svg','https://user@ir.cdn.nimg.jp/res/nage/thumbnail/test.png'])assert.equal(giftIconUrl183(u),null);
 assert.equal(giftIconMap183([{itemId:'a',thumbnail:image},{itemId:'a',thumbnail:image2}]).get('a'),null);
 const now=Date.now(),r={id:'lv123456',name:'test',userId:'1234',nicoGiftDetails:{status:'observed',recent:[{id:'one',itemId:'a',name:'test',at:now-1000,point:100},{id:'two',itemId:'b',name:'test',at:now-2000,point:200,thumbnail:image2},{id:'three',itemId:'c',name:'test',at:now-3000,point:300}]},nicoGiftSoldCounts:{items:[{itemId:'a',thumbnail:image}]}};
 const d=giftNews180({niconico:[r],nicoGiftTypeRankings171:{byPoints:[{itemId:'a',name:'test',points:100},{itemId:'c',name:'test',points:300}]}},now);
 assert.equal(d.rows[0].recent[0].thumbnail,image);assert.equal(d.events[1].thumbnail,image2);assert.equal(d.events[2].thumbnail,null);assert.equal(d.types.byPoints[0].thumbnail,image);assert.equal(d.types.byPoints[1].thumbnail,null);
 for(const html of [home,standby,index]){
  const js=[...html.matchAll(/<script[^>]*>([^]*?)<[/]script>/gi)].map(x=>x[1]).find(s=>s.includes('function gnGiftIcon183'));
  assert.ok(js);new vm.Script(js);
  assert.ok(js.includes('gnGiftIcon183(e)'));assert.ok(js.includes('gnGiftIcon183(x)'));assert.ok(html.includes('object-fit:contain'));
  const ctx=vm.createContext({URL,gn180:(tag,cls)=>({tag,cls,setAttribute(){},replaceChildren(n){this.child=n;}})});
  vm.runInContext(js.slice(js.indexOf('function giftIconUrl183'),js.indexOf('function gnGiftIcon183'))+js.slice(js.indexOf('function gnGiftIcon183')),ctx);
  assert.equal(ctx.gnGiftIcon183({thumbnail:null}).textContent,'🎁');
 }
 assert.ok(worker.includes('thumbnail:giftIconUrl183(e.thumbnail)'));assert.ok(worker.includes('thumbnail:giftIconUrl183(x?.thumbnail)'));
 console.log('Gift icon tests passed: verified images, exact identity, missing/unsafe fallback, public relay and syntax');
};
'use strict';
const fs=require('node:fs'),os=require('node:os'),path=require('node:path'),assert=require('node:assert/strict');
(async()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'listener-icons-')),now=Date.UTC(2026,11,25,14,0,0),program='lv123456',img='https://ir.cdn.nimg.jp/res/nage/thumbnail/flower.png?updatedAt=123',other='https://secure-dcdn.cdn.nimg.jp/nicoad/res/nage/thumbnail/flower2.png';
 const raw=(...histories)=>({meta:{status:200},data:{histories}}),h=(id,thumbnailUrl,userId=1)=>({nicoadId:String(id),userId,advertiserName:userId?'公開テスト':'匿名',adPoint:10,startedAt:now/1000,item:{name:'同名ギフト',thumbnailUrl}});
 let old=require('../rankings/listener-gifts-377.cjs').createListenerGiftStore375(dir,()=>now);old.nico(program,raw(h(1,img)));old.close();
 const store=require('../rankings/listener-gifts-378.cjs').createListenerGiftStore375(dir,()=>now);
 try{
  const detail=()=>store.detail(store.read('nico',30,'points').rows[0].detailToken,1);
  assert.equal(detail().total,1);assert.equal(detail().rows[0].thumbnail,undefined);
  store.nico(program,raw(h(1,img),h(2,other),h(3,'https://malicious.example/test.png')));
  let d=detail();assert.equal(d.total,3);assert.equal(d.rows.length,3);assert.equal(d.rows.find(x=>x.thumbnail===img).count,1);assert.ok(d.rows.some(x=>x.thumbnail===other));assert.ok(d.rows.some(x=>!x.thumbnail));
  const {listenerGiftDetailPublic377}=await import('../rankings/listener-gifts-public.mjs');const safe=listenerGiftDetailPublic377(d,1);assert.equal(safe.rows.filter(x=>x.thumbnail).length,2);
  const bad=listenerGiftDetailPublic377({...d,rows:[{...d.rows[0],thumbnail:'https://evil.example/p.png',receipt:'secret'}]},1);assert.equal(bad.rows[0].thumbnail,undefined);assert.equal(bad.rows[0].receipt,undefined);
  store.nico(program,raw(h(1,img,null)));assert.equal(detail().total,2);assert.ok(!detail().rows.some(x=>x.thumbnail===img));
  console.log('v218 migration, exact receipt icon backfill, distinct same-name images, untrusted URL fallback, anonymity PASS');
 }finally{store.close();fs.rmSync(dir,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exit(1)});

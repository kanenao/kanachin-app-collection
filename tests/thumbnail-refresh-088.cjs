'use strict';
const assert=require('node:assert/strict'),{createPreviewRefresh211}=require('./server.cjs'),{createImageRelay}=require('./image-relay.cjs');
(async()=>{
 let now=100000,reads=0,fail=false;
 const r={id:'lv123456',startedAt:'2026-11-29T00:00:00Z',thumbnail:'old'},k={id:'kickfixture',startedAt:r.startedAt,thumbnail:'old'};
 const f=createPreviewRefresh211(async(url,opts)=>{reads++;assert.match(url,/^https:\/\/(?:live.nicovideo.jp\/watch\/lv123456|kick.com\/api\/v2\/channels\/kickfixture\/livestream)$/);assert.equal(opts.headers['cache-control'],'no-cache');if(fail)throw Error('HTTP 429');return 'new'+reads;},(kind,row,raw)=>[raw],()=>now);
 assert.equal((await f('niconico',r)).thumbnail,'new1');assert.equal((await f('niconico',r)).thumbnail,'new1');assert.equal(reads,1);
 assert.equal((await f('kick',k)).thumbnail,'new2');now+=21000;assert.equal((await f('niconico',r)).thumbnail,'new3');fail=true;now+=21000;assert.equal((await f('niconico',r)).thumbnail,'old');now+=21000;await f('niconico',r);assert.equal(reads,4);
 let count=0;const relay=createImageRelay(async(url,opts)=>{count++;assert.equal(opts.cache,'no-store');assert.equal(opts.headers['Cache-Control'],'no-cache');return new Response(Uint8Array.from([255,216,255,1,2,3,4,5,6,7,8,9]),{headers:{'content-type':'image/jpeg'}});});
 const row={...r,thumbnail:'https://asset2.dlive.nicovideo.jp/abcd/1234567890abcdef12345678/screenshot/123/thumbnail-352x198/screenshot.jpg'};
 assert.ok(await relay.get('niconico',row,true));assert.ok(await relay.get('niconico',row,true));assert.equal(count,1);console.log('Preview refresh: current program scoped, separate platform throttle, cache bypass and 429 backoff passed');
})().catch(e=>{console.error(e);process.exitCode=1;});

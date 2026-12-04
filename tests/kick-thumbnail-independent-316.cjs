'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const src=fs.readFileSync(require('node:path').join(__dirname,'../worker.js'),'utf8');
const start=src.indexOf('async function liveThumbnail(request)'),end=src.indexOf('\nfunction retainNicoStats',start);
assert.ok(start>=0&&end>start);
const id='fixture',image='https://images.kick.com/video_thumbnails/fixture.webp';
async function scenario({listed=false,ranked=false,relay=false}={}){
 const calls=[],saved=new Map();
 const context={URL,Request,Response,Headers,Set,Array,Date,
  caches:{default:{match:async key=>ranked&&key.url.includes('/api/rankings/')?new Response(JSON.stringify({entries:[{id,thumbnail:image}]})):undefined,put:async(k,v)=>saved.set(k.url,v)}},
  rankingCacheKeys:()=>[new Request('https://example.test/api/rankings/kick')],
  homeKickThumbnailRows261:()=>[],
  imageCandidates:(...x)=>x.filter(Boolean),validatedThumb:v=>v===image?v:'',kickProxyImage:()=>'',nicoBrandImage:()=>false,
  thumbnailResponse:async v=>{calls.push('image');return v===image?new Response('image',{headers:{'content-type':'image/webp'}}):null},
  kickChikuwaImages:async()=>{calls.push('listing');return listed?[image]:[]},
  kickReferenceImages:async()=>{calls.push('reference');return []},
  kickEndpointImages:async()=>{calls.push('detail');return []},
  homeThumbnailResponse:async()=>{calls.push('home');return new Response(relay?'image':null,{status:relay?200:404,headers:{'content-type':'image/webp','cross-origin-resource-policy':'same-origin'}})}
 };
 const live=vm.runInNewContext(src.slice(start,end)+'\nliveThumbnail',context);
 const res=await live(new Request('https://example.test/api/live-thumbnail?service=kick&id='+id));
 return {res,calls,saved,live};
}
(async()=>{
 let a=await scenario({listed:true});assert.equal(a.res.status,200);assert.deepEqual(a.calls,['listing','image']);assert.match([...a.saved.keys()][0],/r316/);
 a=await scenario({ranked:true});assert.equal(a.res.status,200);assert.deepEqual(a.calls,['image']);
 a=await scenario({relay:true});assert.equal(a.res.status,200);assert.deepEqual(a.calls,['listing','reference','home']);assert.equal(a.res.headers.get('cross-origin-resource-policy'),'cross-origin');assert.equal(await a.res.text(),'image');
 a=await scenario();assert.equal(a.res.status,404);assert.equal(a.res.headers.get('cache-control'),'public, max-age=5');assert.deepEqual(a.calls,['listing','reference','home']);
 const invalid=await a.live(new Request('https://example.test/api/live-thumbnail?service=kick&id=bad%2Fid'));assert.equal(invalid.status,400);
 console.log('Kick cold-cache, independent image, cross-origin relay, and retry regression passed');
})().catch(e=>{console.error(e);process.exitCode=1;});

import assert from 'node:assert/strict';
import {viewerComments353} from '../rankings/viewer-comments-353.mjs';
const now=Date.now(),start=now-100000,p='nico',id='lv123456',url='https://fixture.local/api/viewer-comments?platform=nico&id='+id+'&start='+start;
let calls=0,lookups=0;const cache=new Map(),io={cache:{match:async r=>cache.get(r.url)?.clone(),put:async(r,v)=>cache.set(r.url,v.clone())},sessions:async()=>{lookups++;return [{p,id,start}]},comments:async s=>{calls++;assert.equal(s.start,start);return [{at:now-1000,body:'公開コメント',userId:'private'}, {at:now-900,body:'hello https://example.com test@example.com 090-1234-5678'}, {at:now-800,body:'公開コメント2'}, {at:now+1,body:'未来'}, {at:now-100000,body:'過去'}]}};
const r=await viewerComments353(new Request(url),io,now),d=await r.json();assert.equal(d.status,'ok');assert.equal(d.rows.length,3);assert.equal(d.rows[0].body,'公開コメント');assert.deepEqual(Object.keys(d.rows[0]),['at','body']);assert.doesNotMatch(JSON.stringify(d),/private|example.com|090-1234/);assert.equal(r.headers.get('Cache-Control'),'no-store');
await viewerComments353(new Request(url),io,now+1000);assert.equal(calls,1);assert.equal(lookups,1);
assert.equal((await viewerComments353(new Request(url.replace(String(start),String(start+1))),io,now)).status,404);
assert.equal((await viewerComments353(new Request(url,{method:'POST'}),io,now)).status,405);
assert.equal((await viewerComments353(new Request(url,{headers:{'sec-fetch-site':'cross-site'}}),io,now)).status,400);
assert.equal((await viewerComments353(new Request(url.replace(id,'lvxxx')),io,now)).status,400);
const failed=await viewerComments353(new Request(url),{...io,cache:{match:async()=>null,put:async()=>{}},comments:async()=>{throw Error('rate-limited');}},now);assert.equal((await failed.json()).status,'unavailable');
console.log('Public viewer comments: exact active session, cache, bounded sanitized text, no write/post, honest failure PASS');

const limitRows=Array.from({length:45},(_,i)=>({at:now-2000+i,body:'コメント '+i}));const io2={...io,cache:{match:async()=>null,put:async()=>{}},comments:async()=>limitRows};const data2=await(await viewerComments353(new Request(url),io2,now)).json();assert.equal(data2.rows.length,30);assert.equal(data2.refreshMs,15000);assert.equal(data2.rows.at(-1).body,'コメント 44');const kickURL=url.replace('platform=nico&id='+id,'platform=kick&id=testslug');const kd=await(await viewerComments353(new Request(kickURL),{...io2,sessions:async()=>[{p:'kick',id:'testslug',start}]},now)).json();assert.equal(kd.refreshMs,10000);
const manual=await viewerComments353(new Request(url),{...io2,sessions:async()=>[],lookup:async()=>({p,id,start})},now);assert.equal((await manual.json()).status,'ok');
const wrong=await viewerComments353(new Request(url),{...io2,sessions:async()=>[],lookup:async()=>({p,id,start:start-1})},now);assert.equal(wrong.status,404);

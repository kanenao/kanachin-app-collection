import assert from 'node:assert/strict';
import {viewerComments353} from '../rankings/viewer-comments-353.mjs';
const original=Date.now;let edge=Date.parse('2026-12-29T07:00:00+09:00');Date.now=()=>edge;
try{
 const now=edge,start=now-600000,mem=new Map();let reads=0;
 const io={cache:{match:async r=>mem.get(r.url)?.clone(),put:async(r,v)=>mem.set(r.url,v.clone())},lookup:async(id,p)=>({p,id,start}),sessions:async()=>[],comments:async()=>{reads++;return [{at:edge-1000,body:'匿名合成コメント',userId:'must-not-return'}]}};
 for(const [platform,id,ttl] of [['kick','fixture',3000],['nico','lv123456',8000]]){const link='https://fixture.local/api/viewer-comments?platform='+platform+'&id='+id+'&start=auto',r=await viewerComments353(new Request(link),io,edge),d=await r.json();assert.equal(d.servedAt,edge);assert.equal(d.checkedAt,edge);assert.equal(d.refreshMs,ttl);assert.equal(d.rows.length,1);assert(!JSON.stringify(d).includes('must-not-return'));const before=reads;edge+=1000;const cached=await(await viewerComments353(new Request(link),io,edge)).json();assert.equal(reads,before);assert.equal(cached.checkedAt,d.checkedAt);assert.equal(cached.servedAt,edge,'cache hit must be served with actual edge clock');}
 const link='https://fixture.local/api/viewer-comments?platform=kick&id=blocked&start=auto',blocked=await(await viewerComments353(new Request(link),{...io,lookup:async()=>{throw Error('rate-limited');}},edge)).json();assert.equal(blocked.status,'unavailable');assert.equal(blocked.refreshMs,45000);assert.equal(blocked.servedAt,edge);assert.equal(blocked.rows.length,0);
 console.log('Edge servedAt for both platforms and shared cache hits, old sample timestamp preserved, rate-limit and anonymous rows PASS');
}finally{Date.now=original;}

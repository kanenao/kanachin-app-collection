import assert from 'node:assert/strict';
import {viewerEmbed355} from '../rankings/viewer-embed-355.mjs';
const id='lv123456',req=new Request('https://ranking.example/api/viewer-embed-status?id='+id),cache=new Map(),now=Date.now(),io={cache:{match:async r=>cache.get(r.url)?.clone(),put:async(r,v)=>cache.set(r.url,v.clone())},sessions:async()=>[{p:'nico',id,title:'雑談試験'}],metadata:async()=>({data:{programId:id,audienceToken:'never expose',websocketEndpointUrl:'private session data'}})};
const d=await(await viewerEmbed355(req,io,now)).json();assert.equal(d.status,'offered');assert.doesNotMatch(JSON.stringify(d),/never expose|private session data/);
const cached=await(await viewerEmbed355(req,{...io,metadata:async()=>{throw Error('unexpected')}},now+100)).json();assert.equal(cached.status,'offered');
const noCache={match:async()=>null,put:async()=>{}};
assert.equal((await(await viewerEmbed355(req,{...io,cache:noCache,metadata:async()=>{throw Error('HTTP 403')}},now)).json()).status,'restricted');
assert.equal((await(await viewerEmbed355(req,{...io,cache:noCache,metadata:async()=>({data:{programId:id,audienceToken:null,websocketEndpointUrl:null}})},now)).json()).status,'restricted');
assert.equal((await(await viewerEmbed355(req,{...io,cache:noCache,sessions:async()=>[]},now)).json()).status,'unknown');
console.log('Provider embed eligibility: offered/restricted/unknown only, no credentials or media details exposed PASS');
const manual=await(await viewerEmbed355(req,{...io,cache:noCache,sessions:async()=>[],lookup:async()=>({p:'nico',id,start:now-60000,title:'雑談試験',providerKind:'user'}),metadata:async()=>{throw Error('HTTP 403');}},now)).json();
assert.equal(manual.status,'restricted');assert.equal(manual.start,now-60000);assert.doesNotMatch(JSON.stringify(manual),/websocket|audienceToken/i);

const direct=await(await viewerEmbed355(req,{...io,cache:noCache,sessions:async()=>{throw Error('home down')},lookup:async()=>({p:'nico',id,start:now-60000,title:'公式トーク試験',providerKind:'official'})},now)).json();assert.equal(direct.status,'offered');assert.equal(direct.providerKind,'official');assert.equal(direct.title,'公式トーク試験');
let fetched=false;const song=await(await viewerEmbed355(req,{...io,cache:noCache,lookup:async()=>({p:'nico',id,title:'歌枠試験'}),metadata:async()=>{fetched=true;throw Error('unexpected')}},now)).json();assert.equal(song.status,'official-only');assert.equal(fetched,false);
const missing=await(await viewerEmbed355(req,{...io,cache:noCache,sessions:async()=>[{p:'nico',id}],metadata:async()=>{throw Error('unexpected')}},now)).json();assert.equal(missing.status,'unknown');

for(const end of [now+3600000,now-120000,now+8*86400000,undefined]){
 const d=await(await viewerEmbed355(req,{...io,cache:noCache,lookup:async()=>({p:'nico',id,start:now-60000,scheduledEnd:end,title:'通常配信'})},now)).json();
 assert.equal(d.scheduledEnd,end===now+3600000?end:undefined);
}
console.log('Public exact session schedule metadata PASS');

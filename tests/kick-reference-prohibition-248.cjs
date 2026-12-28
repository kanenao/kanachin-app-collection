const assert=require('node:assert/strict'),fs=require('node:fs');
const d=JSON.parse(fs.readFileSync('live-ranking-updates/v0.5.248.json','utf8'));
assert.equal(d.version,'0.5.248');
for(const [name,s] of Object.entries(d.files)){assert.doesNotMatch(s,/kicktrends|KICK_REFERENCE_SYNC|runKickReference161|createKickReference161|kickRefs161/i,name);}
const w=fs.readFileSync('worker.js','utf8'),p=fs.readFileSync('rankings/kick-followers.mjs','utf8');
assert.doesNotMatch(w,/kicktrends\.jp|KickTrends JP|KICK_REFERENCE_SYNC/i);
assert.doesNotMatch(p,/kicktrends\.jp|KickTrends JP|KICK_REFERENCE_SYNC/i);
assert.match(p,/read\('https:\/\/kick\.com\/'\+slug/);
assert.match(p,/source:'Kick公式チャンネルページ'/);
assert.match(w,/https:\/\/api\.kick\.com\/public\/v1\/channels/);
const get=(a,b)=>{let i=w.indexOf(a),j=w.indexOf(b,i);assert(i>=0&&j>i);return w.slice(i,j)};
(async()=>{
 const called=[];
 const redirectRead=new Function('fetch','MAX_BYTES',get('async function fetchBounded(', 'async function kickToken(')+'\nreturn fetchBounded;')(async url=>{called.push(String(url));return {status:302,headers:{get:k=>k==='location'?'https://kicktrends.jp/streamer/example':null}}},1024);
 await assert.rejects(redirectRead('https://kick.com/example'),/HTTP 302/);assert.deepEqual(called,['https://kick.com/example']);
 const deliver=new Function('request','rankingLite','json',get('async function deliver(data){',' const key=new Request(new URL("/__cache/home-ranking-data-r232"')+'\nreturn deliver;')(new Request('https://example.invalid/api/home-ranking-data'),x=>x,x=>x);
 const inData={status:'ok',frames:{kick:{entries:[{id:'test',viewers:123,followers:456,followersAt:42,kickFollowers161:{source:'KickTrends JP'}}]},nico:{entries:[{id:'lv999',followers:42}]}}};
 const out=await deliver(inData);assert.deepEqual(out.frames.kick.entries,[{id:'test',viewers:123}]);assert.equal(out.frames.nico.entries[0].followers,42);assert.equal(inData.frames.kick.entries[0].followers,456);
 console.log('legacy reference prohibition, official-only follower path, redirect refusal and retained cache projection PASS');
})().catch(e=>{console.error(e);process.exitCode=1});

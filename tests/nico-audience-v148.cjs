'use strict';
const fs=require('node:fs'),assert=require('node:assert/strict');
const b=JSON.parse(fs.readFileSync('live-ranking-updates/v0.5.148-candidate.json','utf8'));
assert.equal(b.version,'0.5.148');assert.equal(Object.keys(b.files).length,12);
for(const [k,s] of Object.entries(b.files)){assert.ok(Buffer.byteLength(s)<=512*1024,k);if(k.endsWith('.cjs'))new Function(s);}
const source=b.files['details.cjs'],i=source.indexOf('function nicoAudience318('),j=source.indexOf('module.exports.nicoAudience318',i);
const calc=new Function(source.slice(i,j)+';return nicoAudience318')();
const now=1800000000000,start=now-1800000,row={startedAt:start,visitorsAt:now,visitors:1000};
const recent=[{t:now-600000,n:0},{t:now-120000,n:0},{t:now-60000,n:400},{t:now,n:1000}];
const early=[{t:now-600000,n:1000},{t:now-120000,n:1000},{t:now-60000,n:1000},{t:now,n:1000}];
const x=calc(row,recent,now),y=calc(row,early,now);
assert.ok(x.value>y.value);assert.ok(y.value>0);assert.ok(x.low<=x.value&&x.value<=x.high&&x.high<=row.visitors);
assert.equal(calc({...row,visitors:0},[],now).value,0);
assert.equal(calc({...row,visitors:null},[],now),null);
assert.equal(calc({...row,visitorsAt:now-181000},[],now),null);
assert.equal(calc(row,[],now).initial,true);
// A recent long outage cannot be masked by many short intervals elsewhere.
const gap=[{t:now-900000,n:0},{t:now-780000,n:100},{t:now-660000,n:200},{t:now-540000,n:300},{t:now-300000,n:600},{t:now-180000,n:800},{t:now-60000,n:950},{t:now,n:1000}];
assert.equal(calc(row,gap,now).initial,true);
const baseline=[{t:now-120000,n:950},{t:now-60000,n:975},{t:now,n:1000}];
const z=calc(row,baseline,now);assert.ok(z.high-z.low>200,'unknown historical arrival timing must widen range');
assert.ok(z.low<=z.value&&z.value<=z.high&&z.high<=row.visitors);
assert.equal(calc(row,[{t:now-60000,n:2000}],now).initial,true);
assert.equal(calc({...row,comments:1,commentsAt:now},recent,now).commentContext,'counter');
assert.equal(calc({...row,comments:100000,commentsAt:now},recent,now).value,x.value,'comments must not invent silent viewers');
assert.ok(b.files['server.cjs'].includes("nicoAudience318(row,h?.v,now)"));
const worker=fs.readFileSync('worker.js','utf8'),html=fs.readFileSync('rankings/index.html','utf8');
assert.ok(worker.includes('"arrival-cohort-survival-v3"'));assert.ok(html.includes('来場時系列と残存確率による推定'));
for(const m of html.matchAll(/<script[^>]*>([^]*?)<[/]script>/gi))new Function(m[1]);
console.log('Nico audience cohort scenarios, stale data, reset, bounds and relay integration passed');

const guard=html.match(/cvFresh=([^;]+);metric\(metrics,"同時視聴者（推定）"/);
assert.ok(guard,'per-metric timestamp guard');
const fresh=new Function('cv','cvNow','stale','data','return '+guard[1]);
assert.equal(fresh({at:now,low:1,value:2,high:3},now,false,{}),true);
assert.equal(fresh({at:now-180001,low:1,value:2,high:3},now,false,{}),false);
assert.equal(fresh({at:now,low:3,value:2,high:3},now,false,{}),false);
assert.equal(fresh({at:now+30001,low:1,value:2,high:3},now,false,{}),false);
const {predict,calibrate}=require('./nico-audience-calibration.cjs');
const labels=Array.from({length:12},(_,i)=>Array.from({length:3},(_,j)=>{
 const s={broadcast:'fixture'+i,at:i*100000+j*1000,source:'verified-concurrent-count',cohorts:[{count:100+i*10,young:100+j*30,old:200+j*60}]};
 return {...s,label:predict(s,600)};
})).flat();
const fitted=calibrate(labels);
assert.equal(fitted.status,'candidate');assert.equal(fitted.tauSeconds,600);
assert.ok(fitted.holdoutMae<fitted.baselineMae);
assert.equal(calibrate(labels.slice(0,5)).status,'insufficient-labels');
assert.equal(calibrate([...labels,labels[0]]).status,'duplicate-label');
assert.equal(calibrate(labels.map(s=>({...s,source:'estimated'}))).status,'insufficient-labels');
console.log('Freshness and offline calibration synthetic regressions passed');

const resetRow={startedAt:now-900000,visitorsAt:now,visitors:100};
const resetHistory=[{t:now-500000,n:500},{t:now-300000,n:20},{t:now-240000,n:40},{t:now-120000,n:70},{t:now,n:100}];
assert.equal(calc(resetRow,resetHistory,now).initial,true);
assert.equal(calc(null,[],now),null);
assert.equal(calc(row,recent,NaN),null);
const homeGuard=b.files['server.cjs'].match(/function nicoConcurrentFresh319\(cv,now=Date\.now\(\)\)\{[^}]+\}/);
assert.ok(homeGuard);
const homeFresh=new Function(homeGuard[0]+';return nicoConcurrentFresh319')();
for(const v of [null,{at:now,low:0,value:0,high:0},{at:now-180001,low:1,value:2,high:3},{at:now+30001,low:1,value:2,high:3},{at:now,low:3,value:2,high:3}]){
 assert.equal(homeFresh(v,now),fresh(v,now,false,{}),'public/home freshness parity');
}
assert.ok(b.files['server.cjs'].includes('nicoConcurrentFresh319(r.nicoConcurrentEstimate)?r.nicoConcurrentEstimate.value:null'));
console.log('Home concurrent display and counter reset regressions passed');

const profileSource=source.slice(source.indexOf('function kickGiftAvatar320('),source.indexOf('function kickGiftRankRows143('));
const {kickGiftProfiles320,kickGiftAvatar320}=new Function(profileSource+';return {kickGiftProfiles320,kickGiftAvatar320}')();
const avatar='https://files.kick.com/images/user/123/profile_image/avatar.webp',pcache=new Map();
const giftData={rows:[{id:'123',rank:1,slug:'test',yen:100,kicks:50},{id:'456',rank:2,slug:'other',yen:20}]};
const profiles=kickGiftProfiles320(giftData,[{kickBroadcasterId:'123',name:'日本語名',profilePicture:avatar}],(id,name)=>id==='456'?'参考名':name,pcache,now);
assert.equal(profiles.rows[0].displayName,'日本語名');assert.equal(profiles.rows[0].profilePicture,avatar);
assert.equal(profiles.rows[1].displayName,'参考名');assert.equal(profiles.rows[1].profilePicture,'');
assert.equal(profiles.rows[0].yen,100);assert.equal(profiles.rows[0].rank,1);
assert.equal(kickGiftAvatar320(avatar,'456'),'');assert.equal(kickGiftAvatar320('https://evil.invalid/avatar.webp','123'),'');
assert.equal(kickGiftProfiles320(giftData,[],(id,name)=>name,pcache,now+60000).rows[0].profilePicture,avatar);
assert.equal(kickGiftProfiles320(giftData,[],(id,name)=>name,pcache,now+8*86400000).rows[0].profilePicture,'');
assert.equal(kickGiftProfiles320(giftData,[{kickBroadcasterId:'123',name:'A',profilePicture:avatar},{kickBroadcasterId:'123',name:'B'}],(id,name)=>name,pcache,now).rows[0].profilePicture,'');
assert.ok(worker.includes('profilePicture:kickGiftAvatar320(x.profilePicture,id)'));
assert.ok(html.includes('kick-gift-person320'));assert.ok(source.includes('kick-gift-person320'));
console.log('Kick gift profile identity, offline fallback, expiry and frontend parity passed');

const nameStart=worker.indexOf('function kickJapaneseDisplay197('),nameEnd=worker.indexOf('function kickPage(payload)',nameStart);
assert.ok(nameStart>=0&&nameEnd>nameStart,'Japanese name resolver must be shared, not nested in kickPage');
const relayStart=worker.indexOf('function kickGiftAvatar320('),relayEnd=worker.indexOf('async function cfKickGiftRelay146(',relayStart);
const relay=new Function(worker.slice(nameStart,nameEnd)+worker.slice(relayStart,relayEnd)+';return safeKickGiftRelay146')();
const legacy={schema:1,status:'ok',rows:[{id:'56511144',rank:1,slug:'fixture',kicks:10,subscriptions:0,since:now-1000,lastAt:now,yen:5}]};
assert.equal(relay(legacy,false,now).rows[0].displayName,'横山緑');
const cacheExpiry=new Map();
kickGiftProfiles320(giftData,[{kickBroadcasterId:'123',name:'日本語名',profilePicture:avatar}],(id,name)=>name,cacheExpiry,now);
const expired=kickGiftProfiles320(giftData,[{kickBroadcasterId:'123',name:'日本語名'}],(id,name)=>name,cacheExpiry,now+8*86400000);
assert.equal(expired.rows[0].profilePicture,'');
assert.equal(expired.rows[0].displayName,'日本語名');
console.log('Legacy Cloudflare name fallback and independent avatar expiry passed');
